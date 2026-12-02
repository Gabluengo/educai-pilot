import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requerirPerfil } from "@/lib/auth";
import { Texto } from "@/components/Texto";
import type { Apartado } from "@/lib/exercise-schema";

async function corregir(formData: FormData) {
  "use server";
  const { supabase } = await requerirPerfil("profesor");
  const nota = Number(String(formData.get("nota")).replace(",", "."));
  if (!Number.isFinite(nota) || nota < 0) return;
  await supabase.from("intentos").update({
    resultado: "corregido", nota, comentario_profesor: String(formData.get("comentario") ?? "").trim() || null,
    corregido_en: new Date().toISOString(),
  }).eq("id", String(formData.get("id"))).eq("resultado", "pendiente");
  revalidatePath("/profesor/correcciones");
  revalidatePath("/profesor");
}

type Fila = {
  id: string; apartado: string; respuesta: unknown; creado_en: string;
  profiles: { nombre: string | null } | null;
  ejercicios: { ref: string; enunciado: string; apartados: Apartado[] } | null;
};

export default async function Correcciones() {
  const { supabase } = await requerirPerfil("profesor");
  const { data } = await supabase.from("intentos")
    .select("id, apartado, respuesta, creado_en, profiles(nombre), ejercicios(ref, enunciado, apartados)")
    .eq("resultado", "pendiente").order("creado_en");
  const filas = (data ?? []) as unknown as Fila[];
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/profesor" className="text-sm underline">← Panel</Link>
      <h1 className="mt-2 text-2xl font-bold">Respuestas por corregir</h1>
      <ul className="mt-4 space-y-4">
        {filas.map((f) => {
          const ap = f.ejercicios?.apartados.find((a) => a.letra === f.apartado);
          return (
            <li key={f.id} className="rounded border bg-white p-4 text-sm">
              <div className="text-slate-500">{f.profiles?.nombre} · {f.ejercicios?.ref} · apartado {f.apartado} · {new Date(f.creado_en).toLocaleString("es-ES")}</div>
              {ap && <div className="mt-2 font-medium"><Texto>{ap.enunciado}</Texto></div>}
              <p className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-2">{typeof f.respuesta === "string" ? f.respuesta : ""}</p>
              {ap && <details className="mt-2"><summary className="cursor-pointer text-slate-600">Solución de referencia</summary><div className="mt-1 rounded bg-slate-100 p-2"><Texto>{ap.solucion}</Texto></div></details>}
              <form action={corregir} className="mt-3 flex flex-wrap items-start gap-2">
                <input type="hidden" name="id" value={f.id} />
                <label className="flex items-center gap-1">Nota
                  <input name="nota" required inputMode="decimal" placeholder={`0–${ap?.puntos ?? ""}`} className="w-20 rounded border p-2" />
                  {ap && <span className="text-slate-500">/ {ap.puntos}</span>}
                </label>
                <input name="comentario" placeholder="Comentario para el alumno (opcional)" className="min-w-0 flex-1 rounded border p-2" />
                <button className="rounded bg-emerald-600 px-4 py-2 text-white">Corregir</button>
              </form>
            </li>
          );
        })}
        {filas.length === 0 && <li className="text-slate-500">Nada pendiente de corregir.</li>}
      </ul>
    </main>
  );
}
