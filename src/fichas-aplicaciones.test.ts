import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderFicha, renderHistorial, renderProximosPasos } from "./ficha";
import {
  getFichaAplicacion,
  versionDeFicha,
  type EntradaHistorial,
} from "./fichas-aplicaciones";
import { APLICACIONES } from "./viewer-apps";

const FICHAS = APLICACIONES.map(
  (app) => [app.id, app, getFichaAplicacion(app.id)] as const,
);

function palabras(texto: string): number {
  return texto.split(/\s+/).filter((parte) => /[\p{L}\p{N}]/u.test(parte)).length;
}

/**
 * Lo que se lee sin desplegar nada. Quedan fuera los encabezados (repiten los
 * nombres de las tareas), las listas de «Vistas y herramientas» (no su nota), el
 * historial, los próximos pasos y los enlaces de acción.
 */
function textoVisible(id: string): string[] {
  const root = document.createElement("div");
  renderFicha(root, id);
  const hoja = root.querySelector("article")!;
  for (const fuera of hoja.querySelectorAll(
    [
      "details",
      "h1",
      "h2",
      "h3",
      ".eyebrow",
      ".sheet-actions",
      ".sheet-version",
      '[aria-labelledby="sheet-vistas-title"] ul',
      '[aria-labelledby="sheet-historial"]',
      '[aria-labelledby="sheet-proximos"]',
    ].join(","),
  )) {
    fuera.remove();
  }
  return [...hoja.querySelectorAll("p, li")].map((nodo) => nodo.textContent!.trim());
}

const TERMINOS_EXCLUIDOS = [
  /\bLOD ?1\b/i,
  /\bdatum\b/i,
  /\bEPSG\b/i,
  /\bUTM\b/i,
  /\bWMTS\b/i,
  /\bGeoJSON\b/i,
  /\btileset/i,
  /\bteselas?\b/i,
  /extrusi/i,
  /extruid/i,
  /cuantil/i,
  /co-?registro/i,
  /BuildingPart/i,
  /\bbeginning\b/i,
  /height_quality/i,
  /planim[eé]tric/i,
];

describe("tareas de las fichas", () => {
  it("usa los nombres de la especificación", () => {
    const titulos = Object.fromEntries(
      FICHAS.map(([id, , ficha]) => [id, ficha.tareas.map((tarea) => tarea.titulo)]),
    );

    expect(titulos).toEqual({
      explorador: [
        "Encontrar un lugar",
        "Ver datos abiertos en el mapa",
        "Abrir un tema completo",
        "Consultar la tabla y cambiar el estilo de un recurso",
        "Medir en planta",
        "Cambiar el mapa base",
        "Compartir la vista",
      ],
      "gemelo-urbano": [
        "Resumir un ámbito",
        "Filtrar edificios desde los gráficos",
        "Filtrar edificios por una zona",
        "Colorear los edificios por temática",
        "Consultar un edificio",
        "Alternar entre 2D y 3D",
        "Añadir datos del catálogo",
        "Medir en planta",
        "Encontrar un lugar",
        "Cambiar el mapa base",
        "Compartir la vista",
      ],
      "vista-aerea-3d": [
        "Recorrer la ciudad en 3D",
        "Encontrar un lugar en la zona cubierta",
        "Consultar una coordenada",
        "Compartir la vista",
      ],
    });
  });

  it("explica cada módulo de la aplicación y no cita los que no tiene", () => {
    for (const [id, app, ficha] of FICHAS) {
      const citados = new Set(ficha.tareas.flatMap((tarea) => tarea.modulos));

      expect([...citados].sort(), id).toEqual([...app.modulos].sort());
      for (const tarea of ficha.tareas) {
        expect(tarea.pasos.length, tarea.titulo).toBeGreaterThanOrEqual(1);
        expect(tarea.pasos.length, tarea.titulo).toBeLessThanOrEqual(3);
      }
    }
  });

  it("explica en el Gemelo urbano cómo filtrar y cómo quitar los filtros", () => {
    const pasos = getFichaAplicacion("gemelo-urbano")
      .tareas.filter((tarea) => tarea.titulo.startsWith("Filtrar"))
      .map((tarea) => tarea.pasos.join(" "));

    expect(pasos).toHaveLength(2);
    expect(pasos[0]).toContain("«Uso prioritario»");
    expect(pasos[0]).toContain("«Desde» y «Hasta»");
    expect(pasos[0]).toContain("«Quitar filtros»");
    expect(pasos[1]).toContain("«Filtrar por zona»");
    expect(pasos[1]).toContain("«Terminar»");
    expect(pasos[1]).toContain("«Quitar filtros»");
  });

  it("dice que el enlace del Gemelo urbano lleva la temática", () => {
    const texto = getFichaAplicacion("gemelo-urbano")
      .tareas.find((tarea) => tarea.titulo === "Compartir la vista")!
      .pasos.join(" ");

    expect(texto).toMatch(/incluye[^.]*temática/);
    // Lo que no viaja es el estilo de los recursos, no los colores del mapa.
    expect(texto).not.toMatch(/colores/i);
    expect(texto).toContain("estilos de recursos");
  });
});

describe("claridad del texto visible", () => {
  it.each(FICHAS.map(([id]) => id))("%s: frases cortas y sin jerga", (id) => {
    const elementos = textoVisible(id);
    const total = elementos.reduce((suma, texto) => suma + palabras(texto), 0);

    expect(total).toBeGreaterThanOrEqual(200);
    expect(total).toBeLessThanOrEqual(450);
    for (const texto of elementos) {
      expect(palabras(texto), texto).toBeLessThanOrEqual(25);
      for (const termino of TERMINOS_EXCLUIDOS) {
        expect(texto).not.toMatch(termino);
      }
    }
  });
});

describe("versión", () => {
  it("es la fecha del último cambio y se actualiza al añadir una entrada", () => {
    for (const [id, , ficha] of FICHAS) {
      expect(versionDeFicha(ficha), id).toBe(
        ficha.historial[0]!.fecha.replaceAll("-", "."),
      );
    }
    const historial: EntradaHistorial[] = [{ fecha: "2026-12-06", cambios: [] }];
    expect(versionDeFicha({ historial })).toBe("2026.12.06");
    historial.push({ fecha: "2027-03-01", cambios: [] });
    expect(versionDeFicha({ historial })).toBe("2027.03.01");
  });
});

describe("historial de cambios", () => {
  // El día más adelantado del planeta (UTC+14): no depende de dónde se pruebe.
  const hoy = new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10);

  it("tiene fechas válidas, no futuras y de la más reciente a la más antigua", () => {
    for (const [id, , ficha] of FICHAS) {
      const fechas = ficha.historial.map((entrada) => entrada.fecha);

      expect(fechas, id).toEqual([...new Set(fechas)].sort().reverse());
      for (const { fecha, cambios } of ficha.historial) {
        expect(new Date(fecha).toISOString().slice(0, 10)).toBe(fecha);
        expect(fecha >= "2026-12-06", fecha).toBe(true);
        expect(fecha <= hoy, fecha).toBe(true);
        expect(cambios.length).toBeGreaterThan(0);
        for (const cambio of cambios) {
          expect(["novedad", "mejora", "correccion"]).toContain(cambio.tipo);
          expect(cambio.texto.trim()).not.toBe("");
          expect(cambio.pr.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("pliega las fechas que pasan de tres", () => {
    const entrada = (dia: number): EntradaHistorial => ({
      fecha: `2026-12-${10 + dia}`,
      cambios: [{ tipo: "mejora", texto: `Cambio ${dia}.`, pr: [dia] }],
    });
    const pintar = (total: number) => {
      const root = document.createElement("div");
      root.innerHTML = renderHistorial(
        Array.from({ length: total }, (_, i) => entrada(total - i)),
      );
      return root;
    };

    expect(pintar(3).querySelector("details")).toBeNull();
    const plegado = pintar(5).querySelector("details")!;
    expect(plegado.open).toBe(false);
    expect(plegado.querySelector("summary")?.textContent).toBe(
      "Ver cambios anteriores",
    );
    expect(plegado.querySelectorAll(".sheet-entrada")).toHaveLength(2);
  });
});

describe("próximos pasos", () => {
  type Feature = { id: string; status: string };
  const backlog = JSON.parse(readFileSync("feature_list.json", "utf8")) as Feature[];

  it("solo planifica features pendientes con especificación", () => {
    for (const [id, , ficha] of FICHAS) {
      for (const { feature } of ficha.planificado) {
        const registrada = backlog.find((item) => item.id === feature);

        expect(
          registrada,
          `${id}: ${feature} no está en feature_list.json`,
        ).toBeDefined();
        expect(
          ["not_started", "in_progress"],
          `${id}: ${feature} está en «${registrada?.status}»; muévela al historial`,
        ).toContain(registrada?.status);
        expect(existsSync(`docs/specs/${feature}.md`), feature).toBe(true);
      }
    }
  });

  it("enlaza cada idea en estudio a un registro que la recoge", () => {
    const ideas = readFileSync("ideas.md", "utf8");

    for (const [, , ficha] of FICHAS) {
      for (const { issue, idea } of ficha.enEstudio) {
        if (!issue) expect(ideas).toContain(`| ${idea} |`);
      }
    }
  });

  it("muestra un texto cuando una lista está vacía", () => {
    const root = document.createElement("div");
    root.innerHTML = renderProximosPasos({ planificado: [], enEstudio: [] });

    expect(root.textContent).toContain("Nada planificado por ahora.");
    expect(root.textContent).toContain("Ninguna idea registrada por ahora.");
  });
});
