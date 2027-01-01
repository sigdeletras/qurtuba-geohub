import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { activarMenuCabecera, renderSiteFooter, renderSiteHeader } from "./site-chrome";
import fuente from "./site-chrome.ts?raw";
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

describe("menú de la cabecera", () => {
  const pintar = () => {
    document.body.innerHTML = `${renderSiteHeader({
      homeHref: "./",
      projectHref: "#proyecto",
      base: "./",
    })}<main><a id="fuera" href="#contenido">Contenido</a></main>`;
  };
  const boton = () => document.querySelector<HTMLButtonElement>(".site-menu-toggle")!;
  const estado = () => boton().getAttribute("aria-expanded");
  const enlace = () => document.querySelector<HTMLAnchorElement>(".site-nav a")!;
  const escape = () =>
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );

  beforeAll(() => activarMenuCabecera(document));
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("offers a closed button that controls the navigation", () => {
    pintar();
    const nav = document.querySelector(".site-nav")!;

    expect(boton().getAttribute("type")).toBe("button");
    expect(boton().textContent?.trim()).toBe("Menú");
    expect(estado()).toBe("false");
    expect(nav.id).toBe("site-nav");
    expect(boton().getAttribute("aria-controls")).toBe(nav.id);
    expect(boton().nextElementSibling).toBe(nav);
  });

  it("groups the registry applications under Aplicaciones", () => {
    pintar();
    const grupo = document.querySelector('.site-nav [role="group"]')!;
    const rotulo = document.getElementById(grupo.getAttribute("aria-labelledby") ?? "");

    expect(rotulo?.textContent?.trim()).toBe("Aplicaciones");
    expect(
      Array.from(grupo.querySelectorAll("a"), (a) => a.textContent?.trim()),
    ).toEqual(getAplicacionesDisponibles().map((aplicacion) => aplicacion.nombre));
  });

  it("opens with every link in place and closes with the button", () => {
    pintar();
    boton().click();
    expect(estado()).toBe("true");
    expect(document.querySelectorAll("#site-nav a")).toHaveLength(7);
    expect(document.querySelectorAll("#site-nav button")).toHaveLength(0);
    boton().click();
    expect(estado()).toBe("false");
  });

  it("closes when a navigation link is activated", () => {
    pintar();
    boton().click();
    enlace().addEventListener("click", (evento) => evento.preventDefault());
    enlace().click();
    expect(estado()).toBe("false");
  });

  it("closes with Escape and returns focus to the button", () => {
    pintar();
    boton().click();
    enlace().focus();
    escape();
    expect(estado()).toBe("false");
    expect(document.activeElement).toBe(boton());
  });

  it("closes with Escape without moving focus from outside the header", () => {
    pintar();
    boton().click();
    const fuera = document.getElementById("fuera")!;
    fuera.focus();
    escape();
    expect(estado()).toBe("false");
    expect(document.activeElement).toBe(fuera);
  });

  it("toggles once after a repeated activation", () => {
    activarMenuCabecera(document);
    pintar();
    boton().click();
    expect(estado()).toBe("true");
  });

  it("keeps working on a header painted again", () => {
    pintar();
    pintar();
    boton().click();
    expect(estado()).toBe("true");
  });

  it("does not import the application registry", () => {
    expect(fuente).not.toMatch(/^import[^;]*viewer-apps/m);
  });
});

describe("renderSiteFooter", () => {
  for (const base of ["./", "/qurtuba-geohub/"]) {
    it(`names the author with a link to Origen with base ${base}`, () => {
      const root = document.createElement("div");
      root.innerHTML = renderSiteFooter("#inicio", base);
      const enlace = root.querySelector(".footer-mission a");

      expect(enlace?.textContent).toBe("Patricio Soriano Castro");
      expect(enlace?.getAttribute("href")).toBe(`${base}origen.html`);
    });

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
