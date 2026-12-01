"use client";
import { useActionState } from "react";
import { importarEjercicios, type ResultadoImportacion } from "./acciones";

export function FormularioImportar() {
  const [res, accion, pendiente] = useActionState<ResultadoImportacion | null, FormData>(importarEjercicios, null);
  return (
    <form action={accion} className="mt-6 space-y-4">
      <input type="file" name="archivo" accept="application/json,.json" />
      <p className="text-sm text-slate-500">o pega el JSON:</p>
      <textarea name="texto" rows={8} className="w-full rounded border p-2 font-mono text-xs" />
      <button disabled={pendiente} className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50">{pendiente ? "Importando…" : "Importar"}</button>
      {res && (
        <ul className={`space-y-1 text-sm ${res.ok ? "text-emerald-700" : "text-red-700"}`}>
          {res.mensajes.map((m, i) => <li key={i}>{m}</li>)}
        </ul>
      )}
    </form>
  );
}
