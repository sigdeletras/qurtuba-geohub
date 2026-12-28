import { describe, expect, it } from "vitest";
import { renderSiteHeader } from "./site-chrome";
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
