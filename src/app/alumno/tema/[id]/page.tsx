import Link from "next/link";
import { requerirPerfil } from "@/lib/auth";
import { Texto } from "@/components/Texto";

export default async function Tema({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ dificultad?: string; origen?: string }>;
}) {
  const { id } = await params;
  const { dificultad, origen } = await searchParams;
  const { supabase, perfil } = await requerirPerfil("alumno");
  const { data: tema } = await supabase.from("nodos_temario").select("nombre").eq("id", id).single();
  let q = supabase.from("ejercicios").select("id, ref, dificultad, enunciado, origen").eq("nodo_id", id).order("ref");
  if (dificultad) q = q.eq("dificultad", Number(dificultad));
  if (origen === "pau") q = q.eq("origen->>tipo", "pau");
  if (origen === "practica") q = q.neq("origen->>tipo", "pau");
  const [{ data: ejercicios }, { data: intentos }] = await Promise.all([
    q, supabase.from("intentos").select("ejercicio_id").eq("alumno_id", perfil.id),
  ]);
  const hechos = new Set((intentos ?? []).map((i) => i.ejercicio_id));
  const enlace = (p: Record<string, string>) => "?" + new URLSearchParams({ ...(dificultad ? { dificultad } : {}), ...(origen ? { origen } : {}), ...p }).toString();
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/alumno" className="text-sm underline">← Temas</Link>
      <h1 className="mt-2 text-2xl font-bold">{tema?.nombre}</h1>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        {["1", "2", "3"].map((d) => <Link key={d} href={enlace({ dificultad: d })} className="rounded border px-2 py-1">Dificultad {d}</Link>)}
        <Link href={enlace({ origen: "pau" })} className="rounded border px-2 py-1">PAU</Link>
        <Link href={enlace({ origen: "practica" })} className="rounded border px-2 py-1">Práctica</Link>
        <Link href="?" className="rounded border px-2 py-1">Quitar filtros</Link>
      </div>
      <ul className="mt-4 space-y-2">
        {(ejercicios ?? []).map((e) => (
          <li key={e.id}>
            <Link href={`/alumno/ejercicio/${e.id}`} className="block rounded border bg-white p-3 hover:border-slate-900">
              <div className="text-xs text-slate-500">{e.ref} · dificultad {e.dificultad} · {(e.origen as { tipo: string }).tipo === "pau" ? "PAU" : "Práctica"}{hechos.has(e.id) && " · ✓ intentado"}</div>
              <div className="mt-1 line-clamp-2"><Texto>{e.enunciado}</Texto></div>
            </Link>
          </li>
        ))}
        {(ejercicios ?? []).length === 0 && <li className="text-slate-500">No hay ejercicios con estos filtros.</li>}
      </ul>
    </main>
  );
}
