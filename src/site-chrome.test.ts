import { describe, expect, it } from "vitest";
import { renderSiteFooter, renderSiteHeader } from "./site-chrome";
import { getAplicacionesDisponibles } from "./viewer-apps";

function render(
  base: string,
  current?: "catalogo" | "cuaderno" | "origen",
): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = renderSiteHeader({
    homeHref: `${base}`,
    projectHref: `${base}#proyecto`,
    base,
    current,
  });
  return root;
}

describe("renderSiteHeader", () => {
  for (const base of ["./", "/qurtuba-geohub/"]) {
    it(`lists the seven entries in order with base ${base}`, () => {
      const links = Array.from(render(base).querySelectorAll(".site-nav a"));

      expect(
        links.map((link) => [link.textContent?.trim(), link.getAttribute("href")]),
      ).toEqual([
        ["Proyecto", `${base}#proyecto`],
        ["Explorador", `${base}visor.html`],
        ["Gemelo urbano", `${base}gemelo.html`],
        ["Vista aérea 3D", `${base}vista-aerea-3d.html`],
        ["Catálogo", `${base}catalogo.html`],
        ["Cuaderno", `${base}cuaderno/`],
        ["Origen", `${base}origen.html`],
      ]);
    });
  }

  it("matches the application registry", () => {
    const links = Array.from(render("./").querySelectorAll(".site-nav a")).slice(1, 4);

    expect(
      links.map((link) => [link.textContent?.trim(), link.getAttribute("href")]),
    ).toEqual(
      getAplicacionesDisponibles().map((aplicacion) => [
        aplicacion.nombre,
        `./${aplicacion.entrada}`,
      ]),
    );
  });

  it("marks only the current section", () => {
    expect(render("./").querySelectorAll('[aria-current="page"]')).toHaveLength(0);
    for (const [section, href] of [
      ["catalogo", "./catalogo.html"],
      ["cuaderno", "./cuaderno/"],
      ["origen", "./origen.html"],
    ] as const) {
      const current = render("./", section).querySelectorAll('[aria-current="page"]');
      expect(current).toHaveLength(1);
      expect(current[0]?.getAttribute("href")).toBe(href);
    }
  });
});

describe("renderSiteFooter", () => {
  for (const base of ["./", "/qurtuba-geohub/"]) {
    it(`keeps GitHub out of the Proyecto column with base ${base}`, () => {
      const root = document.createElement("div");
      root.innerHTML = renderSiteFooter("#inicio", base);
      const columnas = Array.from(root.querySelectorAll(".footer-col"));
      const columna = (titulo: string) =>
        columnas.find((col) => col.querySelector("h2")?.textContent === titulo);
      const enlaces = (titulo: string) =>
        Array.from(columna(titulo)?.querySelectorAll("a") ?? []);

      expect(enlaces("Proyecto").map((a) => a.textContent?.trim())).toEqual([
        "Origen",
        "Cómo se construye Qurtuba",
      ]);
      for (const enlace of enlaces("Proyecto")) {
        expect(enlace.getAttribute("href")).not.toContain("github.com");
      }
      expect(
        enlaces("Recursos").map((a) => [a.textContent?.trim(), a.getAttribute("href")]),
      ).toEqual([
        [
          "Licencia",
          "https://github.com/sigdeletras/qurtuba-geohub/blob/master/LICENSE",
        ],
        [
          "Incidencias y sugerencias",
          "https://github.com/sigdeletras/qurtuba-geohub/issues",
        ],
        ["Documentación", "https://github.com/sigdeletras/qurtuba-geohub#readme"],
      ]);
    });
  }
});
