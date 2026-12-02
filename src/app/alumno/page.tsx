import Link from "next/link";
import { requerirPerfil } from "@/lib/auth";

export default async function PanelAlumno() {
  const { supabase, perfil } = await requerirPerfil("alumno");
  const [{ data: temas }, { data: ejercicios }, { data: intentos }, { data: asignados }] = await Promise.all([
    supabase.from("nodos_temario").select("id, nombre, orden").eq("nivel", "tema").order("orden"),
    supabase.from("ejercicios").select("id, nodo_id"),
    supabase.from("intentos").select("ejercicio_id, resultado").eq("alumno_id", perfil.id),
    supabase.from("tareas").select("id, titulo, fecha_entrega, asignaciones(ejercicios(id, ref))").eq("alumno_id", perfil.id).order("fecha_entrega"),
  ]);
  const hechos = new Set((intentos ?? []).map((i) => i.ejercicio_id));
  const porTema = new Map<string, { total: number; hechos: number }>();
  (ejercicios ?? []).forEach((e) => {
    const t = porTema.get(e.nodo_id) ?? { total: 0, hechos: 0 };
    t.total++;
    if (hechos.has(e.id)) t.hechos++;
    porTema.set(e.nodo_id, t);
  });
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold">Hola, {perfil.nombre}</h1>
      {asignados && asignados.length > 0 && (
        <section className="mt-6">
          <h2 className="font-semibold">Tareas</h2>
          <ul className="mt-2 space-y-3">
            {asignados.map((t) => (
              <li key={t.id} className="rounded border bg-white p-3">
                <div className="font-medium">{t.titulo} <span className="text-sm font-normal text-slate-500">· entrega {t.fecha_entrega}</span></div>
                <div className="mt-1 flex flex-wrap gap-2 text-sm">
                  {(t.asignaciones as unknown as { ejercicios: { id: string; ref: string } | null }[]).map((a, i) => (
                    a.ejercicios
                      ? <Link key={a.ejercicios.id} className="underline" href={`/alumno/ejercicio/${a.ejercicios.id}`}>{a.ejercicios.ref}</Link>
                      : <span key={`rev-${i}`} className="rounded bg-amber-50 px-2 text-amber-800">Un ejercicio en revisión: vuelve a mirar más tarde</span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <h2 className="mt-8 font-semibold">Temas</h2>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {(temas ?? []).filter((t) => porTema.has(t.id)).map((t) => {
          const p = porTema.get(t.id)!;
          return (
            <li key={t.id}>
              <Link href={`/alumno/tema/${t.id}`} className="block rounded border bg-white p-3 hover:border-slate-900">
                <div>{t.nombre}</div>
                <div className="mt-1 h-1.5 rounded bg-slate-200"><div className="h-1.5 rounded bg-emerald-500" style={{ width: `${(p.hechos / p.total) * 100}%` }} /></div>
                <div className="mt-1 text-xs text-slate-500">{p.hechos} de {p.total} ejercicios</div>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
