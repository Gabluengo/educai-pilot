import { unzipSync, strFromU8 } from "fflate";
import katex from "katex";
import "katex/contrib/mhchem";
import { ArchivoSchema, type Archivo } from "@/lib/exercise-schema";

const MAX_SVG = 500 * 1024;
const IMG = /!\[[^\]]*\]\(([^)\s]+)\)/g;
const FORMULA = /\$([^$]+)\$/g;

export type Lectura = { json?: unknown; imagenes: Map<string, Uint8Array>; errores: string[] };

const nombreBase = (ruta: string) => ruta.split("/").pop()!;

/** Lee un .json o un .zip (json + SVG). No guarda nada. */
export function leerArchivo(bytes: Uint8Array): Lectura {
  const imagenes = new Map<string, Uint8Array>();
  const errores: string[] = [];
  let texto: string;

  if (bytes.length === 0) return { imagenes, errores: ["No has subido ningún archivo ni pegado texto."] };

  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    let zip: Record<string, Uint8Array>;
    try { zip = unzipSync(bytes); } catch { return { imagenes, errores: ["No se pudo abrir el .zip."] }; }
    const rutas = Object.keys(zip).filter((r) => !r.startsWith("__MACOSX") && !r.endsWith("/"));
    const jsons = rutas.filter((r) => r.toLowerCase().endsWith(".json"));
    if (jsons.length !== 1) return { imagenes, errores: [`El .zip debe contener un único .json (hay ${jsons.length}).`] };
    texto = strFromU8(zip[jsons[0]]);
    for (const r of rutas.filter((x) => x.toLowerCase().endsWith(".svg"))) {
      const n = nombreBase(r);
      const datos = zip[r];
      const svg = strFromU8(datos);
      if (datos.length > MAX_SVG) errores.push(`${n}: pesa más de 500 KB.`);
      else if (/<script|\son\w+\s*=|javascript:/i.test(svg)) errores.push(`${n}: contiene scripts o eventos, no se admite.`);
      else imagenes.set(n, datos);
    }
  } else {
    texto = new TextDecoder().decode(bytes);
  }

  try {
    return { json: JSON.parse(texto), imagenes, errores };
  } catch (e) {
    return { imagenes, errores: [`El JSON no es válido: ${(e as Error).message}`, ...errores] };
  }
}

/** Comprueba formato, refs repetidas, fórmulas e imágenes. */
export function validar(json: unknown, imagenes: Map<string, Uint8Array>): { datos?: Archivo; errores: string[] } {
  const r = ArchivoSchema.safeParse(json);
  if (!r.success) {
    return { errores: r.error.issues.map((i) => `${i.path.join(".") || "archivo"}: ${i.message}`) };
  }
  const datos = r.data;
  const errores: string[] = [];
  const vistas = new Set<string>();
  for (const e of datos.ejercicios) {
    if (vistas.has(e.ref)) errores.push(`${e.ref}: ref repetida en el archivo.`);
    vistas.add(e.ref);
    const textos: [string, string][] = [["enunciado", e.enunciado]];
    e.apartados.forEach((a) => {
      textos.push([`${a.letra}) enunciado`, a.enunciado], [`${a.letra}) solución`, a.solucion]);
      a.pistas.forEach((p, i) => textos.push([`${a.letra}) pista ${i + 1}`, p]));
      if (a.respuesta.tipo === "opcion") a.respuesta.opciones.forEach((o, i) => textos.push([`${a.letra}) opción ${i + 1}`, o]));
      if (a.respuesta.tipo === "numerica" && a.respuesta.unidad) textos.push([`${a.letra}) unidad`, a.respuesta.unidad]);
    });
    for (const [donde, t] of textos) {
      for (const m of t.matchAll(FORMULA)) {
        try { katex.renderToString(m[1], { throwOnError: true }); }
        catch (err) { errores.push(`${e.ref} · ${donde}: fórmula que KaTeX no dibuja «${m[1]}» (${(err as Error).message.slice(0, 80)}).`); }
      }
      for (const m of t.matchAll(IMG)) {
        if (/^https?:\/\//.test(m[1])) continue;
        if (!imagenes.has(nombreBase(m[1]))) errores.push(`${e.ref} · ${donde}: falta la imagen «${m[1]}» en el .zip.`);
      }
    }
  }
  return { datos: errores.length ? undefined : datos, errores };
}

/** Cambia las rutas locales de imagen por su URL pública en Storage. */
export function reescribirImagenes(texto: string, ref: string, base: string): string {
  return texto.replace(IMG, (todo, ruta: string) => {
    if (/^https?:\/\//.test(ruta)) return todo;
    const alt = todo.slice(2, todo.indexOf("]"));
    return `![${alt}](${base}/${ref}/${nombreBase(ruta)})`;
  });
}
