import type { Respuesta } from "@/lib/exercise-schema";

export type Veredicto = "correcto" | "incorrecto" | "sin_comprobar";

/** Acepta «1,5», «1.5», «-2,3e-4» y «2,3·10^-4». */
export function leerNumero(texto: string): number | null {
  const t = texto.trim().replace(/\s+/g, "").replace(/[×x·*]10\^?\(?([+-]?\d+)\)?/i, "e$1").replace(",", ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function comprobar(r: Respuesta, entrada: string | number | null): Veredicto {
  if (r.tipo === "opcion") return entrada === r.correcta ? "correcto" : "incorrecto";
  if (r.tipo === "numerica") {
    const n = leerNumero(String(entrada ?? ""));
    if (n === null) return "incorrecto";
    const tol = r.valor === 0 ? 1e-9 : Math.abs(r.valor) * (r.margen_pct / 100);
    return Math.abs(n - r.valor) <= tol + 1e-12 ? "correcto" : "incorrecto";
  }
  return "sin_comprobar";
}
