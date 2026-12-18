import {
  Popup,
  type LngLatLike,
  type Map as MapLibreMap,
  type MapMouseEvent,
} from "maplibre-gl";
import { buscarRecurso, escaparHtml as escapar, type Catalogo } from "./catalogo-data";
import {
  esPropiedadEstilo,
  refDeIdCapa,
  type CapaCatalogo,
} from "./viewer-catalog-layers";

export const MAX_ENTIDADES_POR_CAPA = 5;
export const MAX_CARACTERES_VALOR = 200;
const RADIO_CLIC_PX = 5;

export type EntidadConsultada = {
  layer?: { id: string };
  properties?: Record<string, unknown> | null;
};

export type EntidadAtributos = {
  atributos: [string, string][];
};

function recortar(texto: string, completo = false): string {
  return !completo && texto.length > MAX_CARACTERES_VALOR
    ? `${texto.slice(0, MAX_CARACTERES_VALOR)}…`
    : texto;
}

/**
 * Deshace la envoltura `{"@type": "html", "value": "..."}` que dejan algunas
 * conversiones KML. MapLibre entrega los objetos como JSON; los datos originales
 * pueden traer la forma tipo Python con comillas simples.
 */
function desenvolverHtml(texto: string): string {
  const limpio = texto.trim();
  if (!limpio.startsWith("{")) return texto;
  try {
    const objeto = JSON.parse(limpio) as { "@type"?: unknown; value?: unknown };
    if (objeto["@type"] === "html" && typeof objeto.value === "string") {
      return objeto.value;
    }
  } catch {
    // No es JSON: se prueba la forma con comillas simples.
  }
  const envuelto = /^\{\s*'@type':\s*'html',\s*'value':\s*'([\s\S]*)'\s*\}$/.exec(
    limpio,
  );
  if (!envuelto) return texto;
  return (envuelto[1] ?? "").replace(/\\'/g, "'").replace(/\\n/g, "\n");
}

/**
 * Texto de un atributo. Si el valor es HTML (o su envoltura KML) se reduce a texto
 * plano; las URL y las imágenes se muestran como texto. `DOMParser` no ejecuta
 * scripts ni carga recursos. Devuelve "" si el valor queda vacío.
 */
export function textoAtributo(valor: unknown, completo = false): string {
  if (typeof valor !== "string") return formatearValor(valor, completo);
  const texto = desenvolverHtml(valor).trim();
  const envuelto = texto !== valor.trim();
  if (!/<[a-z][\s\S]*>/i.test(texto) || typeof DOMParser === "undefined") {
    return envuelto ? recortar(texto, completo) : formatearValor(valor, completo);
  }
  const documento = new DOMParser().parseFromString(
    texto.replace(/<br\s*\/?>/gi, "\n"),
    "text/html",
  );
  const plano = (documento.body.textContent ?? "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
  return recortar(plano, completo);
}

export type GrupoAtributos = {
  ref: string;
  nombre: string;
  /** Entidades distintas bajo el clic (puede superar las mostradas). */
  total: number;
  entidades: EntidadAtributos[];
  entidadesOcultas: number;
};

export function formatearValor(valor: unknown, completo = false): string {
  let texto: string;
  if (valor === null || valor === undefined || valor === "") {
    return "—";
  }
  if (typeof valor === "object") {
    try {
      texto = JSON.stringify(valor);
    } catch {
      texto = String(valor);
    }
  } else {
    texto = String(valor);
  }
  return recortar(texto, completo);
}

/**
 * Agrupa las entidades consultadas por capa del catálogo, en el orden de dibujo
 * (la capa superior primero). Ignora capas ocultas o ya retiradas y elimina los
 * fragmentos duplicados de una misma entidad cortada por teselas.
 */
export function agruparAtributos(
  entidades: EntidadConsultada[],
  capas: CapaCatalogo[],
  catalogo: Catalogo,
): GrupoAtributos[] {
  const grupos: GrupoAtributos[] = [];
  for (const capa of capas) {
    if (!capa.visible) continue;
    const encontrado = buscarRecurso(catalogo, capa.ref);
    if (!encontrado) continue;
    const vistas = new Set<string>();
    const unicas: EntidadAtributos[] = [];
    for (const entidad of entidades) {
      if (refDeIdCapa(entidad.layer?.id ?? "") !== capa.ref) continue;
      // Las propiedades de estilo KML (`fill`, `stroke`…) se usan en el mapa, no se listan.
      const propiedades = Object.entries(entidad.properties ?? {}).filter(
        ([k]) => !esPropiedadEstilo(k),
      );
      const clave = JSON.stringify(propiedades);
      if (vistas.has(clave)) continue;
      vistas.add(clave);
      unicas.push({
        atributos: propiedades
          .map(([k, v]): [string, string] => [k, textoAtributo(v)])
          .filter(([, v]) => v !== ""),
      });
    }
    if (unicas.length === 0) continue;
    grupos.push({
      ref: capa.ref,
      nombre: encontrado.recurso.nombre,
      total: unicas.length,
      entidades: unicas.slice(0, MAX_ENTIDADES_POR_CAPA),
      entidadesOcultas: Math.max(0, unicas.length - MAX_ENTIDADES_POR_CAPA),
    });
  }
  return grupos;
}

function renderEntidad(entidad: EntidadAtributos, titulo: string | null): string {
  const filas = entidad.atributos
    .map(([k, v]) => `<div><dt>${escapar(k)}</dt><dd>${escapar(v)}</dd></div>`)
    .join("");
  const cuerpo =
    entidad.atributos.length > 0
      ? `<dl>${filas}</dl>`
      : `<p class="catalog-popup-more">Sin atributos.</p>`;
  return `<div class="catalog-popup-entity">${titulo ? `<p class="catalog-popup-entity-title">${escapar(titulo)}</p>` : ""}${cuerpo}</div>`;
}

/** HTML del popup; todo dato del dataset se escapa. Con una sola capa su sección arranca abierta; con varias, todas plegadas. */
export function renderPopupAtributos(grupos: GrupoAtributos[]): string {
  const secciones = grupos
    .map((grupo) => {
      const cuenta = `${grupo.total} ${grupo.total === 1 ? "entidad" : "entidades"}`;
      const entidades = grupo.entidades
        .map((entidad, i) =>
          renderEntidad(entidad, grupo.total > 1 ? `Entidad ${i + 1}` : null),
        )
        .join("");
      const mas =
        grupo.entidadesOcultas > 0
          ? `<p class="catalog-popup-more">y ${grupo.entidadesOcultas} más</p>`
          : "";
      return `<details class="catalog-popup-layer"${grupos.length === 1 ? " open" : ""}>
        <summary><span class="catalog-popup-layer-name">${escapar(grupo.nombre)}</span><span class="catalog-popup-layer-count">${cuenta}</span></summary>
        ${entidades}${mas}
      </details>`;
    })
    .join("");
  return `<div class="catalog-popup" role="group" aria-label="Atributos de las capas en el punto seleccionado">${secciones}</div>`;
}

export function mensajePopup(grupos: GrupoAtributos[]): string {
  const capas = grupos.length;
  return `Atributos de ${capas} ${capas === 1 ? "capa" : "capas"} en el punto seleccionado.`;
}

export type PopupCatalogo = {
  /** Gestiona un clic en el mapa. Devuelve `true` si abrió el popup. */
  alClic: (event: Pick<MapMouseEvent, "point" | "lngLat">) => boolean;
  cerrar: () => void;
  /** Abre el popup con los atributos de una entidad concreta (p. ej. desde la tabla). */
  mostrarEntidad: (
    ref: string,
    propiedades: Record<string, unknown>,
    lngLat: [number, number],
  ) => boolean;
  /** Cierra el popup si alguna capa mostrada se ocultó o se quitó. */
  sincronizar: (capas: CapaCatalogo[]) => void;
};

type OpcionesPopup = {
  obtenerCapas: () => CapaCatalogo[];
  idsCapasMapa: () => string[];
  onMensaje: (mensaje: string) => void;
};

export function crearPopupCatalogo(
  map: MapLibreMap,
  catalogo: Catalogo,
  opciones: OpcionesPopup,
): PopupCatalogo {
  let popup: Popup | null = null;
  let refsMostradas: string[] = [];

  const alTeclado = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !popup) return;
    event.stopImmediatePropagation();
    cerrar(true);
  };

  function cerrar(devolverFoco = false): void {
    const actual = popup;
    popup = null;
    refsMostradas = [];
    document.removeEventListener("keydown", alTeclado, true);
    if (actual) {
      actual.remove();
      if (devolverFoco) map.getCanvas().focus();
    }
  }

  function abrirGrupos(
    grupos: GrupoAtributos[],
    lngLat: LngLatLike,
    anchor?: "bottom",
  ): boolean {
    if (grupos.length === 0) return false;
    const contenedor = document.createElement("div");
    contenedor.innerHTML = renderPopupAtributos(grupos);
    popup = new Popup({
      offset: 10,
      ...(anchor ? { anchor } : {}),
      closeButton: true,
      closeOnClick: false,
      maxWidth: "300px",
      className: "catalog-popup-container",
    })
      .setLngLat(lngLat)
      .setDOMContent(contenedor)
      .addTo(map);
    refsMostradas = grupos.map((grupo) => grupo.ref);
    const propio = popup;
    propio.on("close", () => {
      if (popup === propio) cerrar();
    });
    document.addEventListener("keydown", alTeclado, true);
    opciones.onMensaje(mensajePopup(grupos));
    return true;
  }

  return {
    alClic(event) {
      const ids = opciones.idsCapasMapa();
      if (ids.length === 0) {
        cerrar();
        return false;
      }
      const { x, y } = event.point;
      const entidades = map.queryRenderedFeatures(
        [
          [x - RADIO_CLIC_PX, y - RADIO_CLIC_PX],
          [x + RADIO_CLIC_PX, y + RADIO_CLIC_PX],
        ],
        { layers: ids },
      );
      const grupos = agruparAtributos(entidades, opciones.obtenerCapas(), catalogo);
      cerrar();
      return abrirGrupos(grupos, event.lngLat);
    },
    mostrarEntidad(ref, propiedades, lngLat) {
      const grupos = agruparAtributos(
        [{ layer: { id: `catalogo:${ref}:fill` }, properties: propiedades }],
        opciones.obtenerCapas(),
        catalogo,
      );
      cerrar();
      // Hacia arriba: debajo del punto queda la tabla de atributos.
      return abrirGrupos(grupos, lngLat, "bottom");
    },
    cerrar: () => cerrar(),
    sincronizar(capas) {
      if (!popup) return;
      const visibles = new Set(capas.filter((c) => c.visible).map((c) => c.ref));
      if (refsMostradas.some((ref) => !visibles.has(ref))) cerrar();
    },
  };
}
