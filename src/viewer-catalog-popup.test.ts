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
  interpretarValor,
  mensajePopup,
  renderPopupAtributos,
} from "./viewer-catalog-popup";

const catalogo = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;
const TAXI = "movilidad-cartografia/paradas-de-taxi";
const DISTRITOS = "movilidad-cartografia/distritos";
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
    expect(
      grupos[0]?.entidades[0]?.atributos.map((a) => [a.clave, a.valor.texto]),
    ).toEqual([["b", "2"]]);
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

  it("escapa valores y nombres de atributo, y abre solo la primera sección", () => {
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
    expect(detalles[0]!.open).toBe(true);
    expect(detalles[1]!.open).toBe(false);
    expect(cont.querySelector(".catalog-popup")?.getAttribute("role")).toBe("group");
    expect(mensajePopup(grupos)).toBe("Atributos de 2 capas en el punto seleccionado.");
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
        }),
      ],
      [capa(DISTRITOS)],
      catalogo,
    );
    expect(grupos[0]?.entidades[0]?.atributos.map((a) => a.clave)).toEqual(["name"]);
  });

  it("presenta imágenes y enlaces http(s) y descarta otros esquemas", () => {
    expect(
      interpretarValor("gx_media_links", "https://lh3.googleusercontent.com/umsh/abc"),
    ).toMatchObject({
      texto: "",
      imagenes: ["https://lh3.googleusercontent.com/umsh/abc"],
    });
    expect(interpretarValor("foto", "https://x.test/a.jpg").imagenes).toHaveLength(1);
    expect(interpretarValor("web", "https://x.test/pagina").enlaces).toEqual([
      { url: "https://x.test/pagina", etiqueta: "https://x.test/pagina" },
    ]);
    const html = interpretarValor(
      "description",
      "{'@type': 'html', 'value': '<img src=\\'https://x.test/f.png\\'><br>Texto <a href=\\'javascript:alert(1)\\'>mal</a>'}",
    );
    expect(html.imagenes).toEqual(["https://x.test/f.png"]);
    expect(html.enlaces).toEqual([]);
    expect(html.texto).toBe("Texto mal");
    expect(interpretarValor("x", "javascript:alert(1)").enlaces).toEqual([]);
    const json = interpretarValor(
      "description",
      JSON.stringify({
        "@type": "html",
        value: '<img src="https://x.test/g.jpg"><br>Hola',
      }),
    );
    expect(json).toMatchObject({ texto: "Hola", imagenes: ["https://x.test/g.jpg"] });
    const [vacio] = agruparAtributos(
      [
        entidad(DISTRITOS, {
          name: "A",
          description: JSON.stringify({ "@type": "html", value: "" }),
        }),
      ],
      [capa(DISTRITOS)],
      catalogo,
    );
    expect(vacio?.entidades[0]?.atributos.map((x) => x.clave)).toEqual(["name"]);
    const cont = document.createElement("div");
    const [grupo] = agruparAtributos(
      [entidad(DISTRITOS, { foto: "https://x.test/a.jpg", web: "https://x.test/p" })],
      [capa(DISTRITOS)],
      catalogo,
    );
    cont.innerHTML = renderPopupAtributos([grupo!]);
    expect(cont.querySelector("img")?.getAttribute("referrerpolicy")).toBe(
      "no-referrer",
    );
    expect(
      cont.querySelectorAll('a[target="_blank"][rel="noopener noreferrer"]'),
    ).toHaveLength(2);
  });
});
