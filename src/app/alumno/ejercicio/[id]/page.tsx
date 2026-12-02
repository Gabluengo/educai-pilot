import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirPerfil } from "@/lib/auth";
import type { Apartado } from "@/lib/exercise-schema";
import { Resolutor, type Previo } from "@/components/Resolutor";
import { Texto } from "@/components/Texto";

export default async function PaginaEjercicio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await requerirPerfil("alumno");
  const { data: e } = await supabase.from("ejercicios").select("id, ref, nodo_id, enunciado, apartados, dificultad").eq("id", id).single();
  if (!e) notFound();
  await supabase.from("eventos").insert({ user_id: perfil.id, tipo: "ver_ejercicio", ejercicio_id: e.id });
  const [{ data: intentos }, { data: respuestas }] = await Promise.all([
    supabase.from("intentos").select("apartado, resultado, respuesta, nota, comentario_profesor")
      .eq("alumno_id", perfil.id).eq("ejercicio_id", e.id).in("resultado", ["pendiente", "corregido"]).order("creado_en", { ascending: false }),
    supabase.from("reportes").select("id, tipo, mensaje, respuesta_profesor").eq("alumno_id", perfil.id).eq("ejercicio_id", e.id).not("respuesta_profesor", "is", null),
  ]);
  const previos: Record<string, Previo> = {};
  (intentos ?? []).forEach((i) => { if (!previos[i.apartado]) previos[i.apartado] = i as Previo; });
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/alumno/tema/${e.nodo_id}`} className="text-sm underline">← Ejercicios del tema</Link>
      <Resolutor ejercicio={{ id: e.id, ref: e.ref, enunciado: e.enunciado, apartados: e.apartados as Apartado[] }} previos={previos} />
      {(respuestas ?? []).length > 0 && (
        <section className="mt-6 rounded border bg-white p-4 text-sm">
          <h2 className="font-semibold">Respuestas de tu profesor</h2>
          {(respuestas ?? []).map((r) => (
            <div key={r.id} className="mt-2"><div className="text-slate-500">Tu {r.tipo}: {r.mensaje}</div><div><Texto>{r.respuesta_profesor ?? ""}</Texto></div></div>
          ))}
        </section>
      )}
    </main>
  );
}
