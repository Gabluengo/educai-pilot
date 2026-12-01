import { z } from "zod";

export const RespuestaSchema = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("numerica"), valor: z.number(), unidad: z.string().default(""), margen_pct: z.number().min(0).max(100).default(1) }),
  z.object({ tipo: z.literal("opcion"), opciones: z.array(z.string().min(1)).min(2), correcta: z.number().int().min(0) }),
  z.object({ tipo: z.literal("abierta") }),
]).superRefine((r, ctx) => {
  if (r.tipo === "opcion" && r.correcta >= r.opciones.length) {
    ctx.addIssue({ code: "custom", message: "«correcta» debe ser un índice de «opciones»" });
  }
});

export const ApartadoSchema = z.object({
  letra: z.string().min(1),
  enunciado: z.string().min(1),
  puntos: z.number().min(0).default(1),
  respuesta: RespuestaSchema,
  pistas: z.array(z.string().min(1)).max(3).default([]),
  solucion: z.string().min(1),
});

export const OrigenSchema = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("ia") }),
  z.object({ tipo: z.literal("propio") }),
  z.object({ tipo: z.literal("pau"), comunidad: z.string().min(1), anio: z.number().int(), convocatoria: z.string().min(1), ejercicio: z.string().optional() }),
]);

export const EjercicioSchema = z.object({
  ref: z.string().min(1),
  tema: z.number().int().min(1).max(12),
  subtema: z.string().optional(),
  tipo: z.enum(["problema", "cuestion", "formulacion"]),
  dificultad: z.number().int().min(1).max(5),
  origen: OrigenSchema,
  comprobacion: z.enum(["coincide", "no coincide"]).default("coincide"),
  enunciado: z.string().min(1),
  apartados: z.array(ApartadoSchema).min(1),
  notas_profesor: z.string().optional(),
});

export const TareaSchema = z.object({
  titulo: z.string().min(1),
  alumno: z.string().min(1),
  fecha_entrega: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "formato AAAA-MM-DD"),
});

export const ArchivoSchema = z.object({
  formato: z.literal(1),
  asignatura: z.string().min(1),
  ejercicios: z.array(EjercicioSchema).min(1),
  tarea: TareaSchema.optional(),
});

export type Apartado = z.infer<typeof ApartadoSchema>;
export type Respuesta = z.infer<typeof RespuestaSchema>;
export type Ejercicio = z.infer<typeof EjercicioSchema>;
export type Archivo = z.infer<typeof ArchivoSchema>;
