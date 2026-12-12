import { describe, expect, it } from "vitest";
import { renderOrigen } from "./origen";

function render(): HTMLElement {
  const root = document.createElement("div");
  renderOrigen(root);
  return root;
}

describe("renderOrigen", () => {
  it("presents the professional trajectory with inline verified links", () => {
    const root = render();
    const body = root.querySelector(".origin-body");

    expect(root.querySelector("main h1")?.textContent).toBe(
      "Una iniciativa abierta sobre Córdoba.",
    );
    expect(body?.textContent).toContain("Patricio Soriano Castro");
    expect(body?.textContent).toContain("Geoinquietos Córdoba");
    expect(body?.textContent).toContain("OSGeo");
    expect(body?.textContent).toContain("Geoinnova");
    expect(body?.textContent).toContain("Spanish INSPIRE Catastral Downloader");

    const links = Array.from(body?.querySelectorAll("a") ?? []).map((link) =>
      link.getAttribute("href"),
    );
    expect(links).toEqual([
      "https://sigdeletras.com/sobre-mi/",
      "https://github.com/sigdeletras",
      "https://es.linkedin.com/in/patriciosorianocastro",
      "https://geoinnova.org/quienes-somos/",
      "https://sigdeletras.com/",
      "https://sigdeletras.com/formacion/",
      "https://sigdeletras.com/presentaciones/",
      "https://geoinquietos.org/grupos/cordoba",
      "https://www.osgeo.org/",
      "https://github.com/sigdeletras/Spanish_Inspire_Catastral_Downloader",
      "https://github.com/sigdeletras/qurtuba-geohub/blob/master/docs/project-vision.md",
      "./cuaderno/",
    ]);
  });

  it("frames AI as experimentation and avoids defensive disclaimers", () => {
    const root = render();
    const text =
      root.querySelector(".origin-body")?.textContent?.replace(/\s+/g, " ") ?? "";

    expect(text).toContain("experimentación y aprendizaje");
    expect(text).toContain("sin convertirla en una funcionalidad de producción");
    expect(text).not.toContain("CV");
    expect(text).not.toContain("portfolio");
    expect(text).not.toContain("No es un portal oficial");
  });

  it("marks the origin page as current and links back to the project", () => {
    const root = render();

    expect(
      root.querySelector('.site-nav a[aria-current="page"]')?.getAttribute("href"),
    ).toBe("./origen.html");
    expect(
      root.querySelector(".sheet-actions .primary-link")?.getAttribute("href"),
    ).toBe("./");
  });

  it("uses secure external URLs", () => {
    const root = render();
    const externalLinks = Array.from(root.querySelectorAll('a[href^="http"]'));

    expect(externalLinks.length).toBeGreaterThan(0);
    for (const link of externalLinks) {
      expect(link.getAttribute("href")).toMatch(/^https:\/\//);
    }
  });
});
