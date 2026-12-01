import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { leerArchivo, reescribirImagenes, validar } from "./import";

const ejemplo = readFileSync("examples/ejercicios-ejemplo.json");

describe("importación", () => {
  it("el ejemplo de Lewis es válido", () => {
    const l = leerArchivo(new Uint8Array(ejemplo));
    expect(l.errores).toEqual([]);
    const v = validar(l.json, l.imagenes);
    expect(v.errores).toEqual([]);
    expect(v.datos?.ejercicios[0].ref).toBe("Q2B-T3-001");
  });
  it("detecta refs repetidas e imágenes que faltan", () => {
    const j = JSON.parse(ejemplo.toString());
    j.ejercicios.push({ ...j.ejercicios[0] });
    j.ejercicios[0].enunciado += " ![x](lewis.svg)";
    const v = validar(j, new Map());
    expect(v.errores.some((e) => e.includes("repetida"))).toBe(true);
    expect(v.errores.some((e) => e.includes("lewis.svg"))).toBe(true);
  });
  it("reescribe rutas de imagen", () => {
    expect(reescribirImagenes("![d](lewis.svg)", "Q1", "https://x/y")).toBe("![d](https://x/y/Q1/lewis.svg)");
  });
});
