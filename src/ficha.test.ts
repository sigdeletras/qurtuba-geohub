import { describe, expect, it } from "vitest";
import { renderFicha } from "./ficha";
import { LOD1_DATUM_NOTE } from "./viewer-capabilities";

function render(id: string | null): HTMLElement {
  const root = document.createElement("div");
  renderFicha(root, id);
  return root;
}

describe("renderFicha", () => {
  it("renders the Explorador sheet with its usage, scope and provenance", () => {
    const root = render("explorador");

    expect(root.querySelector("h1")?.textContent).toBe("Explorador");
    expect(root.querySelector(".eyebrow")?.textContent).toBe("Aplicación");
    expect(root.querySelector(".sheet-task")?.textContent).toContain(
      "datos abiertos de Córdoba",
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
    expect(
      root.querySelector('[aria-labelledby="sheet-vistas-title"]')?.textContent,
    ).toContain("Catálogo de datos abiertos");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(root.querySelectorAll(".site-header a")[1]?.getAttribute("href")).toBe("./");
    // El Explorador es solo 2D: la ficha no promete 3D ni teselas PNOA.
    const vistas = root.querySelector(
      '[aria-labelledby="sheet-vistas-title"]',
    )?.textContent;
    expect(vistas).toContain("Vista 2D");
    expect(vistas).not.toContain("Vista 3D");
    expect(vistas).not.toContain("Teselas 3D PNOA");
    expect(root.textContent).not.toContain("Capacidad del visor");
    expect(document.title).toBe("Explorador · Qurtuba GeoHub");
  });

  it("renders the Gemelo urbano sheet with its link and the datum note", () => {
    const root = render("gemelo-urbano");

    expect(root.querySelector("h1")?.textContent).toBe("Gemelo urbano");
    expect(root.querySelector(".eyebrow")?.textContent).toBe("Aplicación");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./gemelo.html",
    );
    expect(
      root.querySelector('[aria-labelledby="sheet-limitaciones"]')?.textContent,
    ).toContain(LOD1_DATUM_NOTE);
    expect(
      root.querySelector('[aria-labelledby="sheet-vistas-title"]')?.textContent,
    ).toContain("Edificios LOD1");
    expect(
      root.querySelector('[aria-labelledby="sheet-alcance"]')?.textContent,
    ).not.toContain("excluyentes");
    expect(document.title).toBe("Gemelo urbano · Qurtuba GeoHub");
  });

  it("keeps the previous capability ids resolving to their application", () => {
    expect(render("mediciones").querySelector("h1")?.textContent).toBe("Explorador");
    expect(render("edificios-noroeste").querySelector("h1")?.textContent).toBe(
      "Gemelo urbano",
    );
  });

  it("lists the published applications when no sheet is requested", () => {
    const root = render(null);

    expect(root.querySelector("h1")?.textContent).toBe(
      "Aplicaciones de Qurtuba GeoHub",
    );
    const lista = root.querySelector('[aria-labelledby="sheet-aplicaciones-title"]');
    expect(lista?.textContent).toContain("Explorador");
    expect(lista?.textContent).toContain("Gemelo urbano");
    expect(lista?.textContent).toContain("Vista aérea 3D");
    expect(lista?.querySelectorAll('a[href="./vista-aerea-3d.html"]').length).toBe(1);
    expect(lista?.querySelectorAll('a[href="./visor.html"]').length).toBe(1);
    expect(lista?.querySelectorAll('a[href="./gemelo.html"]').length).toBe(1);
    expect(
      lista?.querySelectorAll('a[href="./ficha.html?app=explorador"]').length,
    ).toBe(1);
    expect(document.title).toBe("Aplicaciones · Qurtuba GeoHub");
  });

  it("renders the Vista aérea 3D sheet with coverage, source and Z caveat", () => {
    const root = render("vista-aerea-3d");

    expect(root.querySelector("h1")?.textContent).toBe("Vista aérea 3D");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./vista-aerea-3d.html",
    );
    expect(
      root.querySelector('[aria-labelledby="sheet-alcance"]')?.textContent,
    ).toContain("AND_2025_14021_COR");
    expect(
      root.querySelector('[aria-labelledby="sheet-datos"]')?.textContent,
    ).toContain("servicios3d.idee.es");
    expect(
      root.querySelector('[aria-labelledby="sheet-limitaciones"]')?.textContent,
    ).toContain("Z devuelta por PNOA 3D");
    expect(document.title).toBe("Vista aérea 3D · Qurtuba GeoHub");
  });

  it("shows a recoverable state when the application does not exist", () => {
    for (const id of ["desconocida"]) {
      const root = render(id);

      expect(root.querySelector("h1")?.textContent).toBe("Aplicación no encontrada");
      expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
        "./visor.html",
      );
      expect(document.title).toBe("Aplicación no encontrada · Qurtuba GeoHub");
    }
  });
});
