import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Catalogo } from "./catalogo-data";
import type { CapaCatalogo } from "./viewer-catalog-layers";
import {
  MAX_CARACTERES_VALOR,
  MAX_ENTIDADES_POR_CAPA,
  agruparAtributos,
  formatearValor,
  textoAtributo,
  mensajePopup,
  renderPopupAtributos,
} from "./viewer-catalog-popup";

const catalogo = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;
const TAXI = "movilidad-aparcamiento/paradas-de-taxi";
const DISTRITOS = "distritos-municipales/distritos";
const estilo = { relleno: "#000000", contorno: "#ffffff" };
const capa = (ref: string, visible = true): CapaCatalogo => ({ ref, visible, estilo });
const entidad = (ref: string, propiedades: Record<string, unknown>) => ({
  layer: { id: `catalogo:${ref}:fill` },
  properties: propiedades,
});

describe("popup de atributos del catálogo", () => {
  it("agrupa por capa en el orden de dibujo y omite capas ocultas", () => {
    const grupos = agruparAtributos(
      [entidad(DISTRITOS, { a: 1 }), entidad(TAXI, { b: 2 })],
      [capa(TAXI), capa(DISTRITOS, false)],
      catalogo,
    );
    expect(grupos.map((g) => g.ref)).toEqual([TAXI]);
    expect(grupos[0]?.entidades[0]?.atributos).toEqual([["b", "2"]]);
  });

  it("respeta el orden de la lista y elimina fragmentos duplicados", () => {
    const grupos = agruparAtributos(
      [entidad(TAXI, { n: 1 }), entidad(TAXI, { n: 1 }), entidad(DISTRITOS, { n: 2 })],
      [capa(DISTRITOS), capa(TAXI)],
      catalogo,
    );
    expect(grupos.map((g) => g.ref)).toEqual([DISTRITOS, TAXI]);
    expect(grupos[1]?.total).toBe(1);
  });

  it("limita entidades por capa y caracteres por valor", () => {
    const muchas = Array.from({ length: MAX_ENTIDADES_POR_CAPA + 3 }, (_, i) =>
      entidad(TAXI, { i }),
    );
    const [grupo] = agruparAtributos(muchas, [capa(TAXI)], catalogo);
    expect(grupo?.entidades).toHaveLength(MAX_ENTIDADES_POR_CAPA);
    expect(grupo?.entidadesOcultas).toBe(3);
    expect(renderPopupAtributos([grupo!])).toContain("y 3 más");
    const largo = formatearValor("x".repeat(MAX_CARACTERES_VALOR + 50));
    expect(largo).toHaveLength(MAX_CARACTERES_VALOR + 1);
    expect(largo.endsWith("…")).toBe(true);
    expect(formatearValor(null)).toBe("—");
    expect(formatearValor({ a: 1 })).toBe('{"a":1}');
  });

  it("escapa valores y nombres de atributo; con varias capas las secciones arrancan plegadas", () => {
    const grupos = agruparAtributos(
      [
        entidad(TAXI, { '<img src=x onerror="a()">': 'a"<3&' }),
        entidad(DISTRITOS, { k: "v" }),
      ],
      [capa(TAXI), capa(DISTRITOS)],
      catalogo,
    );
    const cont = document.createElement("div");
    cont.innerHTML = renderPopupAtributos(grupos);
    expect(cont.querySelector("img")).toBeNull();
    expect(cont.querySelector("dd")?.textContent).toBe('a"<3&');
    expect(cont.querySelector("b")).toBeNull();
    const detalles = cont.querySelectorAll("details");
    expect(detalles).toHaveLength(2);
    expect(detalles[0]!.open).toBe(false);
    expect(detalles[1]!.open).toBe(false);
    const [unica] = agruparAtributos([entidad(TAXI, { a: 1 })], [capa(TAXI)], catalogo);
    cont.innerHTML = renderPopupAtributos([unica!]);
    expect(cont.querySelector("details")!.open).toBe(true);
    expect(cont.querySelector(".catalog-popup")?.getAttribute("role")).toBe("group");
    expect(mensajePopup(grupos)).toBe(
      "Atributos de 2 recursos en el punto seleccionado.",
    );
  });
  it("oculta las propiedades de estilo KML pero conserva el resto", () => {
    const grupos = agruparAtributos(
      [
        entidad(DISTRITOS, {
          name: "Centro",
          styleUrl: "#poly-FF9900",
          fill: "#ff9900",
          "fill-opacity": "0.25",
          stroke: "#ff9900",
          "stroke-width": "2",
          "stroke-opacity": "1",
          "marker-color": "#000",
          gx_media_links: "https://x.test/a.jpg",
        }),
      ],
      [capa(DISTRITOS)],
      catalogo,
    );
    expect(grupos[0]?.entidades[0]?.atributos.map(([k]) => k)).toEqual(["name"]);
  });

  it("reduce el HTML a texto, muestra URL como texto y omite valores vacíos", () => {
    expect(textoAtributo("https://x.test/a.jpg")).toBe("https://x.test/a.jpg");
    const html = JSON.stringify({
      "@type": "html",
      value:
        '<img src="https://x.test/g.jpg"><br>Hola <a href="https://x.test">mundo</a>',
    });
    expect(textoAtributo(html)).toBe("Hola mundo");
    expect(textoAtributo(JSON.stringify({ "@type": "html", value: "" }))).toBe("");
    const cont = document.createElement("div");
    const [grupo] = agruparAtributos(
      [
        entidad(DISTRITOS, {
          name: "A",
          description: html,
          vacio: JSON.stringify({ "@type": "html", value: "" }),
        }),
      ],
      [capa(DISTRITOS)],
      catalogo,
    );
    expect(grupo?.entidades[0]?.atributos.map(([k]) => k)).toEqual([
      "name",
      "description",
    ]);
    cont.innerHTML = renderPopupAtributos([grupo!]);
    expect(cont.querySelector("img")).toBeNull();
    expect(cont.querySelector("a")).toBeNull();
  });

  it("no limita el número de atributos de una entidad", () => {
    const muchos = Object.fromEntries(
      Array.from({ length: 60 }, (_, i) => [`k${i}`, i]),
    );
    const [grupo] = agruparAtributos([entidad(TAXI, muchos)], [capa(TAXI)], catalogo);
    expect(grupo?.entidades[0]?.atributos).toHaveLength(60);
  });
});

describe("popup con el HTML de los recursos municipales", () => {
  it.each([
    "movilidad-aparcamiento/bicicletas",
    "movilidad-aparcamiento/bus",
    "movilidad-aparcamiento/zonas-pmr",
    "red-municipal-de-bibliotecas/bibliotecas-visualizacion",
    "transporte-taxi/paradas-de-taxi-visualizacion",
  ])("%s se muestra como texto, sin elementos de los datos", (ref) => {
    const datos = JSON.parse(
      readFileSync(
        resolve(process.cwd(), `public/data/catalogo/${ref}.geojson`),
        "utf8",
      ),
    ) as { features: { properties: Record<string, unknown> }[] };
    expect(JSON.stringify(datos)).toMatch(/<(br|img)/i);
    const cont = document.createElement("div");
    for (const { properties } of datos.features) {
      const grupos = agruparAtributos(
        [entidad(ref, properties)],
        [capa(ref)],
        catalogo,
      );
      cont.innerHTML = renderPopupAtributos(grupos);
      expect(cont.querySelector("img, a, script, br")).toBeNull();
    }
  });
});
