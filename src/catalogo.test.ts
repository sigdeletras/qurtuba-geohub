import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buscarRecurso,
  contarPorTema,
  filtrarDatasets,
  filtrosDesdeUrl,
  urlCatalogo,
  urlVisorRecurso,
  type Catalogo,
} from "./catalogo-data";
import { actualizarListado, renderFichaDataset, renderListado } from "./catalogo";
import {
  referenciaCatalogo,
  renderAvisoCatalogo,
  tieneGeometria,
} from "./viewer-catalog-layer";

const raiz = process.cwd();
const catalogo = JSON.parse(
  readFileSync(resolve(raiz, "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;

describe("datos del catálogo", () => {
  it("incluye cuatro datasets, cuatro temáticas y seis recursos", () => {
    expect(catalogo.datasets).toHaveLength(4);
    expect(catalogo.temas).toHaveLength(4);
    expect(catalogo.datasets.flatMap((d) => d.recursos)).toHaveLength(6);
  });

  it("cada recurso apunta a un GeoJSON existente con el tamaño y SHA-256 registrados", () => {
    for (const dataset of catalogo.datasets) {
      for (const recurso of dataset.recursos) {
        const ruta = resolve(raiz, "public", recurso.archivo);
        expect(existsSync(ruta), recurso.archivo).toBe(true);
        const bytes = readFileSync(ruta);
        expect(bytes.length).toBe(recurso.bytes);
        expect(createHash("sha256").update(bytes).digest("hex")).toBe(recurso.sha256);
      }
    }
  });

  it("conserva productor, licencia, atribución y URL original", () => {
    for (const dataset of catalogo.datasets) {
      expect(dataset.productor).toContain("Ayuntamiento");
      expect(dataset.licencia.id).toBe("CC-BY-3.0");
      expect(dataset.atribucion).not.toBe("");
      expect(dataset.fuente_url).toMatch(/^https:\/\/datosabiertos\.cordoba\.es\//);
      for (const recurso of dataset.recursos) {
        expect(recurso.url_origen).toMatch(/^https:\/\/datosabiertos\.cordoba\.es\//);
      }
    }
  });

  it("todos los temas de un dataset existen", () => {
    const ids = new Set(catalogo.temas.map((tema) => tema.id));
    for (const dataset of catalogo.datasets) {
      expect(dataset.temas.length).toBeGreaterThan(0);
      for (const tema of dataset.temas) expect(ids.has(tema)).toBe(true);
    }
  });
});

describe("filtros", () => {
  it("cuenta datasets por temática", () => {
    const cuentas = contarPorTema(catalogo);
    expect([...cuentas.values()]).toEqual([1, 1, 1, 1]);
  });

  it("busca por texto ignorando tildes y mayúsculas", () => {
    expect(
      filtrarDatasets(catalogo, { texto: "FUENTES agua" }).map((d) => d.id),
    ).toEqual(["fuentes-de-agua-para-beber"]);
    expect(filtrarDatasets(catalogo, { texto: "taxi" }).map((d) => d.id)).toEqual([
      "movilidad-cartografia",
    ]);
    expect(filtrarDatasets(catalogo, { texto: "inexistente" })).toEqual([]);
  });

  it("combina varios filtros", () => {
    expect(
      filtrarDatasets(catalogo, {
        tema: "residuos-economia-circular",
        licencia: "CC-BY-3.0",
      }),
    ).toHaveLength(1);
    expect(
      filtrarDatasets(catalogo, { tema: "residuos-economia-circular", texto: "taxi" }),
    ).toHaveLength(0);
    expect(filtrarDatasets(catalogo, { ambito: "Distritos" })).toHaveLength(2);
  });

  it("filtra por fecha de actualización", () => {
    expect(filtrarDatasets(catalogo, { desde: "2025-01-01" }).map((d) => d.id)).toEqual(
      ["movilidad-cartografia"],
    );
    expect(filtrarDatasets(catalogo, { hasta: "2024-02-28" }).map((d) => d.id)).toEqual(
      ["fuentes-de-agua-para-beber"],
    );
  });

  it("serializa y recupera los filtros en la URL", () => {
    const url = urlCatalogo({ texto: "agua", tema: "agua-abastecimiento" });
    expect(url).toBe("./catalogo.html?q=agua&tema=agua-abastecimiento");
    expect(filtrosDesdeUrl(url.split("?")[1] ?? "").tema).toBe("agua-abastecimiento");
    expect(urlCatalogo()).toBe("./catalogo.html");
    expect(urlCatalogo({}, "ecoparques")).toBe("./catalogo.html?dataset=ecoparques");
  });
});

describe("interfaz del catálogo", () => {
  const filtros = filtrosDesdeUrl("");

  it("muestra las temáticas con su recuento y el listado", () => {
    const root = document.createElement("div");
    renderListado(root, catalogo, filtros);
    expect(root.querySelectorAll(".cat-theme")).toHaveLength(4);
    expect(root.querySelector(".cat-theme__count")?.textContent).toBe("1 dataset");
    expect(root.querySelectorAll(".cat-card")).toHaveLength(4);
    expect(root.querySelector(".cat-advanced")).not.toBeNull();
    expect(
      root.querySelector('.site-nav a[aria-current="page"]')?.getAttribute("href"),
    ).toBe("./catalogo.html");
  });

  it("actualiza resultados y recuento al filtrar", () => {
    const root = document.createElement("div");
    renderListado(root, catalogo, filtros);
    actualizarListado(root, catalogo, { ...filtros, tema: "agua-abastecimiento" });
    expect(root.querySelectorAll(".cat-card")).toHaveLength(1);
    expect(root.querySelector("#cat-count")?.textContent).toContain(
      "Agua y abastecimiento",
    );
    actualizarListado(root, catalogo, { ...filtros, texto: "zzz" });
    expect(root.querySelector(".cat-empty")).not.toBeNull();
  });

  it("la ficha ofrece visualizar y descargar cada recurso", () => {
    const root = document.createElement("div");
    const dataset = catalogo.datasets[0]!;
    renderFichaDataset(root, catalogo, dataset, "./catalogo.html");
    expect(root.querySelectorAll(".cat-resource")).toHaveLength(3);
    const visor = root.querySelector<HTMLAnchorElement>(".cat-resource .primary-link");
    expect(visor?.getAttribute("href")).toBe(
      urlVisorRecurso(dataset.id, dataset.recursos[0]!.id),
    );
    const descarga = root.querySelector<HTMLAnchorElement>(
      ".cat-resource .secondary-link",
    );
    expect(descarga?.hasAttribute("download")).toBe(true);
    expect(descarga?.getAttribute("href")).toMatch(/^\.\/data\/catalogo\/.+\.geojson$/);
    expect(root.querySelector(".cat-table")).not.toBeNull();
    expect(root.textContent).toContain("CC-BY-3.0");
    expect(root.textContent).toContain("Fuente original");
  });
});

describe("capa del catálogo en el visor", () => {
  it("lee y resuelve la referencia ?catalogo=dataset/recurso", () => {
    expect(referenciaCatalogo("?catalogo=ecoparques%2Fecoparques-visualizacion")).toBe(
      "ecoparques/ecoparques-visualizacion",
    );
    expect(referenciaCatalogo("")).toBeNull();
    expect(
      buscarRecurso(catalogo, "ecoparques/ecoparques-visualizacion")?.recurso.nombre,
    ).toBe("Ecoparques");
    expect(buscarRecurso(catalogo, "ecoparques/nada")).toBeNull();
  });

  it("elige simbología según la geometría y muestra el aviso con enlace de retorno", () => {
    const [dataset, recurso] = [
      catalogo.datasets[0]!,
      catalogo.datasets[0]!.recursos[1]!,
    ];
    expect(tieneGeometria(recurso, "poligono")).toBe(true);
    expect(tieneGeometria(recurso, "punto")).toBe(false);
    const html = renderAvisoCatalogo(dataset, recurso);
    expect(html).toContain("Capa del catálogo");
    expect(html).toContain("catalogo.html?dataset=movilidad-cartografia");
  });
});
