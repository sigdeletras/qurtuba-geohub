// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  renderMenuButtons,
  renderSearchPanel,
  renderSelectedResult,
  renderViewControl,
} from "./viewer-chrome";
import { ICONO_IDS, icono, type IconoId } from "./viewer-icons";

const INVENTARIO: IconoId[] = [
  "search",
  "view-2d",
  "view-3d",
  "base-map",
  "data-catalog",
  "map-layers",
  "measure",
  "measure-coordinate",
  "measure-distance",
  "measure-length",
  "measure-area",
  "query-coordinate-3d",
  "finish",
  "undo",
  "cancel",
  "remove",
  "copy",
  "close",
  "share",
  "app-sheet",
  "cadastre",
  "center-scope",
  "reorder",
  "info",
  "attribute-table",
  "expand",
  "draw-zone",
  "add-center-vertex",
];

const svgDe = (id: IconoId, clase?: string): SVGElement => {
  const contenedor = document.createElement("div");
  contenedor.innerHTML = icono(id, clase);
  expect(contenedor.children).toHaveLength(1);
  return contenedor.querySelector("svg")!;
};

describe("catálogo de iconos del visor", () => {
  it("contiene los conceptos del inventario", () => {
    expect([...ICONO_IDS].sort()).toEqual([...INVENTARIO].sort());
  });

  it.each(ICONO_IDS)("%s cumple la convención SVG", (id) => {
    const svg = svgDe(id);
    expect(
      Object.fromEntries([...svg.attributes].map((a) => [a.name, a.value])),
    ).toEqual({
      class: "tool-icon",
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      focusable: "false",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    });
    expect(svg.children.length).toBeGreaterThan(0);
    // Ningún trazo interior redefine el estilo común.
    expect(svg.querySelector("[fill], [stroke], [stroke-width], [style]")).toBeNull();
  });

  it("no repite el trazado entre identificadores", () => {
    const trazados = ICONO_IDS.map((id) => svgDe(id).innerHTML);
    expect(new Set(trazados).size).toBe(ICONO_IDS.length);
  });

  it("admite otra clase para el tamaño", () => {
    expect(svgDe("close", "panel-close-icon").getAttribute("class")).toBe(
      "panel-close-icon",
    );
  });
});

describe("iconos de los controles del visor", () => {
  const montar = (html: string): HTMLElement => {
    const contenedor = document.createElement("div");
    contenedor.innerHTML = html;
    return contenedor;
  };
  const trazado = (raiz: HTMLElement, selector: string): string =>
    raiz.querySelector(`${selector} svg`)!.innerHTML;

  it("distingue Consulta de Mediciones y de la vista 3D", () => {
    const raiz = montar(
      renderViewControl("3d") + renderMenuButtons({ mediciones: true, consulta: true }),
    );
    const consulta = trazado(raiz, '[data-menu="consulta"]');
    expect(consulta).not.toBe(trazado(raiz, '[data-menu="mediciones"]'));
    expect(consulta).not.toBe(trazado(raiz, '[data-view="3d"]'));
  });

  it("cierra, limpia y quita en el buscador con el mismo icono y nombre", () => {
    const raiz = montar(renderSearchPanel() + renderSelectedResult());
    const cerrar = montar(icono("close")).querySelector("svg")!.innerHTML;
    for (const [id, nombre] of [
      ["viewer-search-clear", "Limpiar búsqueda"],
      ["viewer-search-panel-close", "Cerrar buscador"],
      ["viewer-search-result-clear", "Quitar resultado del mapa"],
    ]) {
      const boton = raiz.querySelector(`#${id}`)!;
      expect(boton.getAttribute("aria-label")).toBe(nombre);
      expect(boton.textContent).toBe("");
      expect(trazado(raiz, `#${id}`)).toBe(cerrar);
    }
  });
});

describe("SVG de interfaz fuera del catálogo", () => {
  const fuentes = import.meta.glob<string>(
    ["./viewer*.ts", "./panel-close.ts", "!./*.test.ts"],
    { query: "?raw", import: "default", eager: true },
  );
  // Excepciones de la especificación: composición propia del Gemelo y leyenda
  // cartográfica (viewBox de 16).
  const permitidos: Record<string, RegExp> = {
    "./viewer-gemelo-dashboard.ts": /<svg \$\{SVG_ATTRS\}>/g,
    "./viewer-catalog-panels.ts": /<svg viewBox="0 0 16 16"/g,
  };

  it("no deja definiciones en los módulos del visor", () => {
    expect(Object.keys(fuentes)).toContain("./viewer-chrome.ts");
    const conSvg = Object.entries(fuentes)
      .filter(([ruta]) => ruta !== "./viewer-icons.ts")
      .filter(([ruta, codigo]) =>
        codigo.replace(permitidos[ruta] ?? /(?!)/g, "").includes("<svg"),
      )
      .map(([ruta]) => ruta);
    expect(conSvg).toEqual([]);
  });
});
