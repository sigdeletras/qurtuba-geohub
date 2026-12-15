import { describe, expect, it } from "vitest";
import { renderFicha } from "./ficha";
import { LOD1_DATUM_NOTE } from "./viewer-capabilities";

describe("renderFicha", () => {
  it("renders the Mediciones sheet with its usage, scope and provenance", () => {
    const root = document.createElement("div");

    renderFicha(root, "mediciones");

    expect(root.querySelector("h1")?.textContent).toBe("Mediciones");
    expect(root.querySelector(".eyebrow")?.textContent).toBe("Capacidad del visor");
    expect(root.querySelector(".sheet-summary")?.textContent).toContain(
      "Consulta coordenadas",
    );
    expect(root.querySelector('[aria-labelledby="sheet-como-se-usa"]')).not.toBeNull();
    expect(root.querySelector('[aria-labelledby="sheet-alcance"]')).not.toBeNull();
    expect(
      root.querySelector('[aria-labelledby="sheet-datos"]')?.textContent,
    ).toContain("PNOA");
    expect(
      root.querySelector('[aria-labelledby="sheet-limitaciones"]')?.textContent,
    ).toContain("planimétricas");
    expect(root.querySelector("#sheet-vistas-title")?.textContent).toBe(
      "Vistas y herramientas",
    );
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html?cap=mediciones",
    );
    expect(root.querySelectorAll(".site-header a")[1]?.getAttribute("href")).toBe("./");
    expect(document.title).toBe("Mediciones · Qurtuba GeoHub");
  });

  it("renders the Edificios 3D sheet with canonical link and datum note", () => {
    const root = document.createElement("div");

    renderFicha(root, "edificios-noroeste");

    expect(root.querySelector("h1")?.textContent).toBe("Edificios 3D");
    expect(root.querySelector(".eyebrow")?.textContent).toBe("Capacidad del visor");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html?capa=lod1&view=3d",
    );
    expect(
      root.querySelector('[aria-labelledby="sheet-limitaciones"]')?.textContent,
    ).toContain(LOD1_DATUM_NOTE);
    expect(root.textContent).not.toContain("Aplicación");
    expect(document.title).toBe("Edificios 3D · Qurtuba GeoHub");
  });

  it("renders the general viewer sheet when no capability is requested", () => {
    const root = document.createElement("div");

    renderFicha(root, null);

    expect(root.querySelector("h1")?.textContent).toBe("Visor único");
    expect(root.querySelector(".eyebrow")?.textContent).toBe("Visor único");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(
      root.querySelector('[aria-labelledby="sheet-capacidades-title"]')?.textContent,
    ).toContain("Mediciones");
    expect(
      root.querySelector('[aria-labelledby="sheet-capacidades-title"]')?.textContent,
    ).toContain("Edificios 3D");
    expect(
      root.querySelectorAll('a[href="./visor.html?cap=mediciones"]').length,
    ).toBeGreaterThan(0);
    expect(
      root.querySelectorAll('a[href="./visor.html?capa=lod1&view=3d"]').length,
    ).toBeGreaterThan(0);
    expect(
      root.querySelector('[aria-labelledby="sheet-limitaciones"]')?.textContent,
    ).toContain(LOD1_DATUM_NOTE);
    expect(document.title).toBe("Visor único · Qurtuba GeoHub");
  });

  it("shows a recoverable state when the capability does not exist", () => {
    const root = document.createElement("div");

    renderFicha(root, "desconocida");

    expect(root.querySelector("h1")?.textContent).toBe("Capacidad no encontrada");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(document.title).toBe("Capacidad no encontrada · Qurtuba GeoHub");
  });
});
