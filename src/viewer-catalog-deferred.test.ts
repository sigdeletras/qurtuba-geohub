/** Carga diferida, descarga única, fallos y carreras del gestor de capas. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Catalogo } from "./catalogo-data";
import { crearGestorCapasCatalogo, type MapaCatalogo } from "./viewer-catalog-layers";
import { mapaFalso } from "./viewer-catalog-test-support";

const catalogo = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;

const PATIOS = "patrimonio-cultura/patios-2023";
const DISTRITOS = "distritos-municipales/distritos";
const ECO = "ecoparques/ecoparques-visualizacion";
const VACIO: GeoJSON.GeoJSON = { type: "FeatureCollection", features: [] };

type Peticion = {
  url: string;
  resolver: () => void;
  fallar: () => void;
};

/** Gestor con las descargas retenidas hasta que la prueba las resuelve. */
function crear(estiloListo = true) {
  const peticiones: Peticion[] = [];
  const obtener = vi.fn(
    (url: string) =>
      new Promise<GeoJSON.GeoJSON>((resolver, rechazar) => {
        peticiones.push({
          url,
          resolver: () => resolver(VACIO),
          fallar: () => rechazar(new Error("sin red")),
        });
      }),
  );
  const falso = mapaFalso(estiloListo);
  const mensajes: string[] = [];
  const gestor = crearGestorCapasCatalogo(
    falso.mapa as unknown as MapaCatalogo,
    catalogo,
    {
      onChange: () => {},
      onMensaje: (mensaje) => mensajes.push(mensaje),
      obtenerGeoJson: obtener,
    },
  );
  const peticion = (texto: string): Peticion =>
    peticiones.filter((item) => item.url.includes(texto)).at(-1)!;
  const visibles = (): string[] =>
    gestor
      .capas()
      .filter((capa) => capa.visible)
      .map((capa) => capa.ref);
  return { ...falso, gestor, mensajes, obtener, peticion, visibles };
}

/** Deja correr las continuaciones pendientes. */
const asentar = (): Promise<void> => new Promise((listo) => setTimeout(listo, 0));

beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe("apertura de varias capas", () => {
  it("registra todas a la vez y solo pide las visibles, sin mensajes", async () => {
    const { gestor, obtener, peticion, mensajes, fuentes, mapa } = crear();
    const carga = gestor.cargarVarias([PATIOS, DISTRITOS, ECO], { ocultas: [ECO] });
    expect(gestor.capas().map((c) => c.ref)).toEqual([PATIOS, DISTRITOS, ECO]);
    expect(obtener).toHaveBeenCalledTimes(2);
    // El encuadre no espera a los datos.
    expect(mapa.fitBounds).toHaveBeenCalledTimes(1);
    expect(gestor.estadoDescarga(PATIOS)).toBe("cargando");
    expect(gestor.estadoDescarga(ECO)).toBe("pendiente");
    peticion("patios").resolver();
    peticion("distritos").resolver();
    expect(await carga).toEqual([]);
    expect(mensajes).toEqual([]);
    expect([...fuentes].sort()).toEqual(
      [`catalogo:${DISTRITOS}`, `catalogo:${PATIOS}`].sort(),
    );
  });

  it("un fallo apaga su capa, no impide las demás y no anuncia nada", async () => {
    const { gestor, peticion, mensajes, visibles } = crear();
    const carga = gestor.cargarVarias([PATIOS, DISTRITOS]);
    peticion("patios").fallar();
    peticion("distritos").resolver();
    expect(await carga).toEqual([PATIOS]);
    expect(visibles()).toEqual([DISTRITOS]);
    expect(gestor.estadoDescarga(PATIOS)).toBe("fallida");
    expect(gestor.apagadaPorFallo(PATIOS)).toBe(true);
    expect(mensajes).toEqual([]);
  });

  it("activar una apagada la descarga una vez y la dibuja con el estilo actual", async () => {
    const { gestor, obtener, peticion, mensajes, mapa, capas } = crear();
    await gestor.cargarVarias([PATIOS], { ocultas: [PATIOS] });
    gestor.cambiarEstilo(PATIOS, { relleno: "#ff0000" });
    expect(mapa.addLayer).not.toHaveBeenCalled();
    gestor.alternar(PATIOS);
    expect(mensajes.at(-1)).toContain("Cargando el recurso");
    expect(gestor.estadoDescarga(PATIOS)).toBe("cargando");
    const tabla = gestor.obtenerDatos(PATIOS);
    gestor.alternar(PATIOS);
    gestor.alternar(PATIOS);
    expect(obtener).toHaveBeenCalledTimes(1);
    peticion("patios").resolver();
    expect(await tabla).toEqual(VACIO);
    await asentar();
    expect(capas.has(`catalogo:${PATIOS}:circle`)).toBe(true);
    expect(mapa.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        paint: expect.objectContaining({ "circle-color": "#ff0000" }),
      }),
    );
    expect(mapa.addSource).toHaveBeenCalledTimes(1);
    expect(mensajes.filter((m) => m.startsWith("Recurso cargado"))).toHaveLength(1);
  });

  it("apagar mientras carga deja los datos en caché sin dibujar", async () => {
    const { gestor, obtener, peticion, fuentes, visibles } = crear();
    const carga = gestor.cargarVarias([PATIOS]);
    gestor.alternar(PATIOS);
    peticion("patios").resolver();
    await carga;
    expect(visibles()).toEqual([]);
    expect(fuentes.size).toBe(0);
    expect(gestor.estadoDescarga(PATIOS)).toBe("lista");
    gestor.alternar(PATIOS);
    await asentar();
    expect(fuentes.size).toBe(1);
    expect(obtener).toHaveBeenCalledTimes(1);
  });

  it("quitar mientras carga no hace reaparecer la capa", async () => {
    const { gestor, peticion, fuentes, mensajes } = crear();
    const carga = gestor.cargarVarias([PATIOS]);
    gestor.quitar(PATIOS);
    peticion("patios").resolver();
    await carga;
    expect(gestor.capas()).toEqual([]);
    expect(fuentes.size).toBe(0);
    expect(mensajes).toEqual(["Recurso del catálogo retirado."]);
  });

  it("si falla una capa ya quitada, no hay aviso", async () => {
    const { gestor, peticion, mensajes } = crear();
    const carga = gestor.cargarVarias([PATIOS]);
    gestor.quitar(PATIOS);
    peticion("patios").fallar();
    expect(await carga).toEqual([]);
    expect(mensajes).toEqual(["Recurso del catálogo retirado."]);
    expect(gestor.estadoDescarga(PATIOS)).toBe("pendiente");
  });

  it("quitar y volver a cargar mientras carga comparte la petición", async () => {
    const { gestor, obtener, peticion, fuentes, visibles, mapa } = crear();
    const carga = gestor.cargarVarias([PATIOS]);
    gestor.quitar(PATIOS);
    expect(gestor.estaCargando(PATIOS)).toBe(false);
    const nueva = gestor.cargar(PATIOS, { encuadrar: false });
    expect(gestor.estaCargando(PATIOS)).toBe(true);
    peticion("patios").resolver();
    expect(await nueva).toBe(true);
    await carga;
    expect(obtener).toHaveBeenCalledTimes(1);
    expect(visibles()).toEqual([PATIOS]);
    expect(fuentes.size).toBe(1);
    expect(mapa.addSource).toHaveBeenCalledTimes(1);
  });

  it("tras un fallo, activarla vuelve a pedirla", async () => {
    const { gestor, obtener, peticion, mensajes, visibles, fuentes } = crear();
    await gestor.cargarVarias([PATIOS], { ocultas: [PATIOS] });
    gestor.alternar(PATIOS);
    peticion("patios").fallar();
    await asentar();
    expect(visibles()).toEqual([]);
    expect(mensajes.at(-1)).toBe(
      "No se pudo cargar el recurso «Patios (2023)». Actívalo para reintentar.",
    );
    gestor.alternar(PATIOS);
    expect(gestor.estadoDescarga(PATIOS)).toBe("cargando");
    peticion("patios").resolver();
    await asentar();
    expect(obtener).toHaveBeenCalledTimes(2);
    expect(visibles()).toEqual([PATIOS]);
    expect(fuentes.size).toBe(1);
    expect(gestor.apagadaPorFallo(PATIOS)).toBe(false);
  });

  it("pedir los datos de una apagada no la hace visible ni la dibuja", async () => {
    const { gestor, obtener, peticion, visibles, fuentes } = crear();
    await gestor.cargarVarias([PATIOS], { ocultas: [PATIOS] });
    const datos = gestor.obtenerDatos(PATIOS);
    peticion("patios").resolver();
    expect(await datos).toEqual(VACIO);
    expect(await gestor.obtenerDatos(PATIOS)).toEqual(VACIO);
    expect(visibles()).toEqual([]);
    expect(fuentes.size).toBe(0);
    expect(obtener).toHaveBeenCalledTimes(1);
  });

  it("si falla la descarga de la tabla, avisa y se puede reintentar", async () => {
    const { gestor, obtener, peticion, mensajes } = crear();
    await gestor.cargarVarias([PATIOS], { ocultas: [PATIOS] });
    const datos = gestor.obtenerDatos(PATIOS);
    peticion("patios").fallar();
    expect(await datos).toBeUndefined();
    expect(mensajes.at(-1)).toContain("Actívalo para reintentar");
    expect(gestor.apagadaPorFallo(PATIOS)).toBe(false);
    void gestor.obtenerDatos(PATIOS);
    expect(obtener).toHaveBeenCalledTimes(2);
    expect(gestor.estadoDescarga(PATIOS)).toBe("cargando");
  });

  it("apagar mientras el estilo del mapa no está listo no dibuja la capa", async () => {
    const { gestor, peticion, fuentes, mapa } = crear(false);
    let estiloCargado: () => void = () => {};
    mapa.once.mockImplementation((_: string, fn: () => void) => {
      estiloCargado = () => {
        mapa.marcarEstiloListo();
        fn();
      };
    });
    const carga = gestor.cargarVarias([PATIOS]);
    peticion("patios").resolver();
    await asentar();
    gestor.alternar(PATIOS);
    estiloCargado();
    await carga;
    expect(fuentes.size).toBe(0);
  });
});
