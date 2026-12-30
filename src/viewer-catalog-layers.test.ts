import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { buscarRecurso, type Catalogo } from "./catalogo-data";
import {
  agregarCapa,
  alternarCapa,
  atribucionesCatalogo,
  cambiarEstilo,
  colocarCapa,
  colorConOpacidad,
  colorValido,
  controlesEstilo,
  crearGestorCapasCatalogo,
  esPropiedadEstilo,
  leyendaRecurso,
  limitesUnion,
  estiloPorDefecto,
  moverCapa,
  opacidadesEstilo,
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

const TAXI = "movilidad-aparcamiento/paradas-de-taxi";
const DISTRITOS = "distritos-municipales/distritos";
const ECO = "ecoparques/ecoparques-visualizacion";
const ESTILO = { relleno: "#112233", contorno: "#445566" };
const capa = (ref: string, visible = true): CapaCatalogo => ({
  ref,
  visible,
  estilo: { ...ESTILO },
});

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
    const { dataset, recurso: taxi } = buscarRecurso(catalogo, TAXI)!;
    const limites = buscarRecurso(catalogo, DISTRITOS)!;
    const distritos = limites.recurso;
    expect(estiloPorDefecto(dataset, taxi)).toEqual({
      relleno: dataset.color,
      contorno: "#ffffff",
    });
    expect(estiloPorDefecto(limites.dataset, distritos).contorno).toBe(
      limites.dataset.color,
    );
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

  it("resuelve las referencias antiguas sin duplicar y deja las desconocidas", () => {
    expect(
      parsearReferencias(
        "?catalogo=movilidad-cartografia/ecoparques-puntos,ecoparques/ecoparques-puntos",
      ),
    ).toEqual(["ecoparques/ecoparques-puntos"]);
    for (const id of ["no-existe", "constructor"]) {
      const ref = `movilidad-cartografia/${id}`;
      expect(parsearReferencias(`?catalogo=${ref}`)).toEqual([ref]);
      expect(buscarRecurso(catalogo, ref)).toBeNull();
    }
  });

  it("calcula atribuciones solo de capas visibles, leyenda y límites", () => {
    const capas = [capa(TAXI), capa(ECO, false)];
    expect(atribucionesCatalogo(catalogo, capas)).toHaveLength(1);
    const limites = buscarRecurso(catalogo, DISTRITOS)!;
    const distritos = limites.recurso;
    expect(leyendaRecurso(limites.dataset, distritos).map((e) => e.tipo)).toEqual([
      "poligono",
    ]);
    const { dataset, recurso: taxi } = buscarRecurso(catalogo, TAXI)!;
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
  const imagenes = new Set<string>();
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
    getPitch: vi.fn(() => 55),
    getBearing: vi.fn(() => 20),
    addImage: vi.fn((id: string) => void imagenes.add(id)),
    updateImage: vi.fn(),
    removeImage: vi.fn((id: string) => void imagenes.delete(id)),
    hasImage: (id: string) => imagenes.has(id),
    setLayerZoomRange: vi.fn(),
    triggerRepaint: vi.fn(),
  };
  return { mapa, capas, fuentes, orden, imagenes };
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
    // El encuadre conserva la inclinación y el giro actuales (vista 3D).
    expect(mapa.fitBounds).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ pitch: 55, bearing: 20 }),
    );
  });

  it("expone los datos en caché solo de capas cargadas y mantiene el resalte arriba", async () => {
    const { gestor, mapa, capas, orden } = crear();
    expect(gestor.datos(DISTRITOS)).toBeUndefined();
    await gestor.cargar(DISTRITOS);
    expect(gestor.datos(DISTRITOS)).toEqual({
      type: "FeatureCollection",
      features: [],
    });
    capas.add("catalogo-resalte:line");
    orden.push("catalogo-resalte:line");
    await gestor.cargar(TAXI);
    expect(mapa.moveLayer).toHaveBeenLastCalledWith("catalogo-resalte:line");
    gestor.quitar(DISTRITOS);
    expect(gestor.datos(DISTRITOS)).toBeUndefined();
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
  it("restaura capas ocultas sin encuadrar cuando el enlace fija la cámara", async () => {
    const { gestor, mapa } = crear();
    await gestor.cargarVarias([ECO, TAXI], { encuadrar: false, ocultas: [TAXI] });

    expect(mapa.fitBounds).not.toHaveBeenCalled();
    expect(gestor.capas().map((c) => [c.ref, c.visible])).toEqual([
      [ECO, true],
      [TAXI, false],
    ]);
    expect(mapa.setLayoutProperty).toHaveBeenCalledWith(
      `catalogo:${TAXI}:circle`,
      "visibility",
      "none",
    );
  });

  it("no deshace lo que el usuario añade o reordena mientras cargan las del enlace", async () => {
    let soltar: () => void = () => {};
    const espera = new Promise<void>((resolver) => {
      soltar = resolver;
    });
    const gestor = crearGestorCapasCatalogo(
      mapaFalso().mapa as unknown as MapaCatalogo,
      catalogo,
      {
        onChange: () => {},
        onMensaje: () => {},
        obtenerGeoJson: async (url) => {
          if (url.includes("distritos")) await espera;
          return { type: "FeatureCollection", features: [] };
        },
      },
    );
    const carga = gestor.cargarVarias([DISTRITOS, ECO, TAXI]);
    await vi.waitFor(() => expect(gestor.capas()).toHaveLength(2));
    gestor.mover(TAXI, "arriba");

    soltar();
    await carga;

    expect(gestor.capas().map((c) => c.ref)).toEqual([DISTRITOS, TAXI, ECO]);
  });

  it("distingue las propiedades de estilo KML de los atributos", () => {
    for (const clave of ["styleUrl", "fill", "stroke-width", "marker-color"]) {
      expect(esPropiedadEstilo(clave)).toBe(true);
    }
    expect(esPropiedadEstilo("name")).toBe(false);
  });

  it("gestiona la transparencia por color y la aplica en MapLibre", async () => {
    const distritos = buscarRecurso(catalogo, DISTRITOS)!.recurso;
    const taxi = buscarRecurso(catalogo, TAXI)!.recurso;
    const base = { relleno: "#112233", contorno: "#445566" };
    expect(opacidadesEstilo(distritos, base)).toEqual({ relleno: 0.28, contorno: 1 });
    expect(opacidadesEstilo(taxi, base)).toEqual({ relleno: 1, contorno: 1 });
    expect(opacidadesEstilo(taxi, { ...base, opacidadRelleno: 0.4 }).relleno).toBe(0.4);
    expect(colorConOpacidad("#ff0000", 1)).toBe("#ff0000");
    expect(colorConOpacidad("#ff0000", 0.5)).toBe("rgb(255 0 0 / 0.5)");
    const capas = [capa(TAXI)];
    const cambiadas = cambiarEstilo(capas, TAXI, {
      opacidadRelleno: 1.7,
      opacidadContorno: -2,
    });
    expect(cambiadas[0]?.estilo.opacidadRelleno).toBe(1);
    expect(cambiadas[0]?.estilo.opacidadContorno).toBe(0);
    expect(cambiarEstilo(capas, TAXI, { opacidadRelleno: Number.NaN })).toBe(capas);
    const { gestor, mapa } = crear();
    await gestor.cargar(TAXI);
    gestor.cambiarEstilo(TAXI, { opacidadRelleno: 0.4, opacidadContorno: 0.7 });
    expect(mapa.setPaintProperty).toHaveBeenCalledWith(
      `catalogo:${TAXI}:circle`,
      "circle-opacity",
      0.4,
    );
    expect(mapa.setPaintProperty).toHaveBeenCalledWith(
      `catalogo:${TAXI}:circle`,
      "circle-stroke-opacity",
      0.7,
    );
    gestor.restablecerEstilo(TAXI);
    expect(gestor.capas()[0]?.estilo.opacidadRelleno).toBeUndefined();
  });

  const conEntidad = (geometry: GeoJSON.Geometry) =>
    vi.fn(
      async () =>
        ({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: { nombre: "Uno", vacio: "", fill: "#fff" },
              geometry,
            },
          ],
        }) as GeoJSON.GeoJSON,
    );
  const PUNTO: GeoJSON.Point = { type: "Point", coordinates: [-4.78, 37.88] };

  it("valida forma, trama, tamaños y campo de etiqueta", () => {
    const capas = [capa(TAXI)];
    const nuevas = cambiarEstilo(capas, TAXI, {
      forma: "rombo",
      trama: "puntos",
      puntoTamano: 99,
      etiquetaTamano: 2,
      etiquetaCampo: "nombre",
    });
    expect(nuevas[0]?.estilo).toMatchObject({
      forma: "rombo",
      trama: "puntos",
      puntoTamano: 16,
      etiquetaTamano: 10,
      etiquetaCampo: "nombre",
    });
    expect(
      cambiarEstilo(nuevas, TAXI, { etiquetaCampo: "" })[0]?.estilo.etiquetaCampo,
    ).toBeNull();
    expect(cambiarEstilo(capas, TAXI, { forma: "estrella" as never })).toBe(capas);
  });

  it("sustituye el círculo por un icono, sin duplicar, y lo restablece", async () => {
    const { gestor, capas, imagenes, mapa } = crear(conEntidad(PUNTO));
    await gestor.cargar(TAXI);
    gestor.cambiarEstilo(TAXI, { forma: "triangulo" });
    expect(capas.has(`catalogo:${TAXI}:icono`)).toBe(true);
    expect(capas.has(`catalogo:${TAXI}:circle`)).toBe(false);
    expect(gestor.idsCapasMapa()).toEqual([`catalogo:${TAXI}:icono`]);
    expect(refDeIdCapa(`catalogo:${TAXI}:icono`)).toBe(TAXI);
    gestor.cambiarEstilo(TAXI, { relleno: "#ff0000" });
    expect(mapa.updateImage).toHaveBeenCalled();
    expect(mapa.triggerRepaint).toHaveBeenCalled();
    gestor.cambiarEstilo(TAXI, { puntoTamano: 12 });
    // Otro tamaño: imagen con id nuevo; la anterior se conserva hasta retirar.
    expect(mapa.addImage).toHaveBeenCalledTimes(2);
    expect(mapa.removeImage).not.toHaveBeenCalled();
    expect(mapa.setLayoutProperty).toHaveBeenCalledWith(
      `catalogo:${TAXI}:icono`,
      "icon-image",
      [...imagenes].at(-1),
    );
    gestor.restablecerEstilo(TAXI);
    expect(capas.has(`catalogo:${TAXI}:circle`)).toBe(true);
    expect(imagenes.size).toBe(0);
  });

  it("crea etiquetas encima, fuera de la consulta, y las elimina al quitar", async () => {
    const { gestor, capas, fuentes, orden } = crear(conEntidad(PUNTO));
    await gestor.cargar(TAXI);
    await gestor.cargar(DISTRITOS);
    expect(gestor.campos(TAXI)).toEqual(["nombre"]);
    gestor.cambiarEstilo(TAXI, { etiquetaCampo: "nombre" });
    expect(orden.at(-1)).toContain(`${TAXI}:etiqueta`);
    expect(gestor.idsCapasMapa().some((id) => id.includes("etiqueta"))).toBe(false);
    gestor.quitar(TAXI);
    expect([...capas, ...fuentes].some((id) => id.includes(TAXI))).toBe(false);
  });

  it("mantiene ocultas las etiquetas creadas en una capa oculta", async () => {
    const { gestor, mapa } = crear(conEntidad(PUNTO));
    await gestor.cargar(TAXI);
    gestor.alternar(TAXI);
    gestor.cambiarEstilo(TAXI, { etiquetaCampo: "nombre" });
    expect(mapa.setLayoutProperty).toHaveBeenCalledWith(
      `catalogo:${TAXI}:etiqueta`,
      "visibility",
      "none",
    );
  });

  it("aplica y retira la trama de polígonos", async () => {
    const { gestor, mapa, imagenes } = crear();
    await gestor.cargar(DISTRITOS);
    gestor.cambiarEstilo(DISTRITOS, { trama: "cruzada" });
    expect(mapa.setPaintProperty).toHaveBeenCalledWith(
      `catalogo:${DISTRITOS}:fill`,
      "fill-pattern",
      `catalogo-trama:${DISTRITOS}`,
    );
    expect(mapa.setPaintProperty).toHaveBeenCalledWith(
      `catalogo:${DISTRITOS}:fill`,
      "fill-opacity",
      1,
    );
    gestor.cambiarEstilo(DISTRITOS, { trama: "solido" });
    expect(mapa.setPaintProperty).toHaveBeenLastCalledWith(
      `catalogo:${DISTRITOS}:fill`,
      "fill-pattern",
      undefined,
    );
    expect(imagenes.size).toBe(0);
  });

  it("en capas de puntos masivas limita formas y etiquetas por zoom", async () => {
    const PORTALES = "cdau/cdau-callejero/portalpk";
    const ref = catalogo.datasets
      .flatMap((d) => d.recursos.map((r) => `${d.id}/${r.id}`))
      .find((r) => PORTALES.endsWith(r))!;
    const { gestor, mapa, capas } = crear(conEntidad(PUNTO));
    await gestor.cargar(ref);
    gestor.cambiarEstilo(ref, { forma: "cuadrado", etiquetaCampo: "nombre" });
    expect(capas.has(`catalogo:${ref}:circle`)).toBe(true);
    for (const [sufijo, min, max] of [
      ["circle", 0, 13],
      ["icono", 13, 24],
      ["etiqueta", 14, 24],
    ] as const) {
      expect(mapa.setLayerZoomRange).toHaveBeenCalledWith(
        `catalogo:${ref}:${sufijo}`,
        min,
        max,
      );
    }
    gestor.restablecerEstilo(ref);
    expect(mapa.setLayerZoomRange).toHaveBeenLastCalledWith(
      `catalogo:${ref}:circle`,
      0,
      24,
    );
  });
});

describe("recursos municipales con geometrías mixtas", () => {
  const dataset = catalogo.datasets.find((d) => d.id === "movilidad-aparcamiento")!;

  it.each(["bus", "zona-azul"])(
    "%s dibuja líneas y puntos y muestra ambos símbolos en la leyenda",
    async (id) => {
      const recurso = dataset.recursos.find((r) => r.id === id)!;
      expect(leyendaRecurso(dataset, recurso).map((e) => e.tipo)).toEqual([
        "linea",
        "punto",
      ]);
      const falso = mapaFalso();
      const gestor = crearGestorCapasCatalogo(
        falso.mapa as unknown as MapaCatalogo,
        catalogo,
        {
          onChange: () => {},
          onMensaje: () => {},
          obtenerGeoJson: async () =>
            JSON.parse(
              readFileSync(resolve(process.cwd(), "public", recurso.archivo), "utf8"),
            ) as GeoJSON.GeoJSON,
        },
      );
      const ref = `${dataset.id}/${id}`;
      expect(await gestor.cargar(ref)).toBe(true);
      expect(falso.capas).toContain(`catalogo:${ref}:line`);
      expect(falso.capas).toContain(`catalogo:${ref}:circle`);
    },
  );
});

describe("enlaces antiguos a movilidad-cartografia", () => {
  const antiguos = [
    "zonas-carga-descarga-geojson",
    "distritos",
    "paradas-de-taxi",
    "bicicletas",
    "bus",
    "motos",
    "parking",
    "puntos-de-recarga",
    "zonas-pmr",
    "zona-azul",
    "banos-arabes",
    "casas-y-palacios",
    "esculturas",
    "iglesias-fernandinas",
    "monumentos",
    "museos",
    "oficinas-de-atencion",
    "dependencias-municipales",
    "puertas-y-murallas",
    "teatros",
    "cpa-mayores",
    "ecoparques-puntos",
    "patios-2023",
    "fuentes-y-jardines",
    "colegios",
    "centros-servicios-sociales",
    "ayuntamiento",
  ];

  it.each(antiguos)("carga la capa de %s", async (id) => {
    const [ref] = parsearReferencias(`?catalogo=movilidad-cartografia/${id}`);
    const { recurso } = buscarRecurso(catalogo, ref!)!;
    expect(recurso.id).toBe(id);
    const falso = mapaFalso();
    const gestor = crearGestorCapasCatalogo(
      falso.mapa as unknown as MapaCatalogo,
      catalogo,
      {
        onChange: () => {},
        onMensaje: () => {},
        obtenerGeoJson: async () =>
          JSON.parse(
            readFileSync(resolve(process.cwd(), "public", recurso.archivo), "utf8"),
          ) as GeoJSON.GeoJSON,
      },
    );
    expect(await gestor.cargar(ref!)).toBe(true);
    expect(gestor.capas().map((c) => c.ref)).toEqual([ref]);
  });
});

describe("enlace antiguo de las zonas verdes DERA", () => {
  it("carga la capa desde su conjunto actual, sin avisos", async () => {
    const [ref] = parsearReferencias("?catalogo=dera-sistema-urbano/t07-06-zonaverde");
    expect(ref).toBe("dera-zonas-verdes/t07-06-zonaverde");
    const { recurso } = buscarRecurso(catalogo, ref!)!;
    expect(recurso.nombre).toBe("Zonas verdes");
    const falso = mapaFalso();
    const mensajes: string[] = [];
    const gestor = crearGestorCapasCatalogo(
      falso.mapa as unknown as MapaCatalogo,
      catalogo,
      {
        onChange: () => {},
        onMensaje: (m) => mensajes.push(m),
        obtenerGeoJson: async () =>
          JSON.parse(
            readFileSync(resolve(process.cwd(), "public", recurso.archivo), "utf8"),
          ) as GeoJSON.GeoJSON,
      },
    );
    expect(await gestor.cargar(ref!)).toBe(true);
    expect(gestor.capas().map((c) => c.ref)).toEqual([ref]);
    expect(mensajes.join(" ")).not.toContain("no existe");
  });
});
