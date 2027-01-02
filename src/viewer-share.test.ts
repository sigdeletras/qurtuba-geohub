import { describe, expect, it } from "vitest";
import { parsearReferencias } from "./viewer-catalog-layers";
import { leerVista, serializarVista, type EstadoCompartido } from "./viewer-share";
import { EXPLORADOR, GEMELO, VISTA_AEREA } from "./viewer-test-support";

const CAMARA = { lon: -4.7794, lat: 37.8882, zoom: 16.25, bearing: -18, pitch: 55 };
const en3d = { vista: "3d" } as const;
const en2d = { vista: "2d" } as const;

const buscar = (ruta: string): string => ruta.slice(ruta.indexOf("?"));

describe("enlace de la vista", () => {
  it("el Explorador reproduce cámara, mapa base y capas con sus ocultas", () => {
    const ruta = serializarVista(EXPLORADOR, {
      camara: { ...CAMARA, bearing: 12, pitch: 30 },
      vista: "2d",
      vistaPorDefecto: "2d",
      base: "osm",
      capas: [
        { ref: "b/dos", visible: true },
        { ref: "a/uno", visible: false },
      ],
    });
    expect(ruta).toBe(
      "./visor.html?cam=-4.779400,37.888200,16.25,12.0,0.0&base=osm&catalogo=b/dos,a/uno&ocultas=a/uno",
    );
    expect(leerVista(buscar(ruta), EXPLORADOR, en2d)).toEqual({
      camara: { ...CAMARA, bearing: 12, pitch: 0 },
      base: "osm",
      ocultas: ["a/uno"],
      avisos: [],
    });
  });

  it("el Gemelo reproduce temática, ámbito, vista y menú", () => {
    const estado: EstadoCompartido = {
      camara: CAMARA,
      vista: "3d",
      vistaPorDefecto: "3d",
      base: "pnoa",
      tema: "construction",
      ambito: "santa-cruz",
      menu: "mediciones",
    };
    const ruta = serializarVista(GEMELO, estado);
    const params = new URLSearchParams(buscar(ruta));
    expect([...params.keys()]).toEqual(["cam", "tema", "ambito", "cap"]);
    const leida = leerVista(buscar(ruta), GEMELO, en3d);
    expect(leida).toMatchObject({
      camara: CAMARA,
      tema: "construction",
      ambito: "santa-cruz",
    });
    expect(
      serializarVista(GEMELO, { ...estado, vista: "2d", tema: "use", ambito: null }),
    ).toContain("view=2d&cam=-4.779400,37.888200,16.25,-18.0,0.0");
  });

  it("la Vista aérea 3D solo lleva la cámara", () => {
    expect(
      serializarVista(VISTA_AEREA, {
        camara: CAMARA,
        vista: "3d",
        vistaPorDefecto: "3d",
        base: "osm",
        capas: [{ ref: "a/b", visible: false }],
        tema: "dwellings",
      }),
    ).toBe("./vista-aerea-3d.html?cam=-4.779400,37.888200,16.25,-18.0,55.0");
  });

  it("no escribe «-0»", () => {
    expect(
      serializarVista(EXPLORADOR, {
        camara: { ...CAMARA, bearing: -0.01 },
        vista: "2d",
        vistaPorDefecto: "2d",
      }),
    ).toContain(",16.25,0.0,0.0");
  });

  it("un enlace sin parámetros nuevos no cambia nada ni avisa", () => {
    expect(leerVista("?catalogo=a%2Fb&cap=mediciones", EXPLORADOR, en2d)).toEqual({
      ocultas: [],
      avisos: [],
    });
  });

  it.each([
    "abc",
    "",
    "-4.7,37.8,15,0",
    "-4.7,37.8,15,0,0,1",
    "-4.7,,15,0,0",
    "-4.7,37.8,Infinity,0,0",
    "-200,37.8,15,0,0",
    "-4.7,97,15,0,0",
  ])("ignora y anuncia la cámara no válida «%s»", (cam) => {
    const leida = leerVista(`?cam=${cam}`, EXPLORADOR, en2d);
    expect(leida.camara).toBeUndefined();
    expect(leida.avisos).toHaveLength(1);
  });

  it("ajusta zoom e inclinación a los límites de la vista", () => {
    const leida = leerVista("?cam=-4.78,37.88,30,0,80", GEMELO, {
      vista: "3d",
      zoomMin: 12,
      zoomMax: 19,
    });
    expect(leida.camara).toMatchObject({ zoom: 19, pitch: 60 });
  });

  it("ajusta a la cobertura una posición exterior y lo anuncia", () => {
    const leida = leerVista("?cam=-3.7,40.4,15,0,45", VISTA_AEREA, en3d);
    expect(leida.camara).toMatchObject({ lon: -4.7149, lat: 37.943 });
    expect(leida.avisos.join(" ")).toContain("fuera de la zona cubierta");
  });

  it("valida cada parámetro por separado", () => {
    const leida = leerVista(
      "?cam=abc&base=x&catalogo=a%2Fb,mal&ocultas=c%2Fd&tema=x&ambito=%3Cb%3E",
      GEMELO,
      en3d,
    );
    expect(leida.base).toBeUndefined();
    expect(leida.tema).toBeUndefined();
    expect(leida.ambito).toBeUndefined();
    expect(leida.ocultas).toEqual([]);
    expect(leida.avisos).toHaveLength(6);
  });

  it("resuelve las referencias antiguas al leer, sin avisos", () => {
    const antigua = "movilidad-cartografia";
    const leida = leerVista(
      `?catalogo=${antigua}/distritos,${antigua}/bus,ecoparques/ecoparques-visualizacion&ocultas=${antigua}/bus`,
      EXPLORADOR,
      en2d,
    );
    expect(leida.ocultas).toEqual(["movilidad-aparcamiento/bus"]);
    expect(leida.avisos).toEqual([]);
  });

  it.each([
    ["Explorador", EXPLORADOR, en2d],
    ["Gemelo", GEMELO, en3d],
  ])(
    "%s: un enlace permanente antiguo de zonas verdes se comparte con la referencia nueva",
    (_, app, contexto) => {
      const antigua = "dera-sistema-urbano/t07-06-zonaverde";
      const nueva = "dera-zonas-verdes/t07-06-zonaverde";
      const poblaciones = "dera-sistema-urbano/t07-01-poblaciones";
      const search = `?cam=-4.779400,37.888200,16.25,0.0,0.0&catalogo=${antigua},${poblaciones}&ocultas=${antigua}`;
      const leida = leerVista(search, app, contexto);
      expect(leida.ocultas).toEqual([nueva]);
      expect(leida.avisos).toEqual([]);

      const capas = parsearReferencias(search).map((ref) => ({
        ref,
        visible: !leida.ocultas.includes(ref),
      }));
      const ruta = serializarVista(app, {
        camara: leida.camara!,
        ...contexto,
        vistaPorDefecto: contexto.vista,
        capas,
      });
      const params = new URLSearchParams(buscar(ruta));
      expect(params.get("catalogo")).toBe(`${nueva},${poblaciones}`);
      expect(params.get("ocultas")).toBe(nueva);
    },
  );

  it("une la referencia antigua y la nueva del mismo recurso sin avisar", () => {
    const refs = "movilidad-cartografia/bus,movilidad-aparcamiento/bus";
    const leida = leerVista(`?catalogo=${refs}&ocultas=${refs}`, GEMELO, en3d);
    expect(leida.ocultas).toEqual(["movilidad-aparcamiento/bus"]);
    expect(leida.avisos).toEqual([]);
  });
});

describe("filtros LOD1 en el enlace", () => {
  const filtros = {
    uso: "industrial,retail",
    inmuebles: "8-20,21-319",
    construccion: "1990-2009",
  };
  const estado: EstadoCompartido = {
    camara: CAMARA,
    vista: "3d",
    vistaPorDefecto: "3d",
    ambito: "santa-cruz",
    filtros,
  };

  it("viajan tras el ámbito y se leen sin validar", () => {
    const ruta = serializarVista(GEMELO, estado);

    expect(ruta).toContain(
      "&ambito=santa-cruz&uso=industrial,retail&inmuebles=8-20,21-319&construccion=1990-2009",
    );
    expect(leerVista(buscar(ruta), GEMELO, en3d).filtros).toEqual(filtros);
    expect(leerVista("?uso=", GEMELO, en3d).filtros).toEqual({ uso: "" });
  });

  it("solo los usa la aplicación con LOD1", () => {
    expect(serializarVista(EXPLORADOR, estado)).not.toContain("uso=");
    expect(leerVista("?uso=retail", EXPLORADOR, en2d).filtros).toBeUndefined();
  });

  it("se ignoran con aviso si el ámbito no es válido", () => {
    const vista = leerVista("?ambito=NO_VALIDO&uso=retail", GEMELO, en3d);

    expect(vista.filtros).toBeUndefined();
    expect(vista.avisos).toContain("Los filtros del enlace se han ignorado.");
  });
});
