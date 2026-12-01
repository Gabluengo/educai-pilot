import { describe, expect, it } from "vitest";
import { comprobar, leerNumero } from "./check-answer";

describe("comprobar", () => {
  const num = { tipo: "numerica", valor: 46.1, unidad: "", margen_pct: 1 } as const;
  it("acepta coma decimal y margen", () => {
    expect(comprobar(num, "46,1")).toBe("correcto");
    expect(comprobar(num, "46.3")).toBe("correcto");
    expect(comprobar(num, "50")).toBe("incorrecto");
    expect(comprobar(num, "abc")).toBe("incorrecto");
  });
  it("lee notación científica", () => {
    expect(leerNumero("2,3·10^-4")).toBeCloseTo(2.3e-4);
    expect(leerNumero("1e3")).toBe(1000);
  });
  it("opción y abierta", () => {
    const o = { tipo: "opcion" as const, opciones: ["a", "b"], correcta: 1 };
    expect(comprobar(o, 1)).toBe("correcto");
    expect(comprobar(o, 0)).toBe("incorrecto");
    expect(comprobar({ tipo: "abierta" }, "x")).toBe("sin_comprobar");
  });
});
