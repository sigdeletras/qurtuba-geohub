// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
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

  it("admite otra clase para el tamaño", () => {
    expect(svgDe("close", "panel-close-icon").getAttribute("class")).toBe(
      "panel-close-icon",
    );
  });
});
