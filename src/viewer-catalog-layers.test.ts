import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Catalogo } from "./catalogo-data";
import {
  agregarCapa,
  alternarCapa,
  atribucionesCatalogo,
  crearGestorCapasCatalogo,
  leyendaRecurso,
  limitesUnion,
  moverCapa,
  parsearReferencias,
  quitarCapa,
  serializarReferencias,
  type CapaCatalogo,
  type MapaCatalogo,
} from "./viewer-catalog-layers";

const catalogo = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;

const TAXI = "movilidad-cartografia/paradas-de-taxi";
const DISTRITOS = "movilidad-cartografia/distritos";
const ECO = "ecoparques/ecoparques-visualizacion";

describe("estado de capas", () => {
  it("añade encima, sin duplicar", () => {
    let capas: CapaCatalogo[] = [];
    capas = agregarCapa(capas, TAXI);
    capas = agregarCapa(capas, DISTRITOS);
    expect(capas.map((c) => c.ref)).toEqual([DISTRITOS, TAXI]);
    expect(agregarCapa(capas, TAXI)).toBe(capas);
  });

  it("mueve, alterna y quita", () => {
    const capas = [TAXI, DISTRITOS, ECO].map((ref) => ({ ref, visible: true }));
    expect(moverCapa(capas, DISTRITOS, "arriba").map((c) => c.ref)).toEqual([
      DISTRITOS,
      TAXI,
      ECO,
    ]);
    expect(moverCapa(capas, ECO, "abajo")).toBe(capas);
    expect(moverCapa(capas, TAXI, "arriba")).toBe(capas);
    expect(alternarCapa(capas, ECO).find((c) => c.ref === ECO)?.visible).toBe(false);
    expect(quitarCapa(capas, TAXI).map((c) => c.ref)).toEqual([DISTRITOS, ECO]);
  });

  it("parsea y serializa ?catalogo= con una o varias referencias", () => {
    expect(
      parsearReferencias(`?catalogo=${encodeURIComponent(`${TAXI},${ECO}`)}`),
    ).toEqual([TAXI, ECO]);
    expect(parsearReferencias("?catalogo=a/b,a/b,mal,x/y/z")).toEqual(["a/b"]);
    expect(parsearReferencias("")).toEqual([]);
    expect(serializarReferencias(agregarCapa(agregarCapa([], TAXI), ECO))).toBe(
      `${ECO},${TAXI}`,
    );
  });

  it("calcula atribuciones solo de capas visibles, leyenda y límites", () => {
    const capas = [
      { ref: TAXI, visible: true },
      { ref: ECO, visible: false },
    ];
    expect(atribucionesCatalogo(catalogo, capas)).toHaveLength(1);
    const dataset = catalogo.datasets.find((d) => d.id === "movilidad-cartografia")!;
    const distritos = dataset.recursos.find((r) => r.id === "distritos")!;
    expect(leyendaRecurso(dataset, distritos).map((e) => e.tipo)).toEqual(["poligono"]);
    const taxi = dataset.recursos.find((r) => r.id === "paradas-de-taxi")!;
    expect(leyendaRecurso(dataset, taxi)[0]?.etiqueta).toContain("Puntos");
    expect(limitesUnion([taxi, distritos])?.[0]).toEqual([
      distritos.bbox[0],
      distritos.bbox[1],
    ]);
    expect(limitesUnion([])).toBeNull();
  });
});

function mapaFalso(estiloListo = true) {
  const capas = new Set<string>();
  const fuentes = new Set<string>();
  const orden: string[] = [];
  const mapa = {
    once: vi.fn((_: string, fn: () => void) => {
      estiloListo = true;
      fn();
    }),
    addSource: vi.fn((id: string) => {
      if (!estiloListo) throw new Error("Style is not done loading.");
      fuentes.add(id);
    }),
    addLayer: vi.fn((capa: { id: string }) => {
      capas.add(capa.id);
      orden.push(capa.id);
    }),
    getSource: (id: string) => (fuentes.has(id) ? { setData: vi.fn() } : undefined),
    getLayer: (id: string) => (capas.has(id) ? { id } : undefined),
    removeLayer: vi.fn((id: string) => {
      capas.delete(id);
      orden.splice(orden.indexOf(id), 1);
    }),
    removeSource: vi.fn((id: string) => void fuentes.delete(id)),
    moveLayer: vi.fn((id: string) => {
      orden.splice(orden.indexOf(id), 1);
      orden.push(id);
    }),
    setLayoutProperty: vi.fn(),
    fitBounds: vi.fn(),
  };
  return { mapa, capas, fuentes, orden };
}

describe("gestor de capas del catálogo", () => {
  const crear = (
    obtener = vi.fn(
      async () => ({ type: "FeatureCollection", features: [] }) as GeoJSON.GeoJSON,
    ),
  ) => {
    const falso = mapaFalso();
    const cambios: CapaCatalogo[][] = [];
    const mensajes: string[] = [];
    const gestor = crearGestorCapasCatalogo(
      falso.mapa as unknown as MapaCatalogo,
      catalogo,
      {
        onChange: (capas) => cambios.push(capas),
        onMensaje: (m) => mensajes.push(m),
        obtenerGeoJson: obtener,
      },
    );
    return { ...falso, gestor, cambios, mensajes, obtener };
  };

  it("carga varias capas, ordena en el mapa y encuadra", async () => {
    const { gestor, orden, mapa } = crear();
    expect(await gestor.cargar(TAXI)).toBe(true);
    expect(await gestor.cargar(DISTRITOS)).toBe(true);
    expect(gestor.capas().map((c) => c.ref)).toEqual([DISTRITOS, TAXI]);
    // la primera de la lista se dibuja encima (al final del orden de MapLibre)
    expect(orden[orden.length - 1]).toContain(DISTRITOS);
    expect(mapa.fitBounds).toHaveBeenCalledTimes(2);
  });

  it("no duplica ni vuelve a descargar una capa cargada", async () => {
    const { gestor, obtener } = crear();
    await gestor.cargar(TAXI);
    expect(await gestor.cargar(TAXI)).toBe(false);
    await gestor.quitar(TAXI);
    await gestor.cargar(TAXI);
    expect(obtener).toHaveBeenCalledTimes(1);
  });

  it("reordena, oculta y quita liberando fuentes y capas", async () => {
    const { gestor, orden, mapa, fuentes, capas } = crear();
    await gestor.cargar(TAXI);
    await gestor.cargar(DISTRITOS);
    gestor.mover(TAXI, "arriba");
    expect(gestor.capas().map((c) => c.ref)).toEqual([TAXI, DISTRITOS]);
    expect(orden[orden.length - 1]).toContain(TAXI);
    gestor.alternar(TAXI);
    expect(mapa.setLayoutProperty).toHaveBeenCalledWith(
      expect.stringContaining(TAXI),
      "visibility",
      "none",
    );
    gestor.quitar(TAXI);
    gestor.quitar(DISTRITOS);
    expect(fuentes.size).toBe(0);
    expect(capas.size).toBe(0);
  });

  it("informa del error sin dejar la capa a medias", async () => {
    const { gestor, mensajes, fuentes } = crear(
      vi.fn(async () => Promise.reject(new Error("HTTP 500"))),
    );
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await gestor.cargar(TAXI)).toBe(false);
    expect(gestor.capas()).toEqual([]);
    expect(fuentes.size).toBe(0);
    expect(mensajes.at(-1)).toContain("No se pudo cargar");
  });

  it("espera al estilo si aún no está cargado", async () => {
    const falso = mapaFalso(false);
    const gestor = crearGestorCapasCatalogo(
      falso.mapa as unknown as MapaCatalogo,
      catalogo,
      {
        onChange: () => undefined,
        onMensaje: () => undefined,
        obtenerGeoJson: async () => ({ type: "FeatureCollection", features: [] }),
      },
    );
    expect(await gestor.cargar(TAXI)).toBe(true);
    expect(falso.mapa.once).toHaveBeenCalledWith("style.load", expect.any(Function));
    expect(falso.fuentes.size).toBe(1);
  });

  it("rechaza referencias inexistentes y restaura el orden de la URL", async () => {
    const { gestor, mensajes } = crear();
    expect(await gestor.cargar("x/y")).toBe(false);
    expect(mensajes.at(-1)).toContain("no existe");
    await gestor.cargarVarias([ECO, "x/y", TAXI]);
    expect(gestor.capas().map((c) => c.ref)).toEqual([ECO, TAXI]);
  });
});
