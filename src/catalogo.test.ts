import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  contarCatalogo,
  contarPorTema,
  contarRecursos,
  contarRecursosPorTema,
  etiquetaConjuntos,
  etiquetaRecursos,
  renderCifrasCatalogo,
  resumirTexto,
  filtrarDatasets,
  filtrosDesdeUrl,
  recursosCoincidentes,
  urlCatalogo,
  urlVisorRecurso,
  urlVisorTema,
  type Catalogo,
} from "./catalogo-data";
import { CORDOBA_BBOX } from "./geosearch";
import {
  actualizarListado,
  iniciarCatalogo,
  renderFichaDataset,
  renderListado,
} from "./catalogo";
import { textoConjunto, textoRecurso } from "./catalogo-textos";

const raiz = process.cwd();
const catalogo = JSON.parse(
  readFileSync(resolve(raiz, "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;

const municipales = catalogo.datasets.filter(
  (d) =>
    !d.id.startsWith("dera-") &&
    !d.id.startsWith("cdau-") &&
    !d.id.startsWith("espand-") &&
    !d.id.startsWith("openrta-"),
);
const cdau = catalogo.datasets.filter((d) => d.id.startsWith("cdau-"));
const dera = catalogo.datasets.filter((d) => d.id.startsWith("dera-"));
const espand = catalogo.datasets.filter((d) => d.id.startsWith("espand-"));
const openrta = catalogo.datasets.filter((d) => d.id.startsWith("openrta-"));

describe("datos del catálogo", () => {
  it("incluye 13 datasets municipales, 13 de DERA, 1 de CDAU, 1 de ESPAND y 1 de OPEN RTA, con 15 temáticas y 187 recursos", () => {
    expect(municipales).toHaveLength(13);
    expect(dera).toHaveLength(13);
    expect(cdau).toHaveLength(1);
    expect(catalogo.temas).toHaveLength(15);
    expect(municipales.flatMap((d) => d.recursos)).toHaveLength(36);
    expect(dera.flatMap((d) => d.recursos)).toHaveLength(137);
    expect(cdau.flatMap((d) => d.recursos)).toHaveLength(3);
    expect(espand).toHaveLength(1);
    expect(espand.flatMap((d) => d.recursos)).toHaveLength(2);
    expect(openrta).toHaveLength(1);
    expect(openrta.flatMap((d) => d.recursos)).toHaveLength(9);
  });

  it("los recursos municipales tienen descripción y quedan en el entorno de Córdoba", () => {
    const [oeste, sur, este, norte] = CORDOBA_BBOX;
    for (const recurso of municipales.flatMap((d) => d.recursos)) {
      expect(recurso.descripcion, recurso.id).not.toBe("");
      const [xmin, ymin, xmax, ymax] = recurso.bbox;
      expect(xmin, recurso.id).toBeGreaterThanOrEqual(oeste);
      expect(ymin, recurso.id).toBeGreaterThanOrEqual(sur);
      expect(xmax, recurso.id).toBeLessThanOrEqual(este);
      expect(ymax, recurso.id).toBeLessThanOrEqual(norte);
    }
  });

  it("no publica los recursos excluidos", () => {
    const ids = municipales.map((d) => d.id);
    expect(ids).not.toContain("centros-deportivos-municipales");
  });

  it("el dataset CDAU tiene licencia CC BY 4.0, atribución literal y transformaciones", () => {
    const [dataset] = cdau;
    expect(dataset.licencia.id).toBe("CC-BY-4.0");
    expect(dataset.licencia.url).toBe(
      "https://www.callejerodeandalucia.es/portal/aviso-legal",
    );
    expect(dataset.atribucion).toBe(
      "Fuente: Callejero Digital de Andalucía Unificado (CDAU)",
    );
    expect(dataset.recursos.map((r) => r.id)).toEqual(["portalpk", "tramo", "vial"]);
    for (const recurso of dataset.recursos) {
      expect(recurso.transformaciones?.[0]).toContain("EPSG:4258");
    }
    expect(dataset.recursos[2].transformaciones?.join(" ")).toContain("sin geometría");
  });

  it("el dataset ESPAND tiene licencia CC BY 4.0, atribución, fecha y recursos", () => {
    const [dataset] = espand;
    expect(dataset.licencia.id).toBe("CC-BY-4.0");
    expect(dataset.atribucion).toContain("ESPAND");
    expect(dataset.actualizado).toBe("2026-12-18");
    expect(dataset.recursos.map((r) => r.id)).toEqual([
      "parcelas-catastrales",
      "directorio-establecimientos",
    ]);
    for (const recurso of dataset.recursos) {
      expect(recurso.transformaciones?.join(" ")).toContain("EPSG:25830");
    }
  });

  it("el dataset OPEN RTA está en «Turismo», con licencia, limitaciones y 9 categorías", () => {
    const [dataset] = openrta;
    expect(dataset.temas).toEqual(["turismo"]);
    expect(dataset.licencia.id).toBe("CC-BY-4.0");
    expect(dataset.atribucion).toContain("OPEN RTA");
    expect(dataset.actualizado).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dataset.descripcion).toContain("no demuestra actividad");
    expect(dataset.descripcion).toContain("sin coordenadas");
    expect(dataset.recursos.map((r) => r.id)).toEqual([
      "viviendas-uso-turistico",
      "establecimientos-hoteleros",
      "viviendas-turisticas-alojamiento-rural",
      "apartamentos-turisticos",
      "casas-rurales",
      "agencias-viajes",
      "oficinas-turismo",
      "campamentos-turismo",
      "puntos-informacion-turistica",
    ]);
    for (const recurso of dataset.recursos) {
      expect(recurso.geometria).toEqual(["Point"]);
      expect(recurso.transformaciones?.join(" ")).toContain("EPSG:25830");
    }
  });

  it("las descripciones de los datasets DERA son generales y no enumeran capas", () => {
    for (const dataset of dera) {
      expect(dataset.descripcion).toMatch(/^Capas (de|del) .+ de DERA/);
      expect(dataset.descripcion).toContain("término municipal de Córdoba");
    }
  });

  it("solo las 6 capas con datos de OSM llevan nota de origen, literal y sin riesgo", () => {
    const conNota = dera
      .flatMap((d) => d.recursos)
      .filter((r) => r.nota_origen !== undefined)
      .map((r) => r.id)
      .sort();
    expect(conNota).toEqual([
      "t01-02-puertomontana",
      "t07-06-zonaverde",
      "t09-09-paradaautobus",
      "t09-23-carrilbici",
      "t12-14-grancomercio",
      "t12-22-establecimientoocio",
    ]);
    for (const recurso of dera.flatMap((d) => d.recursos)) {
      if (recurso.nota_origen === undefined) continue;
      expect(recurso.nota_origen.trim()).not.toBe("");
      expect(recurso.nota_origen).toMatch(/Open ?Street ?Map|OSM/i);
      expect(recurso.nota_origen).not.toMatch(/ODbL|riesgo/i);
    }
    expect(municipales.flatMap((d) => d.recursos).some((r) => "nota_origen" in r)).toBe(
      false,
    );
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
    for (const dataset of municipales) {
      expect(dataset.productor).toContain("Ayuntamiento");
      expect(dataset.licencia.id).toBe("CC-BY-3.0");
      expect(dataset.atribucion).not.toBe("");
      expect(dataset.fuente_url).toMatch(/^https:\/\/datosabiertos\.cordoba\.es\//);
      for (const recurso of dataset.recursos) {
        expect(recurso.url_origen).toMatch(/^https:\/\/datosabiertos\.cordoba\.es\//);
      }
    }
  });

  it("los datasets DERA llevan licencia CC-BY-4.0, atribución, fuente y transformaciones", () => {
    for (const dataset of dera) {
      expect(dataset.licencia.id).toBe("CC-BY-4.0");
      expect(dataset.atribucion).toBe(
        "Fuente: Instituto de Estadística y Cartografía de Andalucía",
      );
      expect(dataset.fuente_url).toMatch(/^https:\/\/www\.juntadeandalucia\.es\//);
      expect(dataset.ambito).toEqual(["Municipio de Córdoba"]);
      for (const recurso of dataset.recursos) {
        expect(recurso.archivo).toBe(
          `data/catalogo/dera/${dataset.id}/${recurso.id}.geojson`,
        );
        expect(recurso.descripcion).not.toBe("");
        expect(recurso.transformaciones?.length).toBeGreaterThanOrEqual(3);
        expect(recurso.transformaciones?.length).toBeLessThanOrEqual(5);
        expect(recurso.transformaciones?.join(" ")).toContain(
          "T13_01_TerminoMunicipal",
        );
        expect(recurso.transformaciones?.join(" ")).toContain("EPSG:4326");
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
    expect([...cuentas.values()]).toEqual([
      4, 2, 1, 3, 1, 1, 3, 2, 4, 1, 2, 2, 1, 1, 1,
    ]);
  });

  it("suma los recursos por temática y en total", () => {
    const porTema = contarRecursosPorTema(catalogo);
    expect([...porTema.values()]).toEqual([
      33, 2, 1, 4, 2, 14, 11, 24, 42, 2, 14, 12, 14, 3, 9,
    ]);
    // Ningún conjunto tiene más de un tema: la suma por temática es el total.
    expect(catalogo.datasets.every((d) => d.temas.length === 1)).toBe(true);
    expect([...porTema.values()].reduce((a, b) => a + b, 0)).toBe(187);
    expect(contarRecursos(catalogo.datasets)).toBe(187);
    expect(contarRecursos([])).toBe(0);
  });

  it("usa la traducción española y el singular correcto", () => {
    expect(etiquetaConjuntos(1)).toBe("1 conjunto de datos");
    expect(etiquetaConjuntos(2)).toBe("2 conjuntos de datos");
    expect(etiquetaRecursos(1)).toBe("1 recurso");
    expect(etiquetaRecursos(0)).toBe("0 recursos");
  });

  it("resume los textos largos en un límite de palabra", () => {
    expect(resumirTexto("Texto corto")).toBe("Texto corto");
    const largo = "palabra ".repeat(40).trim();
    const corto = resumirTexto(largo, 30);
    expect(corto.endsWith("…")).toBe(true);
    expect(corto.length).toBeLessThanOrEqual(31);
    expect(corto.slice(0, -1).endsWith("palabra")).toBe(true);
  });

  it("busca por texto ignorando tildes y mayúsculas", () => {
    // El segundo entra por el texto de «Fuentes y jardines», que remite al primero.
    expect(
      filtrarDatasets(catalogo, { texto: "FUENTES para beber" }).map((d) => d.id),
    ).toEqual(["fuentes-de-agua-para-beber", "patrimonio-cultura"]);
    expect(filtrarDatasets(catalogo, { texto: "taxi" }).map((d) => d.id)).toEqual([
      "movilidad-aparcamiento",
      "transporte-taxi",
    ]);
    expect(filtrarDatasets(catalogo, { texto: "inexistente" })).toEqual([]);
  });

  it("antepone las coincidencias en el nombre a las de la descripción", () => {
    const ids = filtrarDatasets(catalogo, { texto: "portales" }).map((d) => d.id);
    expect(ids).toEqual([
      "cdau-callejero",
      "dera-tejido-economico-productivo",
      "dera-transportes-comunicaciones",
      "dera-servicios",
    ]);
  });

  it("combina varios filtros", () => {
    expect(
      filtrarDatasets(catalogo, {
        tema: "residuos-economia-circular",
        licencia: "CC-BY-3.0",
      }),
    ).toHaveLength(3);
    expect(
      filtrarDatasets(catalogo, { tema: "residuos-economia-circular", texto: "taxi" }),
    ).toHaveLength(0);
    expect(filtrarDatasets(catalogo, { ambito: "Distritos" })).toHaveLength(2);
  });

  it("filtra por fecha de actualización", () => {
    expect(
      filtrarDatasets(catalogo, { desde: "2025-01-01", hasta: "2025-12-31" }).map(
        (d) => d.id,
      ),
    ).toEqual([
      "movilidad-aparcamiento",
      "patrimonio-cultura",
      "equipamientos-municipales",
      "distritos-municipales",
    ]);
    expect(filtrarDatasets(catalogo, { desde: "2026-01-01" })).toHaveLength(16);
    expect(filtrarDatasets(catalogo, { hasta: "2024-02-28" }).map((d) => d.id)).toEqual(
      [
        "fuentes-de-agua-para-beber",
        "contenedores-papeleras",
        "camaras-de-trafico",
        "transporte-taxi",
      ],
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
    expect(root.querySelector("#cat-count")?.textContent).toBe(
      "29 conjuntos de datos · 187 recursos en total",
    );
    expect(root.querySelectorAll(".cat-theme")).toHaveLength(15);
    expect(root.querySelector(".cat-theme__count")?.textContent).toBe(
      "4 conjuntos de datos · 33 recursos",
    );
    expect(root.querySelectorAll(".cat-card")).toHaveLength(29);
    for (const icono of root.querySelectorAll(".cat-theme .cat-icon")) {
      expect(icono.innerHTML).not.toBe("");
    }
    expect(root.querySelector(".cat-advanced")).not.toBeNull();
    expect(
      root.querySelector('.site-nav a[aria-current="page"]')?.getAttribute("href"),
    ).toBe("./catalogo.html");
  });

  it("ofrece en cada temática el filtro y «Ver en el mapa», sin anidar enlaces", () => {
    const root = document.createElement("div");
    renderListado(root, catalogo, filtrosDesdeUrl("?tema=hidrografia"));
    const tarjetas = [...root.querySelectorAll("#cat-temas > li")];
    expect(tarjetas).toHaveLength(15);
    expect(root.querySelector("#cat-temas a a")).toBeNull();
    for (const [i, tarjeta] of tarjetas.entries()) {
      const tema = catalogo.temas[i]!;
      const [filtro, mapa] = [...tarjeta.querySelectorAll("a")];
      // Orden de tabulación: filtro y mapa; el filtro no cambia.
      expect(filtro!.className).toBe("cat-theme");
      expect(filtro!.hasAttribute("data-nav")).toBe(true);
      expect(filtro!.getAttribute("href")).toContain("./catalogo.html");
      expect(filtro!.textContent).toContain(tema.nombre);
      expect(mapa!.getAttribute("href")).toBe(urlVisorTema(tema.id));
      expect(mapa!.getAttribute("href")).toBe(`./visor.html?tematica=${tema.id}`);
      expect(mapa!.hasAttribute("data-nav")).toBe(false);
      expect(mapa!.getAttribute("aria-label")).toBe(`Ver en el mapa: ${tema.nombre}`);
    }
    expect(root.querySelectorAll('.cat-theme[aria-current="true"]')).toHaveLength(1);
  });

  it("no ofrece el mapa en una temática sin recursos", () => {
    const root = document.createElement("div");
    const conVacia = {
      ...catalogo,
      temas: [...catalogo.temas, { ...catalogo.temas[0]!, id: "tema-vacio" }],
    };
    renderListado(root, conVacia, filtros);
    expect(root.querySelectorAll(".cat-theme")).toHaveLength(16);
    expect(root.querySelectorAll(".cat-theme__map")).toHaveLength(15);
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
    expect(root.querySelectorAll(".cat-resource")).toHaveLength(9);
    const visor = root.querySelector<HTMLAnchorElement>(".cat-resource .primary-link");
    expect(visor?.getAttribute("href")).toBe(
      urlVisorRecurso(dataset.id, dataset.recursos[0]!.id),
    );
    const descarga = root.querySelector<HTMLAnchorElement>(
      ".cat-resource .secondary-link",
    );
    expect(descarga?.hasAttribute("download")).toBe(true);
    expect(descarga?.getAttribute("href")).toMatch(/^\.\/data\/catalogo\/.+\.geojson$/);
    expect(root.querySelector(".cat-compare:not([open]) .cat-table")).not.toBeNull();
    expect(root.textContent).toContain("CC-BY-3.0");
    expect(root.textContent).toContain("Fuente original");
    expect(root.querySelector(".cat-transform")).toBeNull();
    expect(root.textContent).toContain("sin modificar");
  });

  it.each([
    ["movilidad-aparcamiento", 9],
    ["patrimonio-cultura", 10],
    ["equipamientos-municipales", 6],
    ["distritos-municipales", 1],
    ["ecoparques", 2],
  ])("la ficha de %s ofrece sus %i recursos con su procedencia", (id, total) => {
    const root = document.createElement("div");
    const dataset = catalogo.datasets.find((d) => d.id === id)!;
    renderFichaDataset(root, catalogo, dataset, "./catalogo.html");
    const tarjetas = [...root.querySelectorAll(".cat-resource")];
    expect(tarjetas).toHaveLength(total);
    tarjetas.forEach((tarjeta, i) => {
      const recurso = dataset.recursos[i]!;
      expect(tarjeta.querySelector(".primary-link")?.getAttribute("href")).toBe(
        urlVisorRecurso(id, recurso.id),
      );
      expect(tarjeta.querySelector(".secondary-link")?.getAttribute("href")).toBe(
        `./data/catalogo/${id}/${recurso.id}.geojson`,
      );
    });
    for (const texto of [dataset.licencia.id, dataset.atribucion, "Fuente original"]) {
      expect(root.textContent).toContain(texto);
    }
    expect(root.querySelector(".cat-compare:not([open]) .cat-table")).not.toBeNull();
  });

  it("la ficha del conjunto retirado avisa de que no existe", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, json: async () => catalogo })),
    );
    window.history.replaceState(
      null,
      "",
      "/catalogo.html?dataset=movilidad-cartografia",
    );
    const root = document.createElement("div");
    await iniciarCatalogo(root);
    expect(root.querySelector("h1")?.textContent).toBe(
      "Conjunto de datos no encontrado",
    );
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("la ficha de un dataset DERA muestra las transformaciones de cada recurso", () => {
    const root = document.createElement("div");
    const dataset = dera.find((d) => d.id === "dera-hidrografia")!;
    renderFichaDataset(root, catalogo, dataset, "./catalogo.html");
    expect(root.querySelectorAll(".cat-resource")).toHaveLength(14);
    expect(root.querySelectorAll(".cat-transform")).toHaveLength(14);
    expect(root.querySelector(".cat-origin")).toBeNull();
    expect(root.querySelector(".cat-transform")?.textContent).toContain(
      "Reproyección de EPSG:25830",
    );
    expect(root.textContent).toContain("CC-BY-4.0");
    expect(root.textContent).toContain(
      "Fuente: Instituto de Estadística y Cartografía de Andalucía",
    );
    expect(root.textContent).toContain("derivados");
    expect(root.querySelector(".cat-compare:not([open]) .cat-table")).not.toBeNull();
  });

  it("la ficha resume las descripciones largas y permite desplegarlas completas", () => {
    const root = document.createElement("div");
    const dataset = dera.find((d) => d.id === "dera-hidrografia")!;
    const larga = "Descripción muy extensa de una capa. ".repeat(12).trim();
    const adaptado = {
      ...dataset,
      recursos: [
        { ...dataset.recursos[0], descripcion: larga },
        { ...dataset.recursos[1], descripcion: "Descripción corta." },
      ],
    };
    renderFichaDataset(root, catalogo, adaptado, "./catalogo.html");
    const desplegables = root.querySelectorAll("details.cat-desc");
    expect(desplegables).toHaveLength(1);
    const corto = desplegables[0].querySelector(".cat-desc__short")?.textContent ?? "";
    expect(corto.length).toBeLessThan(larga.length);
    expect(corto.endsWith("…")).toBe(true);
    expect(desplegables[0].querySelector(".cat-desc__full")?.textContent).toBe(larga);
    expect(desplegables[0].hasAttribute("open")).toBe(false);
    expect(root.textContent).toContain("Descripción corta.");
  });

  it("la ficha muestra la nota de origen de una capa con datos de OSM, escapada", () => {
    const root = document.createElement("div");
    const dataset = dera.find((d) => d.id === "dera-zonas-verdes")!;
    renderFichaDataset(root, catalogo, dataset, "./catalogo.html");
    const notas = root.querySelectorAll(".cat-origin");
    expect(notas).toHaveLength(1);
    expect(notas[0].textContent).toContain("Origen de los datos");
    expect(notas[0].textContent).toContain("OpenStreetMap");
    expect(notas[0].closest(".cat-resource")?.querySelector("h3")?.textContent).toBe(
      "Zonas verdes",
    );
    const adaptado = {
      ...dataset,
      recursos: [{ ...dataset.recursos[0], nota_origen: "<b>x</b> & «y»" }],
    };
    renderFichaDataset(root, catalogo, adaptado, "./catalogo.html");
    expect(root.querySelector(".cat-origin b")).toBeNull();
    expect(root.querySelector(".cat-origin")?.textContent).toContain("<b>x</b> & «y»");
  });
});

describe("contenedores y papeleras", () => {
  const dataset = catalogo.datasets.find((d) => d.id === "contenedores-papeleras")!;
  const recurso = dataset.recursos[0]!;
  const leer = (archivo: string) =>
    JSON.parse(
      readFileSync(resolve(raiz, "public", archivo), "utf8"),
    ) as GeoJSON.FeatureCollection<GeoJSON.Geometry | null>;

  /** Regla par-impar sobre todos los anillos (exteriores y huecos). */
  const dentro = ([x, y]: number[], anillos: number[][][]): boolean =>
    anillos.reduce((interior, anillo) => {
      let resultado = interior;
      for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
        const [xi, yi] = anillo[i]!;
        const [xj, yj] = anillo[j]!;
        if (
          yi! > y! !== yj! > y! &&
          x! < ((xj! - xi!) * (y! - yi!)) / (yj! - yi!) + xi!
        )
          resultado = !resultado;
      }
      return resultado;
    }, false);

  it("los recuentos de la limitación coinciden con los del GeoJSON publicado", () => {
    const termino = leer(
      "data/catalogo/dera/dera-limites-administrativos/t13-01-terminomunicipal.geojson",
    );
    const anillos = termino.features.flatMap(({ geometry }) => {
      if (geometry?.type === "Polygon") return geometry.coordinates;
      if (geometry?.type === "MultiPolygon") return geometry.coordinates.flat();
      throw new Error("El término municipal debe ser un polígono");
    });
    const entidades = leer(recurso.archivo).features;
    const sinGeometria = entidades.filter((f) => f.geometry === null).length;
    const fuera = entidades.filter(
      (f) => f.geometry?.type === "Point" && !dentro(f.geometry.coordinates, anillos),
    ).length;

    expect(entidades).toHaveLength(recurso.entidades);
    expect([fuera, sinGeometria]).toEqual([5, 11]);
    expect(recurso.descripcion).toContain(
      `${fuera} puntos quedan fuera del término municipal y ${sinGeometria} entidades no tienen geometría`,
    );
  });

  it("la ficha muestra la limitación sin desplegar y sus acciones", () => {
    const root = document.createElement("div");
    renderFichaDataset(root, catalogo, dataset, "./catalogo.html");

    expect(root.querySelector("details.cat-desc")).toBeNull();
    expect(root.textContent).toContain(recurso.descripcion);
    for (const texto of [
      "CC-BY-3.0",
      "Información obtenida del Portal del Ayuntamiento de Córdoba",
      "17/01/2024",
      "Fuente original",
    ]) {
      expect(root.textContent).toContain(texto);
    }
    expect(
      root.querySelector(".cat-resource .primary-link")?.getAttribute("href"),
    ).toBe(urlVisorRecurso(dataset.id, recurso.id));
    expect(
      root.querySelector(".cat-resource .secondary-link")?.getAttribute("href"),
    ).toBe(`./${recurso.archivo}`);
    expect(root.querySelector(".cat-compare:not([open]) .cat-table")).not.toBeNull();
  });
});

const porId = (id: string) => catalogo.datasets.find((d) => d.id === id)!;

describe("ficha: orden y recursos", () => {
  const terminos = (root: HTMLElement, titulo: string) =>
    [...root.querySelectorAll(`[aria-labelledby="${titulo}"] dt`)].map(
      (dt) => dt.textContent,
    );

  it("muestra los datos esenciales antes de los recursos y sin repetirlos", () => {
    const root = document.createElement("div");
    for (const dataset of catalogo.datasets) {
      renderFichaDataset(root, catalogo, dataset, "./catalogo.html");
      expect(terminos(root, "cat-datos-title")).toEqual([
        "Productor",
        "Fecha",
        "Licencia",
        "Ámbito territorial",
      ]);
      expect(terminos(root, "cat-meta-title")).toEqual([
        "Atribución",
        "Fuente original",
        "Formato",
        "Referencia INSPIRE",
      ]);
      expect(
        [...root.querySelectorAll(".cat-sheet h2")].map((h2) => h2.textContent),
        dataset.id,
      ).toEqual(["Datos esenciales", "Recursos disponibles", "Más información"]);
      expect(root.querySelectorAll("h1")).toHaveLength(1);
      expect(root.querySelectorAll(".cat-resource h3")).toHaveLength(
        dataset.recursos.length,
      );
    }
  });

  it("añade a cada tarjeta el enlace a su origen y pliega la tabla de seis columnas", () => {
    const root = document.createElement("div");
    const dataset = porId("dera-servicios");
    renderFichaDataset(root, catalogo, dataset, "./catalogo.html");
    root.querySelectorAll(".cat-resource").forEach((tarjeta, i) => {
      const recurso = dataset.recursos[i]!;
      const origen = tarjeta.querySelector<HTMLAnchorElement>(".cat-source");
      expect(origen?.textContent).toBe(`Origen de ${recurso.nombre}`);
      expect(origen?.getAttribute("href")).toBe(recurso.url_origen);
    });
    const plegado = root.querySelector<HTMLDetailsElement>("details.cat-compare")!;
    expect(plegado.open).toBe(false);
    expect(plegado.querySelector("summary")?.textContent).toBe(
      "Comparar los recursos en una tabla",
    );
    expect(plegado.querySelectorAll("thead th")).toHaveLength(6);
    expect(plegado.querySelectorAll("tbody tr")).toHaveLength(34);
  });

  it("explica la fecha en la ficha y la etiqueta en el listado", () => {
    const root = document.createElement("div");
    renderFichaDataset(root, catalogo, porId("dera-servicios"), "./catalogo.html");
    const datos = root.querySelector('[aria-labelledby="cat-datos-title"]')!;
    expect(datos.textContent).toContain("DERA actualizado: 18/06/2026");
    expect(datos.textContent).toContain(
      "Última actualización de DERA en conjunto. Algunos recursos usan fuentes anteriores",
    );
    renderListado(root, catalogo, filtrosDesdeUrl("?q=farmacia"));
    expect(root.querySelector(".cat-card__meta")?.textContent).toContain(
      "DERA actualizado: 18/06/2026",
    );
  });

  it("avisa de la fecha no disponible, sin explicación", () => {
    const root = document.createElement("div");
    const sinFecha = { ...porId("ecopuntos"), actualizado: null };
    renderFichaDataset(root, catalogo, sinFecha, "./catalogo.html");
    const datos = root.querySelector('[aria-labelledby="cat-datos-title"]')!;
    expect(datos.textContent).toContain("Fecha no disponible");
    expect(datos.querySelector("dd p")).toBeNull();
    renderListado(root, { ...catalogo, datasets: [sinFecha] }, filtrosDesdeUrl(""));
    expect(root.querySelector(".cat-card__meta")?.textContent).toContain(
      "Fecha no disponible",
    );
  });
});

describe("recursos que coinciden con la búsqueda", () => {
  const senalados = (id: string, texto: string) =>
    recursosCoincidentes(porId(id), texto)?.recursos.map((r) => r.nombre) ?? [];
  const conSenalados = (texto: string) =>
    filtrarDatasets(catalogo, { texto })
      .filter((d) => recursosCoincidentes(d, texto))
      .map((d) => d.id);

  it.each(["farmacia", "farmacias córdoba", "farmacias dera"])(
    "«%s» señala solo Farmacias",
    (texto) => {
      expect(conSenalados(texto)).toEqual(["dera-servicios"]);
      expect(senalados("dera-servicios", texto)).toEqual(["Farmacias"]);
    },
  );

  it("«museo», «paradas de taxi» y «parada autobús» señalan los recursos previstos", () => {
    expect(conSenalados("museo")).toEqual(["patrimonio-cultura", "dera-servicios"]);
    expect(senalados("patrimonio-cultura", "museo")).toEqual(["Museos"]);
    expect(senalados("dera-servicios", "museo")).toEqual(["Museos"]);

    expect(conSenalados("paradas de taxi")).toEqual(["movilidad-aparcamiento"]);
    expect(senalados("movilidad-aparcamiento", "paradas de taxi")).toEqual([
      "Paradas de Taxi",
    ]);

    expect(conSenalados("parada autobús")).toEqual(["dera-transportes-comunicaciones"]);
    expect(senalados("dera-transportes-comunicaciones", "parada autobús")).toEqual([
      "Paradas de autobús",
    ]);
    expect(
      filtrarDatasets(catalogo, { texto: "parada autobús" }).map((d) => d.id),
    ).toContain("movilidad-aparcamiento");
  });

  it("«agua» distingue las coincidencias por nombre de las de la descripción", () => {
    const hidrografia = recursosCoincidentes(porId("dera-hidrografia"), "agua");
    expect(hidrografia?.por).toBe("nombre");
    expect(hidrografia?.recursos.map((r) => r.nombre)).toEqual([
      "Masas de agua",
      "Captaciones de agua",
      "Conducciones de agua",
      "Depósitos de agua",
    ]);
    const medio = recursosCoincidentes(porId("dera-medio-fisico"), "agua");
    expect(medio?.por).toBe("descripcion");
    expect(medio?.recursos.map((r) => r.nombre)).toEqual([
      "Precipitaciones",
      "Temperaturas",
      "Acuíferos",
    ]);
  });

  it("no señala nada con «dera», sin texto o en conjuntos de un solo recurso", () => {
    expect(filtrarDatasets(catalogo, { texto: "dera" }).length).toBeGreaterThan(0);
    expect(conSenalados("dera")).toEqual([]);
    expect(conSenalados("   ")).toEqual([]);
    expect(
      recursosCoincidentes(porId("transporte-taxi"), "paradas de taxi"),
    ).toBeNull();
    const root = document.createElement("div");
    renderListado(root, catalogo, filtrosDesdeUrl("?tema=hidrografia"));
    expect(root.querySelector(".cat-matches")).toBeNull();
  });

  it("muestra tres, pliega el resto y enlaza conservando los filtros", () => {
    const root = document.createElement("div");
    const filtros = filtrosDesdeUrl("?q=agua&tema=hidrografia");
    renderListado(root, catalogo, filtros);
    const caja = root.querySelector(".cat-matches")!;
    expect(caja.querySelector("p")?.textContent).toBe("Recursos que coinciden:");
    expect(caja.querySelectorAll(":scope > ul a")).toHaveLength(3);
    const resto = caja.querySelector<HTMLDetailsElement>("details")!;
    expect(resto.open).toBe(false);
    expect(resto.querySelector("summary")?.textContent).toBe("Ver otro");
    expect(resto.querySelectorAll("a")).toHaveLength(1);
    const centro = document.createElement("div");
    renderListado(centro, catalogo, filtrosDesdeUrl("?q=centro"));
    expect(
      [...centro.querySelectorAll(".cat-matches summary")].map((s) => s.textContent),
    ).toContain("Ver otros 3");
    const enlace = caja.querySelector("a")!;
    expect(enlace.hasAttribute("data-nav")).toBe(true);
    expect(enlace.getAttribute("href")).toBe(
      urlCatalogo(filtros, "dera-hidrografia", "t03-02-masaagua"),
    );
  });

  it("rotula las coincidencias por descripción y escapa los nombres", () => {
    const base = porId("dera-medio-fisico");
    const dataset = {
      ...base,
      recursos: base.recursos.map((recurso, i) =>
        i === 0 ? { ...recurso, nombre: "<b>x</b>", descripcion: "zzz" } : recurso,
      ),
    };
    const root = document.createElement("div");
    const conDataset = { ...catalogo, datasets: [dataset] };
    renderListado(root, conDataset, filtrosDesdeUrl("?q=zzz"));
    expect(root.querySelector(".cat-matches p")?.textContent).toBe(
      "Mencionado en la descripción de:",
    );
    expect(root.querySelector(".cat-matches b")).toBeNull();
    expect(root.querySelector(".cat-matches a")?.textContent).toBe("<b>x</b>");
    renderFichaDataset(root, conDataset, dataset, "./catalogo.html");
    expect(root.querySelector(".cat-sheet b")).toBeNull();
  });

  it("añade el recurso a la dirección solo dentro de una ficha", () => {
    expect(urlCatalogo({ texto: "farmacia" }, "dera-servicios", "f1")).toBe(
      "./catalogo.html?dataset=dera-servicios&recurso=f1&q=farmacia",
    );
    expect(urlCatalogo({}, undefined, "f1")).toBe("./catalogo.html");
  });
});

describe("enlace al recurso", () => {
  const dataset = porId("dera-servicios");
  const farmacias = dataset.recursos.find((r) => r.nombre === "Farmacias")!;

  const abrir = async (search: string) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, json: async () => catalogo })),
    );
    window.history.replaceState(null, "", `/catalogo.html${search}`);
    const root = document.createElement("div");
    document.body.append(root);
    await iniciarCatalogo(root);
    return root;
  };

  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
    window.history.replaceState(null, "", "/");
  });

  const comprobarFoco = (root: HTMLElement) => {
    const tarjeta = root.querySelector(".cat-resource--buscado")!;
    expect(tarjeta.querySelector("h3")?.textContent).toBe("Farmacias");
    expect(tarjeta.textContent).toContain("Recurso buscado");
    expect(document.activeElement).toBe(tarjeta.querySelector("h3"));
    expect(tarjeta.scrollIntoView).toHaveBeenCalled();
    expect(root.querySelectorAll(".cat-resource--buscado")).toHaveLength(1);
  };

  it("al activar el enlace abre la ficha con el foco en la tarjeta y permite volver", async () => {
    const root = await abrir("?q=farmacia");
    root.querySelector<HTMLAnchorElement>(".cat-matches a")!.click();
    expect(window.location.search).toBe(
      `?dataset=dera-servicios&recurso=${farmacias.id}&q=farmacia`,
    );
    comprobarFoco(root);
    expect(root.querySelector(".cat-back")?.getAttribute("href")).toBe(
      "./catalogo.html?q=farmacia",
    );
    root.querySelector<HTMLAnchorElement>(".cat-back")!.click();
    expect(root.querySelector<HTMLInputElement>("#cat-q")?.value).toBe("farmacia");
  });

  it("al cargar directamente la dirección lleva el foco a la tarjeta", async () => {
    const root = await abrir(`?dataset=dera-servicios&recurso=${farmacias.id}`);
    comprobarFoco(root);
  });

  it.each(["no-existe", '"]<img src=x>', "t04-02-masaagua"])(
    "ignora el recurso desconocido %s",
    async (valor) => {
      const root = await abrir(
        `?dataset=dera-servicios&recurso=${encodeURIComponent(valor)}`,
      );
      expect(root.querySelectorAll(".cat-resource")).toHaveLength(34);
      expect(root.querySelector(".cat-resource--buscado")).toBeNull();
      expect(root.querySelector("img[src=x]")).toBeNull();
      expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    },
  );
});

describe("contadores del catálogo", () => {
  const recurso = (id: string) =>
    ({ id }) as unknown as Catalogo["datasets"][number]["recursos"][number];
  const dataset = (id: string, temas: string[], productor: string, recursos: number) =>
    ({
      id,
      temas,
      productor,
      recursos: Array.from({ length: recursos }, (_, i) => recurso(`${id}-${i}`)),
    }) as unknown as Catalogo["datasets"][number];
  const tema = (id: string) => ({ id, nombre: id }) as Catalogo["temas"][number];

  it("calcula temáticas con datasets, datasets, recursos y organismos", () => {
    const ejemplo = {
      schema_version: "1",
      descargado: "2026-01-01",
      temas: [tema("a"), tema("b"), tema("vacio")],
      datasets: [
        dataset("d1", ["a"], "Ayuntamiento de Córdoba", 2),
        dataset("d2", ["b", "no-declarado"], "AYUNTAMIENTO  DE CORDOBA ", 3),
        dataset("d3", ["a"], "Otro organismo", 0),
      ],
    } as Catalogo;
    expect(contarCatalogo(ejemplo)).toEqual({
      tematicas: 2,
      datasets: 3,
      recursos: 5,
      organismos: 2,
    });
  });

  it("no cuenta organismos vacíos", () => {
    const ejemplo = {
      temas: [],
      datasets: [dataset("d1", [], "  ", 0), dataset("d2", [], "", 0)],
    } as unknown as Catalogo;
    expect(contarCatalogo(ejemplo).organismos).toBe(0);
  });

  it("devuelve ceros con un catálogo vacío", () => {
    expect(contarCatalogo({ temas: [], datasets: [] } as unknown as Catalogo)).toEqual({
      tematicas: 0,
      datasets: 0,
      recursos: 0,
      organismos: 0,
    });
  });

  it("etiqueta en singular y plural, en orden", () => {
    const html = renderCifrasCatalogo({
      tematicas: 1,
      datasets: 2,
      recursos: 1,
      organismos: 2,
    });
    const lista = document.createElement("div");
    lista.innerHTML = html;
    const items = [...lista.querySelectorAll("li")].map((li) => li.textContent);
    expect(items).toEqual(["1 temática", "2 datasets", "1 recurso", "2 organismos"]);
    expect(lista.querySelector("ul")?.getAttribute("role")).toBe("list");
    expect(lista.querySelector("ul")?.getAttribute("aria-label")).toBe(
      "Contenido del catálogo",
    );
    expect(renderCifrasCatalogo(null)).toBe("");
  });

  it("coincide con un recuento independiente del índice versionado", () => {
    const temasUsados = new Set(catalogo.datasets.flatMap((d) => d.temas));
    const productores = new Set(catalogo.datasets.map((d) => d.productor));
    let recursos = 0;
    for (const d of catalogo.datasets) recursos += d.recursos.length;
    expect(contarCatalogo(catalogo)).toEqual({
      tematicas: catalogo.temas.filter((t) => temasUsados.has(t.id)).length,
      datasets: catalogo.datasets.length,
      recursos,
      organismos: productores.size,
    });
  });

  it("fija la lista de organismos del índice", () => {
    const productores = [...new Set(catalogo.datasets.map((d) => d.productor))].sort();
    expect(productores).toEqual([
      "Ayuntamiento de Córdoba",
      "Instituto de Estadística y Cartografía de Andalucía (Junta de Andalucía)",
      "Junta de Andalucía",
    ]);
  });

  it("el listado muestra las cifras y el filtro no las cambia", () => {
    const root = document.createElement("div");
    renderListado(root, catalogo, filtrosDesdeUrl(""));
    const leer = () =>
      [...root.querySelectorAll(".cat-hero .cat-figures li")].map(
        (li) => li.textContent,
      );
    expect(leer()).toEqual([
      "15 temáticas",
      "29 datasets",
      "187 recursos",
      "3 organismos",
    ]);
    expect(root.querySelectorAll(".cat-figures")).toHaveLength(1);
    expect(
      root.querySelector(".cat-figures")?.closest("[aria-live],[role=status]"),
    ).toBeNull();
    actualizarListado(root, catalogo, filtrosDesdeUrl("?tema=movilidad"));
    expect(leer()).toEqual([
      "15 temáticas",
      "29 datasets",
      "187 recursos",
      "3 organismos",
    ]);
  });

  it.each([
    [
      "503",
      () => vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })),
    ],
    ["rechazo", () => vi.fn(async () => Promise.reject(new Error("red")))],
  ])("sin índice (%s) no hay cifras ni console.error", async (_nombre, crear) => {
    vi.stubGlobal("fetch", crear());
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    const root = document.createElement("div");
    await iniciarCatalogo(root);
    expect(root.textContent).toContain("No se pudo cargar el catálogo");
    expect(root.querySelector("header")).not.toBeNull();
    expect(root.querySelector("footer")).not.toBeNull();
    expect(root.textContent).toContain("Ir al catálogo");
    expect(root.querySelector(".cat-figures")).toBeNull();
    expect(error).not.toHaveBeenCalled();
    expect(aviso).toHaveBeenCalled();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
});

describe("descripciones llanas", () => {
  const ficha = (dataset: Catalogo["datasets"][number]) => {
    const root = document.createElement("div");
    renderFichaDataset(root, catalogo, dataset, "./catalogo.html");
    return root;
  };
  const AVISO =
    "Las descripciones de los recursos son de la fuente y pueden hablar de toda Andalucía. Los datos publicados aquí son solo del término municipal de Córdoba.";

  it("el listado muestra la descripción sin el uso y la ficha, las dos cosas", () => {
    const root = document.createElement("div");
    renderListado(root, catalogo, filtrosDesdeUrl(""));
    const tarjetas = [...root.querySelectorAll(".cat-card")];
    catalogo.datasets.forEach((dataset, i) => {
      const { texto, uso } = textoConjunto(dataset.id)!;
      expect(tarjetas[i]!.querySelector("p")?.textContent, dataset.id).toBe(texto);
      expect(tarjetas[i]!.textContent).not.toContain("Puede servir para");
      expect(ficha(dataset).querySelector(".hero-copy")?.textContent, dataset.id).toBe(
        `${texto} Puede servir para ${uso}.`,
      );
    });
  });

  it("cada tarjeta municipal muestra su texto y el resto, el de la fuente", () => {
    let llanos = 0;
    for (const dataset of catalogo.datasets) {
      const tarjetas = [...ficha(dataset).querySelectorAll(".cat-resource")];
      dataset.recursos.forEach((recurso, i) => {
        const llano = textoRecurso(dataset.id, recurso.id);
        const parrafo = tarjetas[i]!.querySelector("h3 ~ p, h3 ~ details");
        if (llano) {
          llanos++;
          expect(parrafo?.textContent, recurso.id).toBe(llano);
        } else if (parrafo?.matches("details")) {
          expect(parrafo.querySelector(".cat-desc__full")?.textContent).toBe(
            recurso.descripcion,
          );
        } else {
          expect(parrafo?.textContent, recurso.id).toBe(recurso.descripcion);
        }
      });
    }
    expect(llanos).toBe(36);
  });

  it.each([
    ["openrta-cordoba", null],
    ["contenedores-papeleras", "contenedores-papeleras-visualizacion"],
    ["ecoparques", "ecoparques-puntos"],
  ])("conserva a la vista la advertencia de %s", (datasetId, recursoId) => {
    const dataset = porId(datasetId);
    const original = recursoId
      ? dataset.recursos.find((r) => r.id === recursoId)!.descripcion
      : dataset.descripcion;
    const notas = [...ficha(dataset).querySelectorAll("p.cat-note")].filter(
      (p) => p.textContent === original,
    );
    expect(notas).toHaveLength(1);
    expect(notas[0]!.closest("details")).toBeNull();
    expect(notas[0]!.previousElementSibling?.textContent).toContain(
      recursoId ? textoRecurso(datasetId, recursoId)! : textoConjunto(datasetId)!.texto,
    );
    const root = document.createElement("div");
    renderListado(root, catalogo, filtrosDesdeUrl(""));
    expect(root.textContent).not.toContain(original);
  });

  it("avisa del ámbito solo en las 13 fichas de DERA, antes de los recursos", () => {
    const conAviso = catalogo.datasets.filter((dataset) =>
      ficha(dataset).textContent!.includes(AVISO),
    );
    expect(conAviso.map((d) => d.id)).toEqual(dera.map((d) => d.id));
    expect(conAviso).toHaveLength(13);
    const lista = ficha(dera[0]!).querySelector(".cat-resources")!;
    expect(lista.previousElementSibling?.textContent).toBe(AVISO);
  });

  it("sin texto registrado muestra el del índice", () => {
    const base = porId("ecoparques");
    const dataset = {
      ...base,
      id: "conjunto-nuevo",
      descripcion: "Del índice.",
      recursos: [{ ...base.recursos[0]!, descripcion: "Recurso del índice." }],
    };
    const root = ficha(dataset);
    expect(root.querySelector(".hero-copy")?.textContent).toBe("Del índice.");
    expect(root.textContent).toContain("Recurso del índice.");
    expect(root.textContent).not.toContain("Puede servir para");
    renderListado(root, { ...catalogo, datasets: [dataset] }, filtrosDesdeUrl(""));
    expect(root.querySelector(".cat-card p")?.textContent).toBe("Del índice.");
  });
});

describe("búsqueda con las descripciones llanas", () => {
  const resultado = (texto: string) => {
    const datasets = filtrarDatasets(catalogo, { texto });
    return {
      conjuntos: datasets.map((d) => d.id),
      senalados: Object.fromEntries(
        datasets.flatMap((d) => {
          const hallado = recursosCoincidentes(d, texto);
          return hallado
            ? [[d.id, [hallado.por, ...hallado.recursos.map((r) => r.id)]]]
            : [];
        }),
      ),
    };
  };
  const farmacia = {
    conjuntos: ["dera-servicios"],
    senalados: { "dera-servicios": ["nombre", "t12-04-farmacia"] },
  };

  // Resultados calculados con la lógica anterior, solo con los textos del índice.
  it.each([
    ["farmacia", farmacia],
    ["farmacias córdoba", farmacia],
    ["farmacias dera", farmacia],
    [
      "museo",
      {
        conjuntos: ["patrimonio-cultura", "dera-servicios"],
        senalados: {
          "patrimonio-cultura": ["nombre", "museos"],
          "dera-servicios": ["nombre", "t12-20-museo"],
        },
      },
    ],
    [
      "paradas de taxi",
      {
        conjuntos: ["movilidad-aparcamiento", "transporte-taxi"],
        senalados: { "movilidad-aparcamiento": ["nombre", "paradas-de-taxi"] },
      },
    ],
    [
      "parada autobús",
      {
        conjuntos: ["dera-transportes-comunicaciones", "movilidad-aparcamiento"],
        senalados: {
          "dera-transportes-comunicaciones": ["nombre", "t09-09-paradaautobus"],
        },
      },
    ],
    [
      "agua",
      {
        conjuntos: [
          "fuentes-de-agua-para-beber",
          "dera-hidrografia",
          "dera-infraestructuras-energeticas-medioambientales",
          "dera-medio-fisico",
          "dera-tejido-economico-productivo",
        ],
        senalados: {
          "dera-hidrografia": [
            "nombre",
            "t03-02-masaagua",
            "t03-07-captacion",
            "t03-08-conduccion",
            "t03-09-deposito",
          ],
          "dera-infraestructuras-energeticas-medioambientales": [
            "nombre",
            "t10-27-edar",
            "t10-29-etap",
          ],
          "dera-medio-fisico": [
            "descripcion",
            "t04-07-precipitaciones",
            "t04-08-temperatura",
            "t04-12-acuifero",
          ],
          "dera-tejido-economico-productivo": [
            "descripcion",
            "t08-06-industriaagroalimentaria",
            "t08-10-cotospesca",
          ],
        },
      },
    ],
    [
      "dera",
      {
        conjuntos: [...dera.map((d) => d.id), "openrta-cordoba"],
        senalados: {},
      },
    ],
  ])("«%s» da lo mismo que antes", (texto, esperado) => {
    expect(resultado(texto)).toEqual(esperado);
  });

  it("«horario» encuentra además los textos nuevos", () => {
    const { conjuntos, senalados } = resultado("horario");
    expect(conjuntos).toHaveLength(4);
    expect(senalados).toMatchObject({
      "movilidad-aparcamiento": ["descripcion", "zona-azul"],
      "equipamientos-municipales": ["descripcion", "oficinas-de-atencion"],
      ecoparques: ["descripcion", "ecoparques-puntos"],
    });
  });

  it("una palabra que solo está en un uso no da resultado", () => {
    expect(textoConjunto("patrimonio-cultura")!.uso).toContain("preparar");
    expect(filtrarDatasets(catalogo, { texto: "preparar" })).toEqual([]);
  });
});
