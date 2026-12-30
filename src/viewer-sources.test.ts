import { describe, expect, it } from "vitest";
import { PNOA_TILESET_URL, esFalloServicioPnoa } from "./viewer-sources";

describe("esFalloServicioPnoa", () => {
  const conUrl = (url: string): Error =>
    Object.assign(new Error("Failed to fetch resource (503)"), { url });

  it("reconoce el fallo de red y la respuesta de error del servicio", () => {
    expect(esFalloServicioPnoa(new TypeError("Failed to fetch"))).toBe(true);
    expect(esFalloServicioPnoa(conUrl(PNOA_TILESET_URL))).toBe(true);
  });

  it("no oculta errores ajenos a la malla PNOA", () => {
    expect(esFalloServicioPnoa(conUrl("https://example.org/tileset.json"))).toBe(false);
    expect(esFalloServicioPnoa(conUrl(""))).toBe(false);
    expect(esFalloServicioPnoa(new TypeError("x is not a function"))).toBe(false);
    expect(esFalloServicioPnoa(new Error("otro"))).toBe(false);
    expect(esFalloServicioPnoa(undefined)).toBe(false);
  });
});
