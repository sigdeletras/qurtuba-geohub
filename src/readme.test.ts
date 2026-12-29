import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("README", () => {
  const readme = readFileSync("README.md", "utf-8");

  it("describe las tres aplicaciones y no habla de un visor único", () => {
    expect(readme).not.toContain("Visor único");
    for (const nombre of ["Explorador", "Gemelo urbano", "Vista aérea 3D"]) {
      expect(readme).toContain(nombre);
    }
  });
});
