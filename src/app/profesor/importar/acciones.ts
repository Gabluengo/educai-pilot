"use server";
import { requerirPerfil } from "@/lib/auth";
import { archivoEjerciciosSchema } from "@/lib/exercise-schema";

export type ResultadoImportacion = { ok: boolean; mensajes: string[] };

export async function importarEjercicios(_prev: ResultadoImportacion | null, formData: FormData): Promise<ResultadoImportacion> {
  const { supabase } = await requerirPerfil("profesor");
  const archivo = formData.get("archivo");
  const texto = archivo instanceof File && archivo.size > 0 ? await archivo.text() : String(formData.get("texto") ?? "");
  let json: unknown;
  try { json = JSON.parse(texto); } catch { return { ok: false, mensajes: ["El archivo no es un JSON válido."] }; }

  const parsed = archivoEjerciciosSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, mensajes: parsed.error.issues.slice(0, 15).map((i) => `${i.path.join(".")}: ${i.message}`) };
  }
  const { asignatura, ejercicios } = parsed.data;

  const { data: asig } = await supabase.from("nodos_temario").select("id").eq("slug", asignatura).eq("nivel", "asignatura").single();
  if (!asig) return { ok: false, mensajes: [`No existe la asignatura «${asignatura}».`] };
  const { data: bloques } = await supabase.from("nodos_temario").select("id").eq("parent_id", asig.id);
  const { data: temas } = await supabase.from("nodos_temario").select("id, numero").eq("nivel", "tema").in("parent_id", (bloques ?? []).map((b) => b.id));
  const idTema = new Map((temas ?? []).map((t) => [t.numero, t.id]));

  const mensajes: string[] = [];
  let importados = 0;
  for (const e of ejercicios) {
    const nodo = idTema.get(e.tema);
    if (!nodo) { mensajes.push(`${e.ref}: el tema ${e.tema} no existe.`); continue; }
    let fuente_id: string | null = null;
    if (e.origen.tipo === "pau") {
      const { data: f } = await supabase.from("fuentes")
        .upsert({ comunidad: e.origen.comunidad, anio: e.origen.anio, convocatoria: e.origen.convocatoria }, { onConflict: "comunidad,anio,convocatoria" })
        .select("id").single();
      fuente_id = f?.id ?? null;
    }
    const { error } = await supabase.from("ejercicios").insert({
      ref: e.ref, nodo_id: nodo, tipo: e.tipo, dificultad: e.dificultad, enunciado: e.enunciado,
      apartados: e.apartados, origen: e.origen, fuente_id, comprobacion: e.comprobacion,
      estado: "en_revision", notas_profesor: e.notas_profesor ?? (e.subtema ? `Subtema: ${e.subtema}` : null),
    });
    if (error) mensajes.push(`${e.ref}: ${error.code === "23505" ? "ya existe (no se sobrescribe)" : error.message}`);
    else {
      importados++;
      if (e.comprobacion === "no coincide") mensajes.push(`${e.ref}: ⚠ las dos resoluciones de la skill no coinciden; revísalo con cuidado.`);
    }
  }
  return { ok: importados > 0, mensajes: [`${importados} de ${ejercicios.length} ejercicios importados «en revisión».`, ...mensajes] };
}
