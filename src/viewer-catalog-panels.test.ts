import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Catalogo } from "./catalogo-data";
import {
  crearGestorCapasCatalogo,
  type CapaCatalogo,
  type GestorCapasCatalogo,
  type MapaCatalogo,
} from "./viewer-catalog-layers";
import {
  renderCapas,
  renderCatalogoPaneles,
  renderCatalogoToggles,
  indiceDestinoArrastre,
  setupPanelesCatalogo,
} from "./viewer-catalog-panels";
import { crearTablaAtributos } from "./viewer-catalog-table";
import { mapaFalso } from "./viewer-catalog-test-support";

const catalogo = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;
const TAXI = "movilidad-aparcamiento/paradas-de-taxi";
const ESTILO = { relleno: "#112233", contorno: "#ffffff" };

function montar() {
  const root = document.createElement("div");
  root.innerHTML = renderCatalogoToggles() + renderCatalogoPaneles();
  document.body.append(root);
  let capas: CapaCatalogo[] = [];
  const gestor = {
    capas: () => capas,
    estaCargando: () => false,
    estadoDescarga: () => "lista" as const,
    datos: () => ({ type: "FeatureCollection", features: [] }),
    cargar: vi.fn(async (ref: string) => {
      capas = [{ ref, visible: true, estilo: { ...ESTILO } }, ...capas];
      paneles.refrescar();
      return true;
    }),
    cargarVarias: vi.fn(),
    quitar: vi.fn((ref: string) => {
      capas = capas.filter((c) => c.ref !== ref);
      paneles.refrescar();
    }),
    alternar: vi.fn(),
    mover: vi.fn(),
    colocar: vi.fn(),
    cambiarEstilo: vi.fn((ref: string, cambios: Partial<typeof ESTILO>) => {
      capas = capas.map((c) =>
        c.ref === ref ? { ...c, estilo: { ...c.estilo, ...cambios } } : c,
      );
      paneles.refrescar();
    }),
    restablecerEstilo: vi.fn(),
    campos: () => ["nombre", "<b>"],
    encuadrar: vi.fn(),
  } as unknown as GestorCapasCatalogo;
  const onOpen = vi.fn();
  const onMensaje = vi.fn();
  const paneles = setupPanelesCatalogo(root, catalogo, gestor, { onOpen, onMensaje });
  return { root, gestor, paneles, onOpen, onMensaje };
}

describe("panel Catálogo del visor", () => {
  it("abre y cierra con aria-expanded y avisa a otros paneles", () => {
    const { root, onOpen } = montar();
    const toggle = root.querySelector<HTMLButtonElement>("#catalog-toggle")!;
    toggle.click();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(root.querySelector<HTMLElement>("#catalog-panel")!.hidden).toBe(false);
    expect(onOpen).toHaveBeenCalled();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("busca y filtra con recuento anunciado", () => {
    const { root } = montar();
    expect(root.querySelectorAll(".catalog-dataset")).toHaveLength(28);
    const q = root.querySelector<HTMLInputElement>("#catalog-q")!;
    q.value = "taxi";
    q.dispatchEvent(new Event("input", { bubbles: true }));
    expect(root.querySelectorAll(".catalog-dataset")).toHaveLength(2);
    expect(root.querySelector("#catalog-results-count")?.textContent).toBe(
      "2 conjuntos de datos · 10 recursos",
    );
    q.value = "zzz";
    q.dispatchEvent(new Event("input", { bubbles: true }));
    expect(root.querySelector(".catalog-empty")).not.toBeNull();
  });

  it("no repinta la lista si los filtros no cambian (evita perder clics)", () => {
    const { root } = montar();
    const boton = root.querySelector(`[data-catalog-load="${TAXI}"]`);
    root
      .querySelector("#catalog-q")!
      .dispatchEvent(new Event("change", { bubbles: true }));
    expect(root.querySelector(`[data-catalog-load="${TAXI}"]`)).toBe(boton);
  });

  it("carga una capa, abre «Capas cargadas» y muestra contador", async () => {
    const { root, gestor } = montar();
    root.querySelector<HTMLButtonElement>("#catalog-toggle")!.click();
    root.querySelector<HTMLButtonElement>(`[data-catalog-load="${TAXI}"]`)!.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(gestor.cargar).toHaveBeenCalledWith(TAXI, { encuadrar: false });
    expect(root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden).toBe(
      false,
    );
    expect(root.querySelector<HTMLElement>("#catalog-layers-count")!.textContent).toBe(
      "1",
    );
    const boton = root.querySelector<HTMLButtonElement>(
      `[data-catalog-load="${TAXI}"]`,
    )!;
    expect(boton.getAttribute("aria-disabled")).toBe("true");
    boton.click();
    expect(gestor.cargar).toHaveBeenCalledTimes(1);
  });

  const DISTRITOS = "distritos-municipales/distritos";
  const cargarConTeclado = async (root: HTMLElement, ref: string): Promise<void> => {
    const boton = root.querySelector<HTMLButtonElement>(
      `[data-catalog-load="${ref}"]`,
    )!;
    boton.focus();
    boton.click();
    await Promise.resolve();
    await Promise.resolve();
  };

  it("«Cargar capa» conserva el foco: en el panel de capas o en el mismo recurso", async () => {
    const { root } = montar();
    root.querySelector<HTMLButtonElement>("#catalog-toggle")!.click();
    await cargarConTeclado(root, TAXI);
    expect(document.activeElement?.id).toBe("catalog-layers-toggle");

    root.querySelector<HTMLButtonElement>("#catalog-toggle")!.click();
    await cargarConTeclado(root, DISTRITOS);
    expect((document.activeElement as HTMLElement).dataset.catalogLoad).toBe(DISTRITOS);
  });

  it("no mueve el foco al terminar la carga si ya está en otro control", async () => {
    const { root } = montar();
    root.querySelector<HTMLButtonElement>("#catalog-toggle")!.click();
    const otro = document.createElement("button");
    root.append(otro);
    root.querySelector<HTMLButtonElement>(`[data-catalog-load="${TAXI}"]`)!.click();
    otro.focus();
    await Promise.resolve();
    await Promise.resolve();
    expect(document.activeElement).toBe(otro);
  });

  it("«Quitar» lleva el foco a la capa vecina y, sin capas, al botón del panel", async () => {
    const { root, gestor } = montar();
    await gestor.cargar(TAXI);
    await gestor.cargar(DISTRITOS);
    root.querySelector<HTMLButtonElement>("#catalog-layers-toggle")!.click();
    const quitar = (ref: string): void => {
      const boton = root.querySelector<HTMLButtonElement>(
        `[data-catalog-action="quitar"][data-ref="${ref}"]`,
      )!;
      boton.focus();
      boton.click();
    };
    quitar(DISTRITOS);
    const foco = document.activeElement as HTMLElement;
    expect({ ...foco.dataset }).toMatchObject({ catalogAction: "quitar", ref: TAXI });
    quitar(TAXI);
    expect(document.activeElement?.id).toBe("catalog-layers-toggle");
  });

  it("gestiona capas: acciones, info con leyenda, ficha y descarga", async () => {
    const { root, gestor } = montar();
    await gestor.cargar(TAXI);
    root
      .querySelector<HTMLButtonElement>('[data-catalog-action="visibilidad"]')!
      .click();
    expect(gestor.alternar).toHaveBeenCalledWith(TAXI);
    root.querySelector<HTMLButtonElement>('[data-catalog-action="info"]')!.click();
    const info = root.querySelector<HTMLElement>(".catalog-layer-info")!;
    expect(info.hidden).toBe(false);
    expect(info.textContent).toContain("Leyenda");
    expect(info.textContent).not.toContain("Simbología");
    expect(info.querySelector(".catalog-legend")?.textContent).toContain(
      "Paradas de Taxi",
    );
    expect(
      info.querySelector<HTMLAnchorElement>("a[download]")?.getAttribute("href"),
    ).toMatch(/\.geojson$/);
    expect(info.querySelector("a")?.getAttribute("href")).toContain(
      "catalogo.html?dataset=movilidad-aparcamiento",
    );
    root.querySelector<HTMLButtonElement>('[data-catalog-action="quitar"]')!.click();
    expect(gestor.quitar).toHaveBeenCalledWith(TAXI);
    expect(root.querySelector(".catalog-layer-list")).toBeNull();
  });

  it("el icono de tabla conmuta la tabla, refleja su estado y recupera el foco", () => {
    const root = document.createElement("div");
    root.innerHTML = renderCatalogoToggles() + renderCatalogoPaneles();
    document.body.append(root);
    const capas: CapaCatalogo[] = [{ ref: TAXI, visible: true, estilo: { ...ESTILO } }];
    const gestor = {
      capas: () => capas,
      estaCargando: () => false,
      estadoDescarga: () => "lista" as const,
      datos: () => ({ type: "FeatureCollection", features: [] }),
    } as unknown as GestorCapasCatalogo;
    let abierta: string | null = null;
    const alternar = vi.fn((ref: string) => {
      abierta = abierta === ref ? null : ref;
      paneles.refrescar();
    });
    const paneles = setupPanelesCatalogo(root, catalogo, gestor, {
      tabla: { alternar, abiertaRef: () => abierta },
    });
    const icono = () =>
      root.querySelector<HTMLButtonElement>('[data-catalog-action="tabla"]')!;
    paneles.abrirCapas();
    expect(icono().getAttribute("aria-label")).toContain("Tabla de atributos de");
    expect(icono().getAttribute("aria-expanded")).toBe("false");
    expect(icono().closest(".catalog-layer-buttons")).not.toBeNull();
    icono().click();
    expect(alternar).toHaveBeenCalledWith(TAXI);
    expect(icono().getAttribute("aria-expanded")).toBe("true");
    icono().click();
    expect(icono().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(icono());
    paneles.close();
    paneles.enfocarTabla(TAXI);
    expect(root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden).toBe(
      false,
    );
    expect(document.activeElement).toBe(icono());
  });

  it("cerrar la tabla con su botón deja abierto el panel y el foco en el icono", () => {
    const root = document.createElement("div");
    root.innerHTML =
      renderCatalogoToggles() + renderCatalogoPaneles() + "<main></main>";
    document.body.append(root);
    const mapa = root.querySelector("main")!;
    const gestor = {
      capas: () => [{ ref: TAXI, visible: true, estilo: { ...ESTILO } }],
      estaCargando: () => false,
      estadoDescarga: () => "lista" as const,
      datos: () => ({ type: "FeatureCollection", features: [] }),
    } as unknown as GestorCapasCatalogo;
    const tabla = crearTablaAtributos({
      contenedor: mapa,
      obtenerDatos: () => ({ type: "FeatureCollection", features: [] }),
      nombreCapa: () => "Taxi",
      limitesVista: () => null,
      alMoverMapa: () => () => undefined,
      irAEntidad: vi.fn(),
      limpiarResalte: vi.fn(),
      onMensaje: vi.fn(),
      onCambio: () => paneles.refrescar(),
      devolverFoco: (ref) => paneles.enfocarTabla(ref),
    });
    const paneles = setupPanelesCatalogo(root, catalogo, gestor, { tabla });
    const icono = () =>
      root.querySelector<HTMLButtonElement>('[data-catalog-action="tabla"]')!;
    const panel = root.querySelector<HTMLElement>("#catalog-layers-panel")!;
    const cerrarTabla = () =>
      root.querySelector<HTMLButtonElement>("[data-tabla-cerrar]")!.click();

    paneles.abrirCapas();
    icono().click();
    cerrarTabla();
    expect(tabla.abiertaRef()).toBeNull();
    expect(panel.hidden).toBe(false);
    expect(document.activeElement).toBe(icono());

    // También si el panel se había cerrado mientras la tabla seguía abierta.
    icono().click();
    paneles.close();
    cerrarTabla();
    expect(panel.hidden).toBe(false);
    expect(document.activeElement).toBe(icono());

    // Un clic fuera, incluido el interior de la tabla, lo sigue cerrando.
    icono().click();
    root.querySelector<HTMLElement>(".catalog-table-panel")!.click();
    expect(panel.hidden).toBe(true);
    paneles.abrirCapas();
    mapa.click();
    expect(panel.hidden).toBe(true);
    root.remove();
  });

  it("mantiene abierto el panel al reordenar aunque se repinte la lista", async () => {
    const { root, gestor, paneles } = montar();
    await gestor.cargar(TAXI);
    paneles.abrirCapas();
    (gestor.mover as ReturnType<typeof vi.fn>).mockImplementation(() =>
      paneles.refrescar(),
    );
    root.querySelector<HTMLButtonElement>('[data-catalog-action="info"]')!.click();
    root
      .querySelector<HTMLButtonElement>('[data-catalog-action="visibilidad"]')!
      .click();
    expect(root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden).toBe(
      false,
    );
    (gestor.alternar as ReturnType<typeof vi.fn>).mockImplementation(() =>
      paneles.refrescar(),
    );
    root
      .querySelector<HTMLButtonElement>('[data-catalog-action="visibilidad"]')!
      .click();
    expect(root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden).toBe(
      false,
    );
  });

  it("pinta una línea por capa con casilla, asa, nº de elementos, info y quitar", () => {
    const cont = document.createElement("div");
    cont.innerHTML = renderCapas(catalogo, [
      { ref: TAXI, visible: true, estilo: ESTILO },
      {
        ref: "ecoparques/ecoparques-visualizacion",
        visible: false,
        estilo: ESTILO,
      },
    ]);
    const filas = cont.querySelectorAll(".catalog-layer");
    expect(filas).toHaveLength(2);
    const primera = filas[0]!;
    const casilla = primera.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    expect(casilla.checked).toBe(true);
    expect(casilla.getAttribute("aria-label")).toMatch(/^Mostrar /);
    expect(primera.querySelector(".catalog-layer-count")?.textContent).toMatch(
      /\d.*elementos/,
    );
    const asa = primera.querySelector("[data-catalog-handle]")!;
    expect(asa.getAttribute("aria-label")).toContain("posición 1 de 2");
    expect(asa.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    for (const accion of ["info", "quitar"]) {
      const boton = primera.querySelector(`[data-catalog-action="${accion}"]`)!;
      expect(boton.getAttribute("aria-label")).toBeTruthy();
    }
    expect(
      primera
        .querySelector('[data-catalog-action="info"]')!
        .getAttribute("aria-expanded"),
    ).toBe("false");
    expect(filas[1]!.classList.contains("is-hidden")).toBe(true);
    expect(
      filas[1]!.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked,
    ).toBe(false);
  });

  it("escapa los nombres y expone controles de color con hex accesible", () => {
    const cont = document.createElement("div");
    cont.innerHTML = renderCapas(catalogo, [
      { ref: TAXI, visible: true, estilo: ESTILO },
    ]);
    const colores = cont.querySelectorAll<HTMLInputElement>("input[type=color]");
    expect([...colores].map((c) => c.dataset.catalogColor)).toEqual([
      "relleno",
      "contorno",
    ]);
    expect(colores[0]!.value).toBe("#112233");
    expect(cont.querySelector("label.catalog-color")?.textContent).toContain("Relleno");
    expect(cont.querySelector('[data-catalog-action="restablecer"]')).not.toBeNull();
    expect(cont.querySelector(".catalog-style")?.getAttribute("role")).toBe("group");
  });

  it("cambia el color sin repintar la lista y restablece", async () => {
    const { root, gestor } = montar();
    await gestor.cargar(TAXI);
    root.querySelector<HTMLButtonElement>('[data-catalog-action="info"]')!.click();
    const entrada = root.querySelector<HTMLInputElement>(
      'input[data-catalog-color="relleno"]',
    )!;
    entrada.value = "#ff0000";
    entrada.dispatchEvent(new Event("input", { bubbles: true }));
    expect(gestor.cambiarEstilo).toHaveBeenCalledWith(TAXI, { relleno: "#ff0000" });
    expect(root.querySelector('input[data-catalog-color="relleno"]')).toBe(entrada);
    expect(root.querySelector('[data-color-hex="relleno"]')?.textContent).toBe(
      "#ff0000",
    );
    root
      .querySelector<HTMLButtonElement>('[data-catalog-action="restablecer"]')!
      .click();
    expect(gestor.restablecerEstilo).toHaveBeenCalledWith(TAXI);
  });

  it("reordena con teclado en la asa y anuncia la posición", async () => {
    const { root, gestor, onMensaje } = montar();
    await gestor.cargar(TAXI);
    await gestor.cargar("ecoparques/ecoparques-visualizacion");
    const asa = root.querySelectorAll<HTMLButtonElement>("[data-catalog-handle]")[1]!;
    asa.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }),
    );
    expect(gestor.mover).toHaveBeenCalledWith(TAXI, "arriba");
    expect(onMensaje.mock.calls.at(-1)?.[0]).toMatch(/en posición \d de 2\./);
  });

  it("calcula el destino del arrastre a partir de los centros de las filas", () => {
    expect(indiceDestinoArrastre([10, 30, 50], 0)).toBe(0);
    expect(indiceDestinoArrastre([10, 30, 50], 35)).toBe(2);
    expect(indiceDestinoArrastre([10, 30, 50], 500)).toBe(3);
    expect(indiceDestinoArrastre([], 5)).toBe(0);
  });

  it("ajusta la transparencia sin repintar la lista", async () => {
    const { root, gestor } = montar();
    await gestor.cargar(TAXI);
    root.querySelector<HTMLButtonElement>('[data-catalog-action="info"]')!.click();
    const barra = root.querySelector<HTMLInputElement>(
      'input[data-catalog-transparencia="relleno"]',
    )!;
    expect(barra.value).toBe("0");
    barra.value = "40";
    barra.dispatchEvent(new Event("input", { bubbles: true }));
    const llamada = vi.mocked(gestor.cambiarEstilo).mock.calls.at(-1)!;
    expect(llamada[0]).toBe(TAXI);
    expect(llamada[1].opacidadRelleno).toBeCloseTo(0.6);
    expect(root.querySelector('input[data-catalog-transparencia="relleno"]')).toBe(
      barra,
    );
    expect(
      root.querySelector('[data-transparencia-valor="relleno"]')?.textContent,
    ).toBe("40 %");
  });

  it("muestra en la fila y en la leyenda el símbolo de la geometría de la capa", async () => {
    const { root, gestor } = montar();
    await gestor.cargar(TAXI);
    await gestor.cargar("distritos-municipales/distritos");
    const tipos = (ref: string): string[] =>
      [
        ...root.querySelectorAll(
          `[data-layer-ref="${ref}"] [data-layer-symbols] .catalog-swatch`,
        ),
      ].map((el) => el.className.replace("catalog-swatch catalog-swatch--", ""));
    expect(tipos(TAXI)).toEqual(["punto"]);
    expect(tipos("distritos-municipales/distritos")).toEqual(["poligono"]);
    root.querySelector<HTMLButtonElement>('[data-catalog-action="info"]')!.click();
    expect(
      root.querySelector(
        ".catalog-legend .catalog-swatch--punto, .catalog-legend .catalog-swatch--poligono",
      ),
    ).not.toBeNull();
  });

  it("ofrece controles según la geometría y los aplica sin repintar", async () => {
    const { root, gestor } = montar();
    await gestor.cargar(TAXI);
    const control = <T extends HTMLElement>(campo: string): T =>
      root.querySelector<T>(`[data-catalog-simbolo="${campo}"]`)!;
    const etiqueta = control<HTMLSelectElement>("etiquetaCampo");
    expect([...etiqueta.options].map((o) => o.textContent)).toEqual([
      "Sin etiqueta",
      "nombre",
      "<b>",
    ]);
    expect(control("trama")).toBeNull();
    expect(control<HTMLInputElement>("etiquetaTamano").disabled).toBe(true);
    etiqueta.value = "nombre";
    etiqueta.dispatchEvent(new Event("input", { bubbles: true }));
    expect(gestor.cambiarEstilo).toHaveBeenLastCalledWith(TAXI, {
      etiquetaCampo: "nombre",
    });
    expect(control("etiquetaCampo")).toBe(etiqueta);
    expect(control<HTMLInputElement>("etiquetaTamano").disabled).toBe(false);
    const forma = control<HTMLSelectElement>("forma");
    forma.value = "rombo";
    forma.dispatchEvent(new Event("input", { bubbles: true }));
    expect(
      root.querySelector("[data-layer-symbols] .catalog-swatch--forma-rombo svg"),
    ).not.toBeNull();
  });
});

describe("capas sin descargar en el panel", () => {
  const PATIOS = "patrimonio-cultura/patios-2023";
  const RIO = "dera-hidrografia/t03-01-rio";
  const CUENCA = "dera-hidrografia/t03-03-cuenca";
  const DISTRITOS = "distritos-municipales/distritos";
  const VACIO: GeoJSON.GeoJSON = { type: "FeatureCollection", features: [] };

  /** Panel sobre el gestor real, con las descargas retenidas. */
  function montarReal() {
    document.body.replaceChildren();
    const peticiones: {
      url: string;
      resolver: () => void;
      fallar: () => void;
    }[] = [];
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
    const root = document.createElement("div");
    root.innerHTML = renderCatalogoToggles() + renderCatalogoPaneles();
    document.body.append(root);
    const vista: { paneles?: ReturnType<typeof setupPanelesCatalogo> } = {};
    const gestor = crearGestorCapasCatalogo(
      mapaFalso().mapa as unknown as MapaCatalogo,
      catalogo,
      {
        onChange: () => vista.paneles?.refrescar(),
        onMensaje: () => {},
        obtenerGeoJson: obtener,
      },
    );
    let abierta: string | null = null;
    const tabla = {
      alternar: vi.fn((ref: string) => {
        abierta = abierta === ref ? null : ref;
      }),
      abiertaRef: () => abierta,
    };
    vista.paneles = setupPanelesCatalogo(root, catalogo, gestor, { tabla });
    const peticion = (texto: string) =>
      peticiones.filter((item) => item.url.includes(texto)).at(-1)!;
    const fila = (ref: string) =>
      root.querySelector<HTMLElement>(`[data-layer-ref="${ref}"]`)!;
    const casilla = (ref: string) =>
      fila(ref).querySelector<HTMLInputElement>(".catalog-layer-check")!;
    const pulsarTabla = (ref: string) =>
      fila(ref)
        .querySelector<HTMLButtonElement>('[data-catalog-action="tabla"]')!
        .click();
    return { root, gestor, obtener, tabla, peticion, fila, casilla, pulsarTabla };
  }

  const asentar = (): Promise<void> => new Promise((listo) => setTimeout(listo, 0));

  it("muestra carga y fallo como texto asociado a la casilla y conserva el foco", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { root, gestor, peticion, fila, casilla } = montarReal();
    void gestor.cargarVarias([PATIOS], { ocultas: [PATIOS] });
    expect(fila(PATIOS).querySelector(".catalog-layer-state")).toBeNull();
    expect(fila(PATIOS).textContent).toContain(
      "Las etiquetas estarán disponibles cuando se descarguen los datos",
    );
    // Sin abrir el panel, sus controles no admiten el foco.
    root.querySelector<HTMLButtonElement>("#catalog-layers-toggle")!.click();
    casilla(PATIOS).focus();
    casilla(PATIOS).click();
    const estado = () => fila(PATIOS).querySelector(".catalog-layer-state")!;
    expect(estado().textContent).toBe("Cargando…");
    expect(casilla(PATIOS).getAttribute("aria-describedby")).toBe(estado().id);
    peticion("patios").fallar();
    await asentar();
    expect(estado().textContent).toBe("No se pudo cargar. Actívalo para reintentar.");
    expect(casilla(PATIOS).checked).toBe(false);
    expect(casilla(PATIOS).getAttribute("aria-describedby")).toBe(estado().id);
    expect(document.activeElement).toBe(casilla(PATIOS));
  });

  it("descarga antes de abrir la tabla y deja la capa apagada", async () => {
    const { gestor, obtener, tabla, peticion, casilla, pulsarTabla } = montarReal();
    void gestor.cargarVarias([PATIOS], { ocultas: [PATIOS] });
    pulsarTabla(PATIOS);
    pulsarTabla(PATIOS);
    expect(tabla.alternar).not.toHaveBeenCalled();
    peticion("patios").resolver();
    await asentar();
    expect(tabla.alternar).toHaveBeenCalledTimes(1);
    expect(casilla(PATIOS).checked).toBe(false);
    expect(obtener).toHaveBeenCalledTimes(1);
  });

  it("solo abre la última tabla pedida, y ninguna si la capa se quita o falla", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { gestor, tabla, peticion, fila, pulsarTabla } = montarReal();
    void gestor.cargarVarias([PATIOS, RIO, CUENCA], {
      ocultas: [PATIOS, RIO, CUENCA],
    });
    pulsarTabla(PATIOS);
    pulsarTabla(RIO);
    peticion("rio").resolver();
    peticion("patios").resolver();
    await asentar();
    expect(tabla.alternar.mock.calls).toEqual([[RIO]]);

    pulsarTabla(CUENCA);
    fila(CUENCA)
      .querySelector<HTMLButtonElement>('[data-catalog-action="quitar"]')!
      .click();
    peticion("cuenca").resolver();
    await asentar();
    expect(tabla.alternar).toHaveBeenCalledTimes(1);

    void gestor.cargarVarias([CUENCA], { ocultas: [CUENCA] });
    gestor.quitar(RIO);
    void gestor.cargarVarias([DISTRITOS], { ocultas: [DISTRITOS] });
    pulsarTabla(DISTRITOS);
    peticion("distritos").fallar();
    await asentar();
    expect(tabla.alternar).toHaveBeenCalledTimes(1);
  });

  it("muestra en resultados y fila el símbolo del recurso", () => {
    const { root, gestor, fila } = montarReal();
    const resultado = (ref: string) =>
      root
        .querySelector(`[data-catalog-load="${ref}"]`)!
        .parentElement!.querySelector(".catalog-resource-symbols")!.innerHTML;
    const simbolos = (ref: string) =>
      fila(ref).querySelector("[data-layer-symbols]")!.innerHTML;
    const punto = "movilidad-aparcamiento/paradas-de-taxi";
    const predeterminado = resultado(punto);
    expect(predeterminado).toContain("catalog-swatch--forma-triangulo");
    expect(predeterminado).toContain("#8b2f94");
    expect(resultado(RIO)).toContain("catalog-swatch--linea");
    expect(resultado(CUENCA)).toContain("catalog-swatch--trama-diagonal-derecha");

    void gestor.cargarVarias([punto, RIO, CUENCA], {
      ocultas: [punto, RIO, CUENCA],
    });
    for (const ref of [punto, RIO, CUENCA]) {
      expect(simbolos(ref)).toBe(resultado(ref));
      expect(fila(ref).querySelector(".catalog-legend")!.innerHTML).toContain(
        simbolos(ref),
      );
    }
    gestor.cambiarEstilo(punto, { relleno: "#ff0000", forma: "rombo" });
    expect(resultado(punto)).toBe(simbolos(punto));
    expect(resultado(punto)).toContain("#ff0000");
    gestor.restablecerEstilo(punto);
    expect(resultado(punto)).toBe(predeterminado);
    expect(simbolos(punto)).toBe(predeterminado);
  });
});
