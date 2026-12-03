"use server";
import { requerirPerfil } from "@/lib/auth";

type Tipo = "pedir_pista" | "ver_solucion";

export async function registrarEvento(ejercicioId: string, tipo: Tipo, apartado: string) {
  const { supabase, perfil } = await requerirPerfil("alumno");
  await supabase.from("eventos").insert({ user_id: perfil.id, tipo, ejercicio_id: ejercicioId, detalle: { apartado } });
}

export async function guardarIntento(i: {
  ejercicioId: string; apartado: string; respuesta: unknown;
  resultado: "correcto" | "incorrecto" | "autoevaluado" | "pendiente"; pistas: number; vioSolucion: boolean;
  comoFue: "bien" | "con_ayuda" | "mal" | null;
}) {
  const { supabase, perfil } = await requerirPerfil("alumno");
  if (i.resultado === "pendiente" && (typeof i.respuesta !== "string" || !i.respuesta.trim() || i.respuesta.length > 5000)) return { ok: false };
  const { error } = await supabase.from("intentos").insert({
    alumno_id: perfil.id, ejercicio_id: i.ejercicioId, apartado: i.apartado, respuesta: i.respuesta,
    resultado: i.resultado, pistas_usadas: i.pistas, vio_solucion: i.vioSolucion, como_fue: i.comoFue,
  });
  return { ok: !error };
}

export async function valorar(ejercicioId: string, pulgar: 1 | -1, comentario: string) {
  const { supabase, perfil } = await requerirPerfil("alumno");
  await supabase.from("valoraciones").upsert({ alumno_id: perfil.id, ejercicio_id: ejercicioId, pulgar, comentario: comentario || null });
}

export async function reportar(ejercicioId: string, tipo: "error" | "duda", mensaje: string) {
  if (!mensaje.trim()) return { ok: false };
  const { supabase, perfil } = await requerirPerfil("alumno");
  const { error } = await supabase.from("reportes").insert({ alumno_id: perfil.id, ejercicio_id: ejercicioId, tipo, mensaje });
  return { ok: !error };
}
