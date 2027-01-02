import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  buscarFilas,
  calcularFilas,
  crearResalte,
  ANCHO_COLUMNA_DEFECTO,
  ANCHO_COLUMNA_MAX,
  ANCHO_COLUMNA_MIN,
  ANCHO_COLUMNA_MIN_TACTIL,
  PANTALLA_AMPLIABLE,
  anchoParaTexto,
  crearTablaAtributos,
  limitarAncho,
  textoCompleto,
  filtrarPorVista,
  intersectaLimites,
  limitesGeometria,
  normalizar,
  ordenarFilas,
  paginar,
  prepararDatosTabla,
  textoCelda,
  puntoRepresentativo,
  siguienteOrden,
  type DepsTabla,
} from "./viewer-catalog-table";

const geojson = (
  entidades: { p: Record<string, unknown>; g: GeoJSON.Geometry | null }[],
): GeoJSON.GeoJSON => ({
  type: "FeatureCollection",
  features: entidades.map(
    ({ p, g }) => ({ type: "Feature", properties: p, geometry: g }) as GeoJSON.Feature,
  ),
});
const punto = (x: number, y: number): GeoJSON.Point => ({
  type: "Point",
  coordinates: [x, y],
});

const DATOS = geojson([
  {
    p: { nombre: "Jardín Ñandú", area: "100", fill: "#fff", vacio: "", n: 2 },
    g: punto(-4.78, 37.88),
  },
  {
    p: { nombre: "Árbol", area: "20", fill: "#000", vacio: null, n: 10 },
    g: punto(-4.7, 37.9),
  },
  { p: { nombre: "Zeta", area: "3", fill: "#000", extra: "x" }, g: punto(-4.5, 37.5) },
]);

describe("lógica pura de la tabla de atributos", () => {
  it("columnas: unión de claves y por defecto sin vacías ni de estilo", () => {
    const datos = prepararDatosTabla(DATOS);
    expect(datos.columnas).toEqual(["nombre", "area", "fill", "vacio", "n", "extra"]);
    expect(datos.porDefecto).toEqual(["nombre", "area", "n", "extra"]);
    expect(datos.filas.map((f) => f.id)).toEqual([0, 1, 2]);
  });

  it("busca sin mayúsculas ni acentos, también en columnas ocultas", () => {
    const { filas } = prepararDatosTabla(DATOS);
    expect(normalizar("ÁrbOL ñ")).toBe("arbol n");
    expect(buscarFilas(filas, "arbol").map((f) => f.id)).toEqual([1]);
    expect(buscarFilas(filas, "JARDIN").map((f) => f.id)).toEqual([0]);
    expect(buscarFilas(filas, "#000").map((f) => f.id)).toEqual([1, 2]);
    expect(buscarFilas(filas, "  ").length).toBe(3);
    expect(buscarFilas(filas, "zzz")).toEqual([]);
  });

  it("ordena numéricamente las columnas numéricas y vacíos al final", () => {
    const datos = prepararDatosTabla(DATOS);
    const asc = ordenarFilas(datos, datos.filas, { columna: "area", direccion: "asc" });
    expect(asc.map((f) => f.id)).toEqual([2, 1, 0]);
    const desc = ordenarFilas(datos, datos.filas, {
      columna: "area",
      direccion: "desc",
    });
    expect(desc.map((f) => f.id)).toEqual([0, 1, 2]);
    const texto = ordenarFilas(datos, datos.filas, {
      columna: "nombre",
      direccion: "asc",
    });
    expect(texto.map((f) => f.id)).toEqual([1, 0, 2]);
    const conVacios = ordenarFilas(datos, datos.filas, {
      columna: "n",
      direccion: "desc",
    });
    expect(conVacios.map((f) => f.id)).toEqual([1, 0, 2]);
    expect(ordenarFilas(datos, datos.filas, null)).toBe(datos.filas);
  });

  it("alterna el orden asc, desc, ninguno", () => {
    const a = siguienteOrden(null, "x");
    expect(a).toEqual({ columna: "x", direccion: "asc" });
    const b = siguienteOrden(a, "x");
    expect(b).toEqual({ columna: "x", direccion: "desc" });
    expect(siguienteOrden(b, "x")).toBeNull();
    expect(siguienteOrden(b, "y")).toEqual({ columna: "y", direccion: "asc" });
  });

  it("pagina de 50 en 50 y limita la página", () => {
    expect(paginar(120, 0)).toEqual({ pagina: 0, paginas: 3, desde: 0, hasta: 50 });
    expect(paginar(120, 2)).toEqual({ pagina: 2, paginas: 3, desde: 100, hasta: 120 });
    expect(paginar(120, 9).pagina).toBe(2);
    expect(paginar(0, 3)).toEqual({ pagina: 0, paginas: 1, desde: 0, hasta: 0 });
  });

  it("calcula límites de geometrías y el punto representativo", () => {
    const poligono: GeoJSON.Polygon = {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [4, 0],
          [4, 2],
          [0, 0],
        ],
      ],
    };
    expect(limitesGeometria(poligono)).toEqual([0, 0, 4, 2]);
    expect(limitesGeometria(punto(1, 2))).toEqual([1, 2, 1, 2]);
    expect(
      limitesGeometria({
        type: "GeometryCollection",
        geometries: [punto(1, 1), punto(3, 5)],
      }),
    ).toEqual([1, 1, 3, 5]);
    expect(limitesGeometria(null)).toBeNull();
    expect(puntoRepresentativo(punto(1, 2), [1, 2, 1, 2])).toEqual([1, 2]);
    expect(puntoRepresentativo(poligono, [0, 0, 4, 2])).toEqual([2, 1]);
  });

  it("filtra por intersección con la vista", () => {
    const { filas } = prepararDatosTabla(DATOS);
    expect(intersectaLimites([0, 0, 2, 2], [1, 1, 3, 3])).toBe(true);
    expect(intersectaLimites([0, 0, 1, 1], [2, 2, 3, 3])).toBe(false);
    const vista: [number, number, number, number] = [-4.8, 37.8, -4.6, 38];
    expect(filtrarPorVista(filas, vista).map((f) => f.id)).toEqual([0, 1]);
    expect(filtrarPorVista(filas, null)).toBe(filas);
    const datos = prepararDatosTabla(DATOS);
    const calculadas = calcularFilas(
      datos,
      { consulta: "arbol", orden: null, soloVisible: true, pagina: 0 },
      vista,
    );
    expect(calculadas.map((f) => f.id)).toEqual([1]);
  });

  it("el resalte añade y retira sus capas", () => {
    const ids = new Set<string>();
    const mapa = {
      addSource: vi.fn((id: string) => ids.add(id)),
      addLayer: vi.fn((c: { id: string }) => ids.add(c.id)),
      getSource: (id: string) => (ids.has(id) ? {} : undefined),
      getLayer: (id: string) => (ids.has(id) ? {} : undefined),
      removeLayer: vi.fn((id: string) => ids.delete(id)),
      removeSource: vi.fn((id: string) => ids.delete(id)),
    };
    const resalte = crearResalte(mapa as never);
    resalte.mostrar(punto(1, 1));
    expect(mapa.addLayer).toHaveBeenCalledTimes(4);
    resalte.mostrar(punto(2, 2));
    expect(mapa.addSource).toHaveBeenCalledTimes(2);
    resalte.limpiar();
    expect(ids.size).toBe(0);
  });
});

function muchas(n: number): GeoJSON.GeoJSON {
  return geojson(
    Array.from({ length: n }, (_, i) => ({ p: { nombre: `E${i}` }, g: punto(i, i) })),
  );
}

function montar(datos: GeoJSON.GeoJSON = DATOS) {
  const contenedor = document.createElement("div");
  document.body.append(contenedor);
  const icono = document.createElement("button");
  document.body.append(icono);
  let moveend: (() => void) | null = null;
  let vista: [number, number, number, number] | null = [-10, -10, 10, 90];
  const deps = {
    contenedor,
    obtenerDatos: vi.fn((ref: string) => (ref === "a/b" ? datos : undefined)),
    nombreCapa: () => "Capa <x>",
    limitesVista: () => vista,
    alMoverMapa: vi.fn((cb: () => void) => {
      moveend = cb;
      return () => {
        moveend = null;
      };
    }),
    irAEntidad: vi.fn(),
    limpiarResalte: vi.fn(),
    onMensaje: vi.fn(),
    onCambio: vi.fn(),
    devolverFoco: vi.fn(() => icono.focus()),
  } satisfies DepsTabla;
  const tabla = crearTablaAtributos(deps);
  return {
    contenedor,
    icono,
    deps,
    tabla,
    mover: (v: [number, number, number, number]) => {
      vista = v;
      moveend?.();
    },
  };
}

const q = <T extends HTMLElement>(c: HTMLElement, s: string): T =>
  c.querySelector<T>(s) as T;
const filasVisibles = (c: HTMLElement): number =>
  c.querySelectorAll("tbody tr[data-fila]").length;

describe("panel inferior de la tabla de atributos", () => {
  it("abre con roles accesibles, caption, scope y recuento", () => {
    const { contenedor, tabla, deps } = montar();
    tabla.abrir("a/b");
    expect(tabla.abiertaRef()).toBe("a/b");
    const panel = q(contenedor, ".catalog-table-panel");
    expect(panel.getAttribute("role")).toBe("region");
    expect(panel.getAttribute("aria-label")).toBe("Tabla de atributos de Capa <x>");
    expect(q(contenedor, "caption").textContent).toBe("Atributos de Capa <x>");
    const cabeceras = [...contenedor.querySelectorAll("thead th")];
    expect(cabeceras.every((th) => th.getAttribute("scope") === "col")).toBe(true);
    expect(cabeceras.slice(1).map((th) => th.getAttribute("aria-sort"))).toEqual([
      "none",
      "none",
      "none",
      "none",
    ]);
    const cuenta = q(contenedor, "[data-tabla-cuenta]");
    expect(cuenta.getAttribute("aria-live")).toBe("polite");
    expect(cuenta.textContent).toBe("3 de 3 entidades");
    expect(filasVisibles(contenedor)).toBe(3);
    expect(contenedor.classList.contains("has-tabla")).toBe(true);
    expect(deps.onCambio).toHaveBeenCalled();
    expect(contenedor.querySelector("script, img")).toBeNull();
  });

  it("no abre si la capa no está cargada y solo hay una tabla", () => {
    const { contenedor, tabla, deps } = montar();
    tabla.abrir("x/y");
    expect(tabla.abiertaRef()).toBeNull();
    expect(deps.onMensaje).toHaveBeenCalledWith("El recurso aún no se ha cargado.");
    tabla.abrir("a/b");
    tabla.abrir("a/b");
    expect(contenedor.querySelectorAll(".catalog-table-panel")).toHaveLength(1);
  });

  it("Escape cierra, limpia el resalte y devuelve el foco al icono", () => {
    const { contenedor, tabla, deps, icono } = montar();
    tabla.abrir("a/b");
    expect(document.activeElement).toBe(q(contenedor, ".catalog-table-panel"));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(tabla.abiertaRef()).toBeNull();
    expect(contenedor.querySelector(".catalog-table-panel")).toBeNull();
    expect(contenedor.classList.contains("has-tabla")).toBe(false);
    expect(deps.limpiarResalte).toHaveBeenCalled();
    expect(document.activeElement).toBe(icono);
  });

  it("Escape fuera de la tabla no la cierra; el botón cierra y se cierra al quitar la capa", () => {
    const { contenedor, tabla, icono } = montar();
    tabla.abrir("a/b");
    icono.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(tabla.abiertaRef()).toBe("a/b");
    q<HTMLButtonElement>(contenedor, "[data-tabla-cerrar]").click();
    expect(tabla.abiertaRef()).toBeNull();
    tabla.abrir("a/b");
    tabla.sincronizar([]);
    expect(tabla.abiertaRef()).toBeNull();
  });

  it("filtra con el buscador y anuncia el recuento y el estado sin resultados", () => {
    const { contenedor, tabla } = montar();
    tabla.abrir("a/b");
    const buscador = q<HTMLInputElement>(contenedor, "[data-tabla-buscar]");
    expect(buscador.type).toBe("search");
    expect(contenedor.querySelector(`label[for="${buscador.id}"]`)).not.toBeNull();
    buscador.value = "ARBOL";
    buscador.dispatchEvent(new Event("input", { bubbles: true }));
    expect(filasVisibles(contenedor)).toBe(1);
    expect(q(contenedor, "[data-tabla-cuenta]").textContent).toBe("1 de 3 entidades");
    buscador.value = "nada";
    buscador.dispatchEvent(new Event("input", { bubbles: true }));
    expect(filasVisibles(contenedor)).toBe(0);
    expect(q(contenedor, "[data-tabla-cuenta]").textContent).toContain(
      "Sin resultados",
    );
    expect(q(contenedor, ".catalog-table-empty").textContent).toContain(
      "Ninguna entidad",
    );
  });

  it("ordena con la cabecera y actualiza aria-sort", () => {
    const { contenedor, tabla } = montar();
    tabla.abrir("a/b");
    const orden = (): string[] =>
      [...contenedor.querySelectorAll("tbody tr")].map(
        (tr) => tr.getAttribute("data-fila") ?? "",
      );
    q<HTMLButtonElement>(contenedor, '[data-tabla-orden="area"]').click();
    expect(orden()).toEqual(["2", "1", "0"]);
    expect(
      q(contenedor, 'th:has([data-tabla-orden="area"])').getAttribute("aria-sort"),
    ).toBe("ascending");
    q<HTMLButtonElement>(contenedor, '[data-tabla-orden="area"]').click();
    expect(orden()).toEqual(["0", "1", "2"]);
    expect(
      q(contenedor, 'th:has([data-tabla-orden="area"])').getAttribute("aria-sort"),
    ).toBe("descending");
    q<HTMLButtonElement>(contenedor, '[data-tabla-orden="area"]').click();
    expect(orden()).toEqual(["0", "1", "2"]);
    expect(
      q(contenedor, 'th:has([data-tabla-orden="area"])').getAttribute("aria-sort"),
    ).toBe("none");
  });

  it("el selector de columnas muestra y oculta columnas", () => {
    const { contenedor, tabla } = montar();
    tabla.abrir("a/b");
    expect(contenedor.querySelector('[data-tabla-orden="fill"]')).toBeNull();
    const casilla = q<HTMLInputElement>(contenedor, '[data-tabla-columna="2"]');
    casilla.checked = true;
    casilla.dispatchEvent(new Event("change", { bubbles: true }));
    expect(contenedor.querySelector('[data-tabla-orden="fill"]')).not.toBeNull();
    q<HTMLButtonElement>(contenedor, '[data-tabla-cols="defecto"]').click();
    expect(contenedor.querySelector('[data-tabla-orden="fill"]')).toBeNull();
    q<HTMLButtonElement>(contenedor, '[data-tabla-cols="todas"]').click();
    expect(contenedor.querySelectorAll("thead th")).toHaveLength(7);
  });

  it("pagina de 50 en 50", () => {
    const { contenedor, tabla } = montar(muchas(120));
    tabla.abrir("a/b");
    expect(filasVisibles(contenedor)).toBe(50);
    const pager = q(contenedor, "[data-tabla-pager]");
    expect(pager.hidden).toBe(false);
    expect(q(contenedor, "[data-tabla-pagina]").textContent).toBe("Página 1 de 3");
    expect(q<HTMLButtonElement>(contenedor, "[data-tabla-anterior]").disabled).toBe(
      true,
    );
    q<HTMLButtonElement>(contenedor, "[data-tabla-siguiente]").click();
    q<HTMLButtonElement>(contenedor, "[data-tabla-siguiente]").click();
    expect(filasVisibles(contenedor)).toBe(20);
    expect(q<HTMLButtonElement>(contenedor, "[data-tabla-siguiente]").disabled).toBe(
      true,
    );
    expect(q(contenedor, "[data-tabla-cuenta]").textContent).toContain("filas 101–120");
  });

  it("«Solo lo visible en el mapa» se reevalúa al mover el mapa", () => {
    const { contenedor, tabla, mover } = montar();
    tabla.abrir("a/b");
    const conmutador = q<HTMLInputElement>(contenedor, "[data-tabla-visible]");
    conmutador.checked = true;
    conmutador.dispatchEvent(new Event("change", { bubbles: true }));
    expect(filasVisibles(contenedor)).toBe(3);
    mover([-4.8, 37.8, -4.6, 38]);
    expect(filasVisibles(contenedor)).toBe(2);
    mover([-4.55, 37.4, -4.4, 37.6]);
    expect(filasVisibles(contenedor)).toBe(1);
    conmutador.checked = false;
    conmutador.dispatchEvent(new Event("change", { bubbles: true }));
    expect(filasVisibles(contenedor)).toBe(3);
  });

  it("ir a la entidad con el botón o con Enter y quitar el resalte", () => {
    const { contenedor, tabla, deps } = montar();
    tabla.abrir("a/b");
    q<HTMLButtonElement>(contenedor, '[data-tabla-ir="1"]').click();
    expect(deps.irAEntidad).toHaveBeenCalledTimes(1);
    expect(deps.irAEntidad.mock.calls[0]?.[0]).toBe("a/b");
    expect(deps.irAEntidad.mock.calls[0]?.[1].id).toBe(1);
    expect(q(contenedor, 'tr[data-fila="1"]').getAttribute("aria-current")).toBe(
      "true",
    );
    const fila = q(contenedor, 'tr[data-fila="2"]');
    fila.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(deps.irAEntidad).toHaveBeenCalledTimes(2);
    expect(deps.irAEntidad.mock.calls[1]?.[1].id).toBe(2);
    const quitar = q<HTMLButtonElement>(contenedor, "[data-tabla-limpiar]");
    expect(quitar.hidden).toBe(false);
    quitar.click();
    expect(deps.limpiarResalte).toHaveBeenCalled();
    expect(contenedor.querySelector("tr[aria-current]")).toBeNull();
  });

  it("no va a entidades sin geometría y avisa", () => {
    const { contenedor, tabla, deps } = montar(geojson([{ p: { a: 1 }, g: null }]));
    tabla.abrir("a/b");
    q<HTMLButtonElement>(contenedor, '[data-tabla-ir="0"]').click();
    expect(deps.irAEntidad).not.toHaveBeenCalled();
    expect(deps.onMensaje).toHaveBeenCalledWith(
      "Esta entidad no tiene geometría que mostrar en el mapa.",
    );
  });

  it("la altura se ajusta con el teclado en el asa", () => {
    const { contenedor, tabla } = montar();
    tabla.abrir("a/b");
    const asa = q(contenedor, "[data-tabla-asa]");
    expect(asa.getAttribute("role")).toBe("separator");
    const antes = Number(asa.getAttribute("aria-valuenow"));
    asa.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(Number(asa.getAttribute("aria-valuenow"))).toBe(antes + 24);
    asa.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    asa.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    expect(Number(asa.getAttribute("aria-valuenow"))).toBe(antes - 24);
    expect(q(contenedor, ".catalog-table-panel").style.height).toBe(`${antes - 24}px`);
  });

  it("arrastrar el asa cambia la altura lo que se mueve el puntero, sin saltos", () => {
    const { contenedor, tabla } = montar();
    tabla.abrir("a/b");
    const asa = q(contenedor, "[data-tabla-asa]");
    const antes = Number(asa.getAttribute("aria-valuenow"));
    asa.dispatchEvent(new MouseEvent("pointerdown", { clientY: 300, bubbles: true }));
    asa.dispatchEvent(new MouseEvent("pointermove", { clientY: 299 }));
    expect(Number(asa.getAttribute("aria-valuenow"))).toBe(antes + 1);
    asa.dispatchEvent(new MouseEvent("pointermove", { clientY: 270 }));
    expect(Number(asa.getAttribute("aria-valuenow"))).toBe(antes + 30);
    asa.dispatchEvent(new MouseEvent("pointerup", {}));
  });

  it("el botón de ampliar conmuta la pantalla completa", () => {
    const { contenedor, tabla } = montar();
    tabla.abrir("a/b");
    const boton = q<HTMLButtonElement>(contenedor, "[data-tabla-ampliar]");
    boton.click();
    expect(boton.getAttribute("aria-pressed")).toBe("true");
    expect(
      q(contenedor, ".catalog-table-panel").classList.contains("is-ampliada"),
    ).toBe(true);
    boton.click();
    expect(boton.getAttribute("aria-pressed")).toBe("false");
  });

  it("ofrece ampliar con la misma condición en CSS, móvil apaisado incluido", () => {
    const css = readFileSync(resolve("src/style.css"), "utf8").replace(/\s+/g, " ");

    expect(PANTALLA_AMPLIABLE).toContain("(max-height: 500px) and (pointer: coarse)");
    expect(css).toContain(
      `@media ${PANTALLA_AMPLIABLE} { .catalog-table-expand { display: inline-flex`,
    );
  });

  describe("anchos de columna y texto completo", () => {
    const LARGO = `${"palabra ".repeat(60)}FIN`;
    const DATOS_LARGOS: GeoJSON.GeoJSON = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [0, 0] },
          properties: { nombre: "Uno", nota: LARGO },
        },
      ],
    };

    it("calcula límites de ancho y el texto sin recortar", () => {
      expect(limitarAncho(1)).toBe(ANCHO_COLUMNA_MIN);
      expect(limitarAncho(99999)).toBe(ANCHO_COLUMNA_MAX);
      expect(anchoParaTexto(10)).toBeGreaterThan(ANCHO_COLUMNA_MIN);
      const fila = prepararDatosTabla(DATOS_LARGOS).filas[0]!;
      expect(textoCelda(fila, "nota").length).toBeLessThan(LARGO.length);
      expect(textoCompleto(fila, "nota")).toBe(LARGO);
      expect(textoCompleto(fila, "inexistente")).toBe("");
    });

    it("en pantalla táctil, la columna mínima deja sitio a ordenar y al tirador", () => {
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      expect(limitarAncho(1)).toBe(ANCHO_COLUMNA_MIN_TACTIL);
      expect(ANCHO_COLUMNA_MIN_TACTIL).toBeGreaterThanOrEqual(88);
      vi.unstubAllGlobals();
    });

    it("ajusta el ancho con el teclado, lo restablece y lo ajusta al contenido", () => {
      const { contenedor, tabla } = montar(DATOS_LARGOS);
      tabla.abrir("a/b");
      const asa = q<HTMLElement>(contenedor, '[data-tabla-ancho="nota"]');
      expect(asa.getAttribute("role")).toBe("separator");
      expect(asa.getAttribute("aria-orientation")).toBe("vertical");
      expect(Number(asa.getAttribute("aria-valuenow"))).toBe(ANCHO_COLUMNA_DEFECTO);
      asa.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
      const mas = Number(asa.getAttribute("aria-valuenow"));
      expect(mas).toBeGreaterThan(ANCHO_COLUMNA_DEFECTO);
      expect(q(contenedor, 'col[data-col="nota"]').style.width).toBe(`${mas}px`);
      asa.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
      expect(Number(asa.getAttribute("aria-valuenow"))).toBe(ANCHO_COLUMNA_DEFECTO);
      asa.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
      expect(Number(asa.getAttribute("aria-valuenow"))).toBeGreaterThan(
        ANCHO_COLUMNA_DEFECTO,
      );
      q<HTMLButtonElement>(contenedor, '[data-tabla-anchos="restablecer"]').click();
      expect(
        Number(
          q(contenedor, '[data-tabla-ancho="nota"]').getAttribute("aria-valuenow"),
        ),
      ).toBe(ANCHO_COLUMNA_DEFECTO);
    });

    it("al pulsar una celda muestra el texto completo y Escape lo cierra", () => {
      const { contenedor, tabla } = montar(DATOS_LARGOS);
      tabla.abrir("a/b");
      const celdas = contenedor.querySelectorAll<HTMLElement>("tbody tr td");
      const celdaNota = celdas[celdas.length - 1]!;
      celdaNota.click();
      const tip = q(contenedor, ".catalog-table-tip");
      expect(tip.textContent).toContain("FIN");
      expect(tip.querySelector(".catalog-table-tip-body")?.textContent).toBe(LARGO);
      expect(tip.querySelector("img, a")).toBeNull();
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
      expect(contenedor.querySelector(".catalog-table-tip")).toBeNull();
      expect(tabla.abiertaRef()).toBe("a/b");
    });

    it("Espacio sobre una fila muestra el registro completo y el botón lo cierra", () => {
      const { contenedor, tabla } = montar(DATOS_LARGOS);
      tabla.abrir("a/b");
      const fila = q<HTMLElement>(contenedor, "tbody tr[data-fila]");
      fila.focus();
      fila.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
      const tip = q(contenedor, ".catalog-table-tip");
      expect(tip.querySelectorAll("dt")).toHaveLength(2);
      expect(tip.textContent).toContain(LARGO);
      q<HTMLButtonElement>(tip, "[data-tabla-tip-cerrar]").click();
      expect(contenedor.querySelector(".catalog-table-tip")).toBeNull();
    });
  });
});

describe("tabla con los recursos municipales y entidades sin geometría", () => {
  it.each([
    "movilidad-aparcamiento/bicicletas",
    "red-municipal-de-bibliotecas/bibliotecas-visualizacion",
    "transporte-taxi/paradas-de-taxi-visualizacion",
  ])("%s se muestra como texto, sin elementos de los datos", (ref) => {
    const datos = JSON.parse(
      readFileSync(
        resolve(process.cwd(), `public/data/catalogo/${ref}.geojson`),
        "utf8",
      ),
    ) as GeoJSON.GeoJSON;
    const { contenedor, tabla } = montar(datos);
    tabla.abrir("a/b");
    expect(filasVisibles(contenedor)).toBeGreaterThan(0);
    expect(contenedor.querySelector("tbody :is(img, a, script, br)")).toBeNull();
    contenedor.remove();
  });

  it("lista todas las entidades aunque algunas no tengan geometría", () => {
    const { contenedor, tabla } = montar(
      geojson([
        { p: { a: 1 }, g: punto(-4.78, 37.88) },
        { p: { a: 2 }, g: null },
      ]),
    );
    tabla.abrir("a/b");
    expect(filasVisibles(contenedor)).toBe(2);
    contenedor.remove();
  });
});

describe("tabla de contenedores y papeleras", () => {
  const datos = JSON.parse(
    readFileSync(
      resolve(
        process.cwd(),
        "public/data/catalogo/contenedores-papeleras/contenedores-papeleras-visualizacion.geojson",
      ),
      "utf8",
    ),
  ) as GeoJSON.FeatureCollection<GeoJSON.Geometry | null>;

  it("lista las 5.791 entidades", () => {
    const { contenedor, tabla } = montar(datos as GeoJSON.GeoJSON);
    tabla.abrir("a/b");
    expect(q(contenedor, "[data-tabla-cuenta]").textContent).toContain(
      "5791 de 5791 entidades",
    );
    contenedor.remove();
  });

  it("avisa al ir a una entidad sin geometría", () => {
    const sinGeometria = datos.features.filter((f) => f.geometry === null);
    expect(sinGeometria).toHaveLength(11);
    const { contenedor, tabla, deps } = montar({
      type: "FeatureCollection",
      features: sinGeometria,
    } as GeoJSON.GeoJSON);
    tabla.abrir("a/b");
    q<HTMLButtonElement>(contenedor, '[data-tabla-ir="0"]').click();
    expect(deps.irAEntidad).not.toHaveBeenCalled();
    expect(deps.onMensaje).toHaveBeenCalledWith(
      "Esta entidad no tiene geometría que mostrar en el mapa.",
    );
    contenedor.remove();
  });
});
