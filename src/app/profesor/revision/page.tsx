import Link from "next/link";
import { requerirPerfil } from "@/lib/auth";

export default async function Revision() {
  const { supabase } = await requerirPerfil("profesor");
  const { data } = await supabase.from("ejercicios").select("id, ref, dificultad, comprobacion, estado").in("estado", ["en_revision", "borrador"]).order("comprobacion", { ascending: false }).order("ref");
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/profesor" className="text-sm underline">← Panel</Link>
      <h1 className="mt-2 text-2xl font-bold">Pendientes de revisión</h1>
      <ul className="mt-4 space-y-2">
        {(data ?? []).map((e) => (
          <li key={e.id}><Link href={`/profesor/revision/${e.id}`} className="block rounded border bg-white p-3 hover:border-slate-900">
            {e.ref} · dificultad {e.dificultad} {e.comprobacion === "no coincide" && <span className="ml-2 rounded bg-amber-100 px-2 text-xs">⚠ no coincide</span>}
          </Link></li>
        ))}
        {(data ?? []).length === 0 && <li className="text-slate-500">Nada pendiente.</li>}
      </ul>
    </main>
  );
}
