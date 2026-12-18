import { Popup, type Map as MapLibreMap, type MapMouseEvent } from "maplibre-gl";
import { buscarRecurso, escaparHtml as escapar, type Catalogo } from "./catalogo-data";
import {
  esPropiedadEstilo,
  refDeIdCapa,
  type CapaCatalogo,
} from "./viewer-catalog-layers";

export const MAX_ENTIDADES_POR_CAPA = 5;
export const MAX_ATRIBUTOS_POR_ENTIDAD = 20;
export const MAX_CARACTERES_VALOR = 200;
const RADIO_CLIC_PX = 5;

export type EntidadConsultada = {
  layer?: { id: string };
  properties?: Record<string, unknown> | null;
};

/** Valor de un atributo ya interpretado: texto, imágenes y enlaces (solo http/https). */
export type ValorAtributo = {
  texto: string;
  imagenes: string[];
  enlaces: { url: string; etiqueta: string }[];
};

export type EntidadAtributos = {
  atributos: { clave: string; valor: ValorAtributo }[];
  atributosOcultos: number;
};

function formatearTextoPlano(texto: string): string {
  return texto.length > MAX_CARACTERES_VALOR
    ? `${texto.slice(0, MAX_CARACTERES_VALOR)}…`
    : texto;
}

function esValorVacio(valor: ValorAtributo): boolean {
  return !valor.texto && valor.imagenes.length === 0 && valor.enlaces.length === 0;
}

const URL_HTTP = /^https?:\/\/\S+$/i;
const URL_IMAGEN =
  /\.(png|jpe?g|gif|webp|svg|avif)(\?\S*)?$|^https?:\/\/lh\d*\.googleusercontent\.com\//i;
const CLAVE_IMAGEN =
  /(^|[_-])(img|image|imagen|foto|photo|media|gx_media_links)([_-]|s|$)/i;
export const MAX_IMAGENES_POR_ATRIBUTO = 3;

function urlSegura(valor: string | null | undefined): string | null {
  const texto = (valor ?? "").trim();
  return URL_HTTP.test(texto) ? texto : null;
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
 * Interpreta un valor: una URL sola se presenta como imagen o enlace; el HTML se
 * reduce a texto plano conservando las imágenes y enlaces http(s). No se inserta
 * HTML ajeno: `DOMParser` no ejecuta scripts ni carga recursos.
 */
export function interpretarValor(clave: string, valor: unknown): ValorAtributo {
  const vacio: ValorAtributo = {
    texto: formatearValor(valor),
    imagenes: [],
    enlaces: [],
  };
  if (typeof valor !== "string") return vacio;
  const texto = desenvolverHtml(valor).trim();
  const directa = urlSegura(texto);
  if (directa) {
    return URL_IMAGEN.test(directa) || CLAVE_IMAGEN.test(clave)
      ? { texto: "", imagenes: [directa], enlaces: [] }
      : { texto: "", imagenes: [], enlaces: [{ url: directa, etiqueta: directa }] };
  }
  const envuelto = texto !== valor.trim();
  if (!/<[a-z][\s\S]*>/i.test(texto) || typeof DOMParser === "undefined") {
    return envuelto
      ? { texto: formatearTextoPlano(texto), imagenes: [], enlaces: [] }
      : vacio;
  }
  const documento = new DOMParser().parseFromString(
    texto.replace(/<br\s*\/?>/gi, "\n"),
    "text/html",
  );
  const imagenes = [
    ...new Set(
      [...documento.querySelectorAll("img")]
        .map((img) => urlSegura(img.getAttribute("src")))
        .filter((url): url is string => url !== null),
    ),
  ].slice(0, MAX_IMAGENES_POR_ATRIBUTO);
  const enlaces: ValorAtributo["enlaces"] = [];
  for (const a of documento.querySelectorAll("a")) {
    const url = urlSegura(a.getAttribute("href"));
    if (url) enlaces.push({ url, etiqueta: a.textContent?.trim() || url });
  }
  const plano = (documento.body.textContent ?? "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
  return {
    texto:
      plano.length > MAX_CARACTERES_VALOR
        ? `${plano.slice(0, MAX_CARACTERES_VALOR)}…`
        : plano,
    imagenes,
    enlaces,
  };
}

export type GrupoAtributos = {
  ref: string;
  nombre: string;
  /** Entidades distintas bajo el clic (puede superar las mostradas). */
  total: number;
  entidades: EntidadAtributos[];
  entidadesOcultas: number;
};

export function formatearValor(valor: unknown): string {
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
  return texto.length > MAX_CARACTERES_VALOR
    ? `${texto.slice(0, MAX_CARACTERES_VALOR)}…`
    : texto;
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
          .slice(0, MAX_ATRIBUTOS_POR_ENTIDAD)
          .map(([k, v]) => ({ clave: k, valor: interpretarValor(k, v) }))
          .filter(({ valor }) => !esValorVacio(valor)),
        atributosOcultos: Math.max(0, propiedades.length - MAX_ATRIBUTOS_POR_ENTIDAD),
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

function renderValor(clave: string, valor: ValorAtributo): string {
  const texto = valor.texto
    ? `<span class="catalog-popup-text">${escapar(valor.texto)}</span>`
    : "";
  const imagenes = valor.imagenes
    .map(
      (url) =>
        `<a class="catalog-popup-media" href="${escapar(url)}" target="_blank" rel="noopener noreferrer"><img src="${escapar(url)}" alt="Imagen de ${escapar(clave)}" loading="lazy" referrerpolicy="no-referrer" /></a>`,
    )
    .join("");
  const enlaces = valor.enlaces
    .map(
      (enlace) =>
        `<a href="${escapar(enlace.url)}" target="_blank" rel="noopener noreferrer">${escapar(enlace.etiqueta.length > 60 ? `${enlace.etiqueta.slice(0, 57)}…` : enlace.etiqueta)}</a>`,
    )
    .join("");
  return `${texto}${imagenes}${enlaces}`;
}

function renderEntidad(entidad: EntidadAtributos, titulo: string | null): string {
  const filas = entidad.atributos
    .map(
      ({ clave, valor }) =>
        `<div><dt>${escapar(clave)}</dt><dd>${renderValor(clave, valor)}</dd></div>`,
    )
    .join("");
  const mas =
    entidad.atributosOcultos > 0
      ? `<p class="catalog-popup-more">y ${entidad.atributosOcultos} atributos más</p>`
      : "";
  const cuerpo =
    entidad.atributos.length > 0
      ? `<dl>${filas}</dl>${mas}`
      : `<p class="catalog-popup-more">Sin atributos.</p>`;
  return `<div class="catalog-popup-entity">${titulo ? `<p class="catalog-popup-entity-title">${escapar(titulo)}</p>` : ""}${cuerpo}</div>`;
}

/** HTML del popup; todo dato del dataset se escapa. La primera sección arranca abierta. */
export function renderPopupAtributos(grupos: GrupoAtributos[]): string {
  const secciones = grupos
    .map((grupo, indice) => {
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
      return `<details class="catalog-popup-layer"${indice === 0 ? " open" : ""}>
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
      if (grupos.length === 0) return false;
      const contenedor = document.createElement("div");
      contenedor.innerHTML = renderPopupAtributos(grupos);
      popup = new Popup({
        offset: 10,
        closeButton: true,
        closeOnClick: false,
        maxWidth: "300px",
        className: "catalog-popup-container",
      })
        .setLngLat(event.lngLat)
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
    },
    cerrar: () => cerrar(),
    sincronizar(capas) {
      if (!popup) return;
      const visibles = new Set(capas.filter((c) => c.visible).map((c) => c.ref));
      if (refsMostradas.some((ref) => !visibles.has(ref))) cerrar();
    },
  };
}
