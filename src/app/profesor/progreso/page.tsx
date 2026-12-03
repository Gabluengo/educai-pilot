import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requerirPerfil } from "@/lib/auth";

async function responder(formData: FormData) {
  "use server";
  const { supabase } = await requerirPerfil("profesor");
  await supabase.from("reportes").update({ respuesta_profesor: String(formData.get("respuesta")), estado: "resuelto" }).eq("id", String(formData.get("id")));
  revalidatePath("/profesor/progreso");
}

export default async function Progreso() {
  const { supabase } = await requerirPerfil("profesor");
  const desde = new Date(Date.now() - 7 * 864e5).toISOString();
  const [{ data: alumnos }, { data: eventos }, { data: intentos }, { data: reportes }, { data: vals }] = await Promise.all([
    supabase.from("profiles").select("id, nombre").eq("rol", "alumno"),
    supabase.from("eventos").select("user_id, tipo, creado_en").gte("creado_en", desde),
    supabase.from("intentos").select("alumno_id, resultado, pistas_usadas, vio_solucion, creado_en").gte("creado_en", desde),
    supabase.from("reportes").select("id, tipo, mensaje, estado, ejercicio_id, ejercicios(ref)").eq("estado", "abierto").order("creado_en"),
    supabase.from("valoraciones").select("pulgar"),
  ]);
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/profesor" className="text-sm underline">← Panel</Link>
      <h1 className="mt-2 text-2xl font-bold">Progreso (últimos 7 días)</h1>
      {(alumnos ?? []).map((al) => {
        const ev = (eventos ?? []).filter((e) => e.user_id === al.id);
        const it = (intentos ?? []).filter((i) => i.alumno_id === al.id);
        const dias = new Set([...ev, ...it].map((x) => x.creado_en.slice(0, 10))).size;
        const ok = it.filter((i) => i.resultado === "correcto" && i.pistas_usadas === 0 && !i.vio_solucion).length;
        return (
          <section key={al.id} className="mt-4 rounded border bg-white p-4 text-sm">
            <h2 className="font-semibold">{al.nombre}</h2>
            <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div><dt className="text-slate-500">Días activos</dt><dd className="text-xl font-bold">{dias} <span className="text-xs font-normal">(objetivo ≥ 3)</span></dd></div>
              <div><dt className="text-slate-500">Intentos</dt><dd className="text-xl font-bold">{it.length}</dd></div>
              <div><dt className="text-slate-500">Aciertos sin ayuda</dt><dd className="text-xl font-bold">{ok}</dd></div>
              <div><dt className="text-slate-500">Pistas / soluciones</dt><dd className="text-xl font-bold">{ev.filter((e) => e.tipo === "pedir_pista").length} / {ev.filter((e) => e.tipo === "ver_solucion").length}</dd></div>
            </dl>
          </section>
        );
      })}
      <p className="mt-4 text-sm text-slate-500">Valoraciones: 👍 {(vals ?? []).filter((v) => v.pulgar === 1).length} · 👎 {(vals ?? []).filter((v) => v.pulgar === -1).length}</p>
      <h2 className="mt-8 font-semibold">Reportes y dudas abiertos</h2>
      <ul className="mt-2 space-y-3">
        {(reportes ?? []).map((r) => (
          <li key={r.id} className="rounded border bg-white p-3 text-sm">
            <div className="text-slate-500">
              <Link className="underline" href={`/profesor/revision/${r.ejercicio_id}`}>{(r.ejercicios as unknown as { ref: string } | null)?.ref}</Link> · {r.tipo}
              {r.tipo === "error" && <span className="ml-2 text-xs">(el ejercicio está retirado a revisión: corrígelo, impórtalo y publícalo de nuevo)</span>}
            </div>
            <p className="mt-1">{r.mensaje}</p>
            <form action={responder} className="mt-2 flex gap-2">
              <input type="hidden" name="id" value={r.id} />
              <input name="respuesta" required placeholder="Respuesta" className="flex-1 rounded border p-2" />
              <button className="rounded border px-3">Resolver</button>
            </form>
          </li>
        ))}
        {(reportes ?? []).length === 0 && <li className="text-slate-500">Ninguno.</li>}
      </ul>
    </main>
  );
}
