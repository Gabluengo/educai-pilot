"use server";
import { requerirPerfil } from "@/lib/auth";
import { leerArchivo, reescribirImagenes, validar } from "@/lib/import";

export type ResultadoImportacion = { ok: boolean; mensajes: string[]; avisos?: string[] };

export async function importarEjercicios(_prev: ResultadoImportacion | null, formData: FormData): Promise<ResultadoImportacion> {
  const { supabase } = await requerirPerfil("profesor");
  const archivo = formData.get("archivo");
  const bytes = archivo instanceof File && archivo.size > 0
    ? new Uint8Array(await archivo.arrayBuffer())
    : new TextEncoder().encode(String(formData.get("texto") ?? ""));

  // 1) Todo se comprueba antes de guardar nada.
  const lectura = leerArchivo(bytes);
  if (lectura.json === undefined) return { ok: false, mensajes: lectura.errores };
  const { datos, errores } = validar(lectura.json, lectura.imagenes);
  const todos = [...lectura.errores, ...errores];
  if (!datos || todos.length) return { ok: false, mensajes: ["No se ha guardado nada. Corrige esto y vuelve a subir:", ...todos] };

  const { asignatura, ejercicios, tarea } = datos;
  const { data: asig } = await supabase.from("nodos_temario").select("id").eq("slug", asignatura).eq("nivel", "asignatura").single();
  if (!asig) return { ok: false, mensajes: [`No se ha guardado nada. No existe la asignatura «${asignatura}».`] };
  const { data: bloques } = await supabase.from("nodos_temario").select("id").eq("parent_id", asig.id);
  const { data: temas } = await supabase.from("nodos_temario").select("id, numero").eq("nivel", "tema").in("parent_id", (bloques ?? []).map((b) => b.id));
  const idTema = new Map((temas ?? []).map((t) => [t.numero, t.id]));
  const fallos = ejercicios.filter((e) => !idTema.has(e.tema)).map((e) => `${e.ref}: el tema ${e.tema} no existe.`);

  let alumnoId: string | null = null;
  if (tarea) {
    const q = tarea.alumno.trim();
    const patron = q.replace(/[\\%_]/g, (c) => `\\${c}`); // ilike sin comodines
    const [porEmail, porNombre] = await Promise.all([
      supabase.from("profiles").select("id").eq("rol", "alumno").ilike("email", patron),
      supabase.from("profiles").select("id").eq("rol", "alumno").ilike("nombre", patron),
    ]);
    const cand = [...new Map([...(porEmail.data ?? []), ...(porNombre.data ?? [])].map((c) => [c.id, c])).values()];
    if (cand.length !== 1) fallos.push(`tarea: ${cand.length ? "hay varios alumnos que coinciden con" : "no se encuentra al alumno"} «${q}».`);
    else alumnoId = cand[0].id;
  }
  if (fallos.length) return { ok: false, mensajes: ["No se ha guardado nada.", ...fallos] };

  // 2) Guardado: imágenes, ejercicios (upsert por ref, siempre «en revisión») y tarea.
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/ejercicios`;
  const usadas = new Set<string>();
  for (const e of ejercicios) {
    for (const t of [e.enunciado, ...e.apartados.flatMap((a) => [a.enunciado, a.solucion, ...a.pistas])]) {
      for (const m of t.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) usadas.add(`${e.ref}\u0000${m[1].split("/").pop()}`);
    }
  }
  for (const u of usadas) {
    const [ref, nombre] = u.split("\u0000");
    const { error } = await supabase.storage.from("ejercicios").upload(`${ref}/${nombre}`, lectura.imagenes.get(nombre)!, { upsert: true, contentType: "image/svg+xml" });
    if (error) return { ok: false, mensajes: [`Error al subir ${nombre}: ${error.message}. Los ejercicios no se han guardado.`] };
  }

  const { data: previos } = await supabase.from("ejercicios").select("ref, estado").in("ref", ejercicios.map((e) => e.ref));
  const estadoPrevio = new Map((previos ?? []).map((p) => [p.ref, p.estado]));
  const avisos: string[] = [];
  const ids: string[] = [];
  let nuevos = 0, actualizados = 0;
  for (const e of ejercicios) {
    let fuente_id: string | null = null;
    if (e.origen.tipo === "pau") {
      const { data: f } = await supabase.from("fuentes")
        .upsert({ comunidad: e.origen.comunidad, anio: e.origen.anio, convocatoria: e.origen.convocatoria }, { onConflict: "comunidad,anio,convocatoria" })
        .select("id").single();
      fuente_id = f?.id ?? null;
    }
    const re = (t: string) => reescribirImagenes(t, e.ref, base);
    const { data: fila, error } = await supabase.from("ejercicios").upsert({
      ref: e.ref, nodo_id: idTema.get(e.tema)!, tipo: e.tipo, dificultad: e.dificultad, enunciado: re(e.enunciado),
      apartados: e.apartados.map((a) => ({ ...a, enunciado: re(a.enunciado), solucion: re(a.solucion), pistas: a.pistas.map(re) })),
      origen: e.origen, fuente_id, comprobacion: e.comprobacion, estado: "en_revision",
      notas_profesor: e.notas_profesor ?? (e.subtema ? `Subtema: ${e.subtema}` : null),
    }, { onConflict: "ref" }).select("id").single();
    if (error || !fila) { avisos.push(`${e.ref}: ${error?.message ?? "no se pudo guardar"}`); continue; }
    ids.push(fila.id);
    if (estadoPrevio.has(e.ref)) {
      actualizados++;
      if (estadoPrevio.get(e.ref) === "publicado") avisos.push(`${e.ref}: estaba publicado; vuelve a «en revisión» hasta que lo apruebes de nuevo.`);
    } else nuevos++;
    if (e.comprobacion === "no coincide") avisos.push(`${e.ref}: ⚠ las dos resoluciones de la skill no coinciden; revísalo con cuidado.`);
  }

  if (tarea && alumnoId) {
    const { data: t } = await supabase.from("tareas").upsert({ alumno_id: alumnoId, titulo: tarea.titulo, fecha_entrega: tarea.fecha_entrega }, { onConflict: "alumno_id,titulo" }).select("id").single();
    if (t) await supabase.from("asignaciones").upsert(ids.map((id) => ({ ejercicio_id: id, alumno_id: alumnoId, tarea_id: t.id })), { onConflict: "ejercicio_id,alumno_id" });
    else avisos.push("No se pudo crear la tarea.");
  }

  return {
    ok: ids.length > 0,
    mensajes: [`${nuevos} nuevos y ${actualizados} actualizados, todos «en revisión». ${tarea ? `Tarea «${tarea.titulo}» asignada.` : ""}`.trim()],
    avisos,
  };
}
