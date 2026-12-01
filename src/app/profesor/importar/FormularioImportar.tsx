"use client";
import Link from "next/link";
import { useActionState } from "react";
import { importarEjercicios, type ResultadoImportacion } from "./acciones";

export function FormularioImportar() {
  const [res, accion, pendiente] = useActionState<ResultadoImportacion | null, FormData>(importarEjercicios, null);
  return (
    <form action={accion} className="mt-6 space-y-4">
      <input type="file" name="archivo" accept="application/json,.json,.zip,application/zip" />
      <p className="text-sm text-slate-500">o pega el JSON:</p>
      <textarea name="texto" rows={8} className="w-full rounded border p-2 font-mono text-xs" />
      <button disabled={pendiente} className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50">{pendiente ? "Importando…" : "Importar"}</button>
      {res && (
        <div className="text-sm">
          <ul className={`space-y-1 ${res.ok ? "text-emerald-700" : "text-red-700"}`}>
            {res.mensajes.map((m, i) => <li key={i}>{m}</li>)}
          </ul>
          {res.avisos && res.avisos.length > 0 && <ul className="mt-2 space-y-1 text-amber-700">{res.avisos.map((m, i) => <li key={i}>{m}</li>)}</ul>}
          {res.ok && <Link href="/profesor/revision" className="mt-3 inline-block underline">Ir a revisar →</Link>}
        </div>
      )}
    </form>
  );
}
