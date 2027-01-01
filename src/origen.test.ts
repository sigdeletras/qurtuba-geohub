import { existsSync } from "node:fs";
import { resolve } from "node:path";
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
    expect(body?.textContent).toContain("Soy Patricio Soriano Castro");
    expect(root.textContent).not.toContain("de su impulsor");
    expect(body?.textContent).toContain("Geoinquietos Córdoba");
    expect(body?.textContent).toContain("OSGeo");
    expect(body?.textContent?.replace(/\s+/g, " ")).toContain("QGIS España");
    expect(body?.textContent).toContain("GeoDevelopers");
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

  it("shows a single photo of the author next to the introduction", () => {
    const root = render();
    const img = root.querySelector(".origin-body > img:first-child");
    const src = img?.getAttribute("src") ?? "";

    expect(root.querySelectorAll("img")).toHaveLength(1);
    expect(src).toBe("./media/autor/patricio-soriano.webp");
    expect(existsSync(resolve(process.cwd(), "public", src))).toBe(true);
    expect(img?.getAttribute("alt")).toBe("Patricio Soriano Castro");
    expect(img?.getAttribute("width")).toBe("320");
    expect(img?.getAttribute("height")).toBe("320");
  });

  it("frames AI as experimentation and avoids defensive disclaimers", () => {
    const root = render();
    const text =
      root.querySelector(".origin-body")?.textContent?.replace(/\s+/g, " ") ?? "";

    expect(text).toContain("experimentación y");
    expect(text).toContain("análisis geográfico");
    expect(text).not.toContain("agentes especializados");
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
      root.querySelector(".origin-closing .primary-link")?.getAttribute("href"),
    ).toBe("./");
    expect(
      root.querySelector(".origin-closing .secondary-link")?.getAttribute("href"),
    ).toBe(
      "https://github.com/sigdeletras/qurtuba-geohub/blob/master/docs/project-vision.md",
    );
  });

  it("uses the shared editorial chapters and section index", () => {
    const root = render();

    expect(root.querySelectorAll(".chapter-index--origin a")).toHaveLength(2);
    expect(root.querySelector(".origin-hero")?.textContent).toContain(
      "Iniciativa independiente",
    );
    expect(
      root.querySelector("#trayectoria")?.classList.contains("chapter--mist"),
    ).toBe(true);
    expect(root.querySelector("#criterio")?.classList.contains("chapter--dark")).toBe(
      true,
    );
    expect(root.querySelector(".site-footer .footer-wordmark")).not.toBeNull();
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
