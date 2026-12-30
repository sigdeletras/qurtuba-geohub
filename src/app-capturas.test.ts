import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  CAPTURAS,
  CAPTURA_ANCHOS,
  CAPTURA_LIMITES,
  rutaImagenCaptura,
  renderCaptura,
} from "./app-capturas";
import { getAplicacion, getAplicacionesDisponibles } from "./viewer-apps";
import type { AplicacionId } from "./viewer-apps";

const PUBLIC = path.resolve(__dirname, "..", "public");

describe("CAPTURAS", () => {
  it("cubre toda aplicación disponible, con la ruta bajo su entrada", () => {
    for (const aplicacion of getAplicacionesDisponibles()) {
      const captura = CAPTURAS[aplicacion.id];
      expect(captura, aplicacion.id).toBeDefined();
      expect(captura?.ruta.startsWith(aplicacion.entrada)).toBe(true);
    }
    for (const [id, captura] of Object.entries(CAPTURAS)) {
      expect(captura.ruta.startsWith(getAplicacion(id)?.entrada ?? "")).toBe(true);
    }
  });

  it("tiene textos alternativos descriptivos y distintos", () => {
    const alts = Object.values(CAPTURAS).map((captura) => captura.alt);
    for (const alt of alts) {
      expect(alt.length).toBeGreaterThan(40);
      expect(alt).not.toMatch(/^(Imagen|Captura)/);
    }
    expect(new Set(alts).size).toBe(alts.length);
  });

  it("devuelve una cadena vacía si la aplicación no tiene captura", () => {
    expect(renderCaptura("inexistente" as AplicacionId)).toBe("");
  });

  it("tiene ficheros WebP del tamaño y del peso declarados", () => {
    for (const id of Object.keys(CAPTURAS) as AplicacionId[]) {
      for (const ancho of CAPTURA_ANCHOS) {
        const fichero = path.join(PUBLIC, rutaImagenCaptura(id, ancho));
        const bytes = readFileSync(fichero);
        expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
        expect(bytes.toString("ascii", 8, 12)).toBe("WEBP");
        expect(bytes.toString("ascii", 12, 16)).toBe("VP8X");
        const w = bytes.readUIntLE(24, 3) + 1;
        const h = bytes.readUIntLE(27, 3) + 1;
        expect([w, h]).toEqual([ancho, (ancho * 5) / 8]);
        expect(statSync(fichero).size).toBeLessThanOrEqual(CAPTURA_LIMITES[ancho]);
      }
    }
  });
});

describe("portada con una aplicación en preparación", () => {
  it("no muestra la tarjeta ni la captura de una aplicación en preparación", async () => {
    vi.resetModules();
    vi.doMock("./viewer-apps", async (importOriginal) => {
      const original = await importOriginal<typeof import("./viewer-apps")>();
      return {
        ...original,
        getAplicacionesDisponibles: () =>
          original
            .getAplicacionesDisponibles()
            .map((a) =>
              a.id === "vista-aerea-3d"
                ? { ...a, estado: "en-preparacion" as const }
                : a,
            )
            .filter((a) => a.estado === "disponible"),
      };
    });
    const { renderApp } = await import("./app");
    const root = document.createElement("div");
    renderApp(root);
    const srcs = Array.from(root.querySelectorAll("main img")).map((img) =>
      img.getAttribute("src"),
    );
    expect(srcs.some((src) => src?.includes("vista-aerea-3d"))).toBe(false);
    expect(srcs).toHaveLength(2);
    expect(root.querySelectorAll(".app-card")).toHaveLength(2);
    vi.doUnmock("./viewer-apps");
    vi.resetModules();
  });
});
