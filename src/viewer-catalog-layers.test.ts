import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Catalogo } from "./catalogo-data";
import {
  agregarCapa,
  alternarCapa,
  atribucionesCatalogo,
  cambiarEstilo,
  colocarCapa,
  colorValido,
  controlesEstilo,
  crearGestorCapasCatalogo,
  colorKml,
  esPropiedadEstilo,
  estiloDesdeDatos,
  leyendaRecurso,
  pinturaCapa,
  limitesUnion,
  estiloPorDefecto,
  moverCapa,
  parsearReferencias,
  quitarCapa,
  refDeIdCapa,
  restablecerEstilo,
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
const ESTILO = { relleno: "#112233", contorno: "#445566" };
const capa = (ref: string, visible = true): CapaCatalogo => ({
  ref,
  visible,
  estilo: { ...ESTILO },
});

const PUNTO: GeoJSON.Point = { type: "Point", coordinates: [0, 0] };

describe("estado de capas", () => {
  it("añade encima, sin duplicar", () => {
    let capas: CapaCatalogo[] = [];
    capas = agregarCapa(capas, TAXI);
    capas = agregarCapa(capas, DISTRITOS);
    expect(capas.map((c) => c.ref)).toEqual([DISTRITOS, TAXI]);
    expect(agregarCapa(capas, TAXI)).toBe(capas);
  });

  it("mueve, alterna y quita", () => {
    const capas = [TAXI, DISTRITOS, ECO].map((ref) => capa(ref));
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

  it("coloca una capa en cualquier posición y limita los extremos", () => {
    const capas = [TAXI, DISTRITOS, ECO].map((ref) => capa(ref));
    expect(colocarCapa(capas, ECO, 0).map((c) => c.ref)).toEqual([
      ECO,
      TAXI,
      DISTRITOS,
    ]);
    expect(colocarCapa(capas, TAXI, 99).map((c) => c.ref)).toEqual([
      DISTRITOS,
      ECO,
      TAXI,
    ]);
    expect(colocarCapa(capas, TAXI, -5).map((c) => c.ref)[0]).toBe(TAXI);
    expect(colocarCapa(capas, TAXI, 0)).toBe(capas);
    expect(colocarCapa(capas, "x/y", 1)).toBe(capas);
  });

  it("valida colores hex, cambia y restablece el estilo", () => {
    expect(colorValido("#AbCdEf")).toBe("#abcdef");
    for (const malo of ["red", "#fff", "#12345g", "javascript:1", "#1234567", ""]) {
      expect(colorValido(malo)).toBeNull();
    }
    const capas = [capa(TAXI), capa(ECO)];
    const nuevas = cambiarEstilo(capas, TAXI, { relleno: "#FF0000" });
    expect(nuevas[0]?.estilo).toEqual({ relleno: "#ff0000", contorno: "#445566" });
    expect(nuevas[1]).toBe(capas[1]);
    expect(cambiarEstilo(capas, TAXI, { relleno: "rojo" })).toBe(capas);
    expect(restablecerEstilo(nuevas, TAXI, ESTILO)[0]?.estilo).toEqual(ESTILO);
  });

  it("deriva estilo por defecto y controles según la geometría", () => {
    const dataset = catalogo.datasets.find((d) => d.id === "movilidad-cartografia")!;
    const taxi = dataset.recursos.find((r) => r.id === "paradas-de-taxi")!;
    const distritos = dataset.recursos.find((r) => r.id === "distritos")!;
    expect(estiloPorDefecto(dataset, taxi)).toEqual({
      relleno: dataset.color,
      contorno: "#ffffff",
    });
    expect(estiloPorDefecto(dataset, distritos).contorno).toBe(dataset.color);
    expect(controlesEstilo(distritos).map((c) => c.etiqueta)).toEqual([
      "Relleno",
      "Contorno",
    ]);
    expect(controlesEstilo(taxi).map((c) => c.etiqueta)).toEqual(["Relleno", "Borde"]);
    const linea = { ...taxi, geometria: ["LineString"] };
    expect(controlesEstilo(linea).map((c) => c.etiqueta)).toEqual(["Línea"]);
  });

  it("extrae la referencia del id de capa de MapLibre", () => {
    expect(refDeIdCapa(`catalogo:${TAXI}:circle`)).toBe(TAXI);
    expect(refDeIdCapa("otra-capa")).toBeNull();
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
    const capas = [capa(TAXI), capa(ECO, false)];
    expect(atribucionesCatalogo(catalogo, capas)).toHaveLength(1);
    const dataset = catalogo.datasets.find((d) => d.id === "movilidad-cartografia")!;
    const distritos = dataset.recursos.find((r) => r.id === "distritos")!;
    expect(leyendaRecurso(dataset, distritos).map((e) => e.tipo)).toEqual(["poligono"]);
    const taxi = dataset.recursos.find((r) => r.id === "paradas-de-taxi")!;
    expect(leyendaRecurso(dataset, taxi)[0]?.etiqueta).toBe("Paradas de Taxi");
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
    setPaintProperty: vi.fn(),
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

  it("aplica estilo en MapLibre, lo restablece y coloca capas", async () => {
    const { gestor, mapa, orden } = crear();
    await gestor.cargar(TAXI);
    await gestor.cargar(DISTRITOS);
    gestor.cambiarEstilo(TAXI, { relleno: "#ff0000", contorno: "#00ff00" });
    expect(mapa.setPaintProperty).toHaveBeenCalledWith(
      `catalogo:${TAXI}:circle`,
      "circle-color",
      "#ff0000",
    );
    expect(mapa.setPaintProperty).toHaveBeenCalledWith(
      `catalogo:${TAXI}:circle`,
      "circle-stroke-color",
      "#00ff00",
    );
    gestor.cambiarEstilo(TAXI, { relleno: "malo" });
    expect(gestor.capas().find((c) => c.ref === TAXI)?.estilo.relleno).toBe("#ff0000");
    gestor.restablecerEstilo(TAXI);
    expect(gestor.capas().find((c) => c.ref === TAXI)?.estilo).toEqual(
      gestor.estiloPredeterminado(TAXI),
    );
    gestor.colocar(TAXI, 0);
    expect(gestor.capas().map((c) => c.ref)).toEqual([TAXI, DISTRITOS]);
    expect(orden[orden.length - 1]).toContain(TAXI);
    gestor.alternar(TAXI);
    expect(gestor.idsCapasMapa().every((id) => !id.includes(TAXI))).toBe(true);
    expect(gestor.idsCapasMapa().length).toBeGreaterThan(0);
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
  it("detecta el estilo KML de los datos y lo traduce a expresiones de MapLibre", () => {
    expect(colorKml("#F90")).toBe("#ff9900");
    expect(colorKml("rojo")).toBeNull();
    expect(esPropiedadEstilo("stroke-width")).toBe(true);
    expect(esPropiedadEstilo("name")).toBe(false);
    const base = { relleno: "#0b7a4b", contorno: "#0b7a4b" };
    const sin: GeoJSON.GeoJSON = {
      type: "FeatureCollection",
      features: [{ type: "Feature", geometry: PUNTO, properties: { a: 1 } }],
    };
    expect(estiloDesdeDatos(sin, base)).toEqual({ estilo: base, conEstilo: false });
    const con: GeoJSON.GeoJSON = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: PUNTO,
          properties: { fill: "#ff9900", stroke: "#111111" },
        },
        { type: "Feature", geometry: PUNTO, properties: { fill: "#ff9900" } },
        { type: "Feature", geometry: PUNTO, properties: { fill: "#00ff00" } },
      ],
    };
    const { estilo, conEstilo } = estiloDesdeDatos(con, base);
    expect(conEstilo).toBe(true);
    expect(estilo).toEqual({ relleno: "#ff9900", contorno: "#111111" });
    const datos = pinturaCapa({ estilo, estiloDatos: true });
    expect(datos.fill["fill-color"]).toEqual(["to-color", ["get", "fill"], "#ff9900"]);
    const propia = pinturaCapa({
      estilo,
      estiloDatos: true,
      personalizado: { relleno: true },
    });
    expect(propia.fill["fill-color"]).toBe("#ff9900");
    expect(propia.line["line-color"]).toEqual([
      "to-color",
      ["get", "stroke"],
      "#111111",
    ]);
    expect(pinturaCapa({ estilo }).fill["fill-color"]).toBe("#ff9900");
  });
});
