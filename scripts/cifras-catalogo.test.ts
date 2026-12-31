// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { leerCifrasCatalogo } from "../vite.config";

describe("leerCifrasCatalogo", () => {
  const dirs: string[] = [];
  afterEach(() => {
    vi.restoreAllMocks();
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });
  function fichero(contenido: string): string {
    const dir = mkdtempSync(join(tmpdir(), "cifras-"));
    dirs.push(dir);
    const ruta = join(dir, "index.json");
    writeFileSync(ruta, contenido);
    return ruta;
  }

  it("calcula las cifras de un índice válido", () => {
    const ruta = fichero(
      JSON.stringify({
        temas: [{ id: "a" }],
        datasets: [{ temas: ["a"], productor: "X", recursos: [{}, {}] }],
      }),
    );
    expect(leerCifrasCatalogo(ruta)).toEqual({
      tematicas: 1,
      datasets: 1,
      recursos: 2,
      organismos: 1,
    });
  });

  it.each([
    ["ausente", () => join(tmpdir(), "no-existe-cifras", "index.json")],
    ["mal formado", () => fichero("{no es json")],
    ["sin datasets", () => fichero(JSON.stringify({ temas: [] }))],
  ])("devuelve null y avisa una vez con un índice %s", (_nombre, ruta) => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(leerCifrasCatalogo(ruta())).toBeNull();
    expect(aviso).toHaveBeenCalledTimes(1);
  });
});
