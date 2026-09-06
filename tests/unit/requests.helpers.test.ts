import { describe, expect, it } from "vitest";
import {
  buildApplicationNumberCandidates,
  formatApplicationNumber,
} from "../../convex/requests.helpers";

function isTruthyFieldValue(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "si" || normalized === "sí";
  }
  return false;
}

describe("requires filing field values", () => {
  it("accepts boolean and spanish string values", () => {
    expect(isTruthyFieldValue(true)).toBe(true);
    expect(isTruthyFieldValue("Sí")).toBe(true);
    expect(isTruthyFieldValue("false")).toBe(false);
  });
});

// reproduces and protects: los radicados dejaron de ser códigos largos
// aleatorios (REQ-XXXXXX) y pasaron a ser consecutivos desde 0001.
describe("formatApplicationNumber", () => {
  it("numera desde 0001 con relleno de cuatro dígitos", () => {
    expect(formatApplicationNumber(1)).toBe("0001");
    expect(formatApplicationNumber(2)).toBe("0002");
    expect(formatApplicationNumber(42)).toBe("0042");
    expect(formatApplicationNumber(9999)).toBe("9999");
  });

  it("no trunca cuando el consecutivo supera cuatro dígitos", () => {
    expect(formatApplicationNumber(10000)).toBe("10000");
  });

  it("nunca produce un número menor a 0001", () => {
    expect(formatApplicationNumber(0)).toBe("0001");
    expect(formatApplicationNumber(-5)).toBe("0001");
    expect(formatApplicationNumber(Number.NaN)).toBe("0001");
  });
});

describe("buildApplicationNumberCandidates", () => {
  it("acepta el número consecutivo escrito con o sin ceros", () => {
    expect(buildApplicationNumberCandidates("0001")[0]).toBe("0001");
    expect(buildApplicationNumberCandidates("1")[0]).toBe("0001");
    expect(buildApplicationNumberCandidates("mi solicitud 12")[0]).toBe("0012");
  });

  it("sigue encontrando los radicados históricos REQ-XXXXXX", () => {
    expect(buildApplicationNumberCandidates("REQ-219810")).toContain("REQ-219810");
    expect(buildApplicationNumberCandidates("req 219810")).toContain("REQ-219810");
    expect(buildApplicationNumberCandidates("219810")).toContain("REQ-219810");
  });

  it("devuelve vacío cuando no hay nada que buscar", () => {
    expect(buildApplicationNumberCandidates("   ")).toEqual([]);
    expect(buildApplicationNumberCandidates("")).toEqual([]);
  });
});
