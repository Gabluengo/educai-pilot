import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requerirPerfil } from "@/lib/auth";
import { Texto } from "@/components/Texto";
import { Resolutor } from "@/components/Resolutor";
import type { Apartado } from "@/lib/exercise-schema";

async function cambiarEstado(estado: string, formData: FormData) {
  "use server";
  const { supabase } = await requerirPerfil("profesor");
  const id = String(formData.get("id"));
  if (!["borrador", "en_revision", "publicado", "retirado"].includes(estado)) return;
  const { data, error } = await supabase.from("ejercicios")
    .update({ estado, notas_profesor: String(formData.get("notas") ?? "") || null })
    .eq("id", id).select("id");
  // Sin error visible el botón parecía «no hacer nada»: ahora se avisa si no se guardó.
  if (error || !data?.length) redirect(`/profesor/revision/${id}?error=${encodeURIComponent(error?.message ?? "no se guardó (¿sesión o permisos?)")}`);
  revalidatePath("/profesor/revision");
  revalidatePath("/profesor");
  redirect("/profesor/revision");
}

export default async function RevisarEjercicio({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { error: fallo } = await searchParams;
  const { supabase } = await requerirPerfil("profesor");
  const { data: e } = await supabase.from("ejercicios").select("*").eq("id", id).single();
  if (!e) notFound();
  const apartados = e.apartados as Apartado[];
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/profesor/revision" className="text-sm underline">← Pendientes</Link>
      {fallo && <p className="mt-2 rounded bg-red-100 p-2 text-sm text-red-800">No se pudo guardar: {fallo}</p>}
      <h1 className="mt-2 text-xl font-bold">{e.ref} <span className="text-sm font-normal text-slate-500">· {e.estado}</span></h1>
      {e.comprobacion === "no coincide" && <p className="mt-2 rounded bg-amber-100 p-2 text-sm">⚠ Las dos resoluciones de la skill no coinciden. Comprueba la solución.</p>}
      <h2 className="mt-6 text-sm font-semibold uppercase text-slate-500">Vista previa (como la verá el alumno · no guarda nada)</h2>
      <div className="mt-2 rounded border-2 border-dashed p-4">
        <Resolutor previa ejercicio={{ id: e.id, ref: e.ref, enunciado: e.enunciado, apartados }} />
      </div>
      <h2 className="mt-8 text-sm font-semibold uppercase text-slate-500">Respuestas y soluciones</h2>
      <div className="mt-2 space-y-4">
        {apartados.map((a) => (
          <section key={a.letra} className="rounded border bg-white p-3 text-sm">
            <div className="font-semibold">{a.letra}) <Texto>{a.enunciado}</Texto> ({a.puntos} p)</div>
            <div className="mt-1 text-slate-600">Respuesta: {a.respuesta.tipo === "numerica" ? `${a.respuesta.valor} ${a.respuesta.unidad} (±${a.respuesta.margen_pct} %)` : a.respuesta.tipo === "opcion" ? `opción ${a.respuesta.correcta + 1}: ${a.respuesta.opciones[a.respuesta.correcta]}` : "abierta (autoevaluación)"}</div>
            {a.pistas.map((p, i) => <div key={i} className="mt-1">Pista {i + 1}: <Texto>{p}</Texto></div>)}
            <div className="mt-2 rounded bg-slate-100 p-2"><Texto>{a.solucion}</Texto></div>
          </section>
        ))}
      </div>
      <form className="mt-6 space-y-3">
        <input type="hidden" name="id" value={e.id} />
        <textarea name="notas" defaultValue={e.notas_profesor ?? ""} placeholder="Notas privadas" className="w-full rounded border p-2 text-sm" rows={2} />
        <div className="flex flex-wrap gap-2">
          <button formAction={cambiarEstado.bind(null, "publicado")} className="rounded bg-emerald-600 px-4 py-2 text-white">Publicar</button>
          <button formAction={cambiarEstado.bind(null, "en_revision")} className="rounded border px-4 py-2">Dejar en revisión</button>
          <button formAction={cambiarEstado.bind(null, "retirado")} className="rounded border px-4 py-2 text-red-700">Retirar</button>
        </div>
      </form>
    </main>
  );
}
