import {
  LngLatBounds,
  Popup,
  type GeoJSONSource,
  type Map as MapLibreMap,
} from "maplibre-gl";
import { CATASTRO_SEARCH_URL, cadastralParcelUrl } from "./catastro";
import { ajustarAlBbox, puntoEnBbox, type Bbox } from "./viewer-apps";
import { devolverFocoAlCerrar, encajarPopup } from "./viewer-popup";
import {
  cartoTypeLabel,
  isCadastralReference,
  isCoordinateInput,
  parseCoordinates,
  resolveCartoCandidate,
  reverseGeocode,
  searchCartoCiudad,
  type GeoCandidate,
  type GeoSearchResult,
} from "./geosearch";

const SOURCE_ID = "geosearch-selection";
const RESULT_LAYER_IDS = [
  "geosearch-fill",
  "geosearch-line",
  "geosearch-point",
] as const;
const LAYER_IDS = [...RESULT_LAYER_IDS, "geosearch-query"] as const;

const POPUP_HOVER_CLOSE_DELAY = 260;

export type PopupHoverControl = {
  /** Cancela un cierre pendiente, por ejemplo al entrar en el popup. */
  cancel: () => void;
  /** Programa el cierre para que dé tiempo a llegar a los botones. */
  schedule: () => void;
};

/**
 * Evita que el popup de hover desaparezca al mover el puntero desde el punto
 * del mapa hasta sus acciones. El cierre se difiere y se cancela si el puntero
 * entra en el popup o vuelve al punto.
 */
export function createPopupHoverControl(
  close: () => void,
  delayMs: number = POPUP_HOVER_CLOSE_DELAY,
): PopupHoverControl {
  let timer: number | null = null;
  const cancel = (): void => {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  };
  const schedule = (): void => {
    cancel();
    timer = window.setTimeout(() => {
      timer = null;
      close();
    }, delayMs);
  };
  return { cancel, schedule };
}

export const COPY_ICON =
  '<svg class="viewer-search-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15V6a2 2 0 0 1 2-2h9"></path></svg>';

export const CATASTRO_ICON =
  '<svg class="viewer-search-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21h16M6 21V9l6-4 6 4v12"></path><path d="M10 21v-6h4v6"></path></svg>';

export type PopupRow = {
  label: string;
  value: string;
};

export type ViewerSearchController = {
  close: () => void;
  closePopup: () => void;
  setView: (view: "2d" | "3d") => void;
  /** Vuelve a mirar si el resultado vigente tiene ficha de edificio. */
  actualizarFicha: () => void;
};

export type ViewerSearchOptions = {
  onOpen?: () => void;
  initialView?: "2d" | "3d";
  /** Notifica la selección vigente, o `null` al limpiarla, para el resaltado 3D. */
  onResultChange?: (result: GeoSearchResult | null) => void;
  /** Zona [oeste, sur, este, norte] fuera de la cual no se localizan resultados. */
  cobertura?: Bbox;
  /** Aviso cuando un resultado queda fuera de la cobertura. */
  onFueraDeCobertura?: (mensaje: string) => void;
  /** Gemelo urbano: ofrece la ficha del edificio que coincide con el resultado. */
  fichaEdificio?: {
    /** Identificador del edificio publicado con esos 14 caracteres, si lo hay. */
    buscar: (referencia: string) => string | null;
    abrir: (buildingId: string, control: HTMLElement) => void;
  };
};

export function candidateSourceForQuery(query: string): "text" | "cadastral" {
  return isCadastralReference(query) ? "cadastral" : "text";
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

function emptyCollection(): GeoJSON.FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function geometryBounds(geometry: GeoJSON.Geometry): LngLatBounds | null {
  const bounds = new LngLatBounds();
  const visit = (value: unknown): void => {
    if (!Array.isArray(value)) return;
    if (
      value.length >= 2 &&
      typeof value[0] === "number" &&
      typeof value[1] === "number"
    ) {
      bounds.extend([value[0], value[1]]);
      return;
    }
    for (const child of value) visit(child);
  };
  if (geometry.type === "GeometryCollection") {
    for (const child of geometry.geometries) visit(child);
  } else {
    visit(geometry.coordinates);
  }
  return bounds.isEmpty() ? null : bounds;
}

function resultFeatures(result: GeoSearchResult): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  if (result.geometry) {
    features.push({
      type: "Feature",
      properties: { role: "result" },
      geometry: result.geometry,
    });
  } else if (result.coordinate) {
    features.push({
      type: "Feature",
      properties: { role: "result" },
      geometry: {
        type: "Point",
        coordinates: [result.coordinate.longitude, result.coordinate.latitude],
      },
    });
  }
  if (result.queryCoordinate) {
    features.push({
      type: "Feature",
      properties: { role: "query" },
      geometry: {
        type: "Point",
        coordinates: [
          result.queryCoordinate.longitude,
          result.queryCoordinate.latitude,
        ],
      },
    });
  }
  return { type: "FeatureCollection", features };
}

function ensureMapLayers(map: MapLibreMap): void {
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, { type: "geojson", data: emptyCollection() });
  }
  if (!map.getLayer(LAYER_IDS[0])) {
    map.addLayer({
      id: LAYER_IDS[0],
      type: "fill",
      source: SOURCE_ID,
      filter: [
        "all",
        ["==", ["geometry-type"], "Polygon"],
        ["!=", ["get", "role"], "query"],
      ],
      paint: { "fill-color": "#0b7a4b", "fill-opacity": 0.16 },
    });
  }
  if (!map.getLayer(LAYER_IDS[1])) {
    map.addLayer({
      id: LAYER_IDS[1],
      type: "line",
      source: SOURCE_ID,
      filter: ["!=", ["get", "role"], "query"],
      paint: { "line-color": "#0b7a4b", "line-width": 3 },
    });
  }
  if (!map.getLayer(LAYER_IDS[2])) {
    map.addLayer({
      id: LAYER_IDS[2],
      type: "circle",
      source: SOURCE_ID,
      filter: [
        "all",
        ["==", ["geometry-type"], "Point"],
        ["!=", ["get", "role"], "query"],
      ],
      paint: {
        "circle-radius": 7,
        "circle-color": "#0b7a4b",
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
    });
  }
  if (!map.getLayer(LAYER_IDS[3])) {
    map.addLayer({
      id: LAYER_IDS[3],
      type: "circle",
      source: SOURCE_ID,
      filter: ["==", ["get", "role"], "query"],
      paint: {
        "circle-radius": 6,
        "circle-color": "#ffffff",
        "circle-stroke-color": "#075e39",
        "circle-stroke-width": 3,
      },
    });
  }
}

function puntoDeResultado(result: GeoSearchResult): [number, number] | null {
  if (result.queryCoordinate) {
    return [result.queryCoordinate.longitude, result.queryCoordinate.latitude];
  }
  if (result.coordinate) {
    return [result.coordinate.longitude, result.coordinate.latitude];
  }
  if (result.geometry) {
    const center = geometryBounds(result.geometry)?.getCenter();
    return center ? [center.lng, center.lat] : null;
  }
  return null;
}

function updateMap(map: MapLibreMap, result: GeoSearchResult | null): void {
  if (!map.isStyleLoaded()) return;
  ensureMapLayers(map);
  const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
  source?.setData(result ? resultFeatures(result) : emptyCollection());
  if (!result) return;

  if (result.geometry) {
    const bounds = geometryBounds(result.geometry);
    if (bounds) {
      if (bounds.getNorthEast().distanceTo(bounds.getSouthWest()) < 20) {
        map.easeTo({ center: bounds.getCenter(), zoom: Math.max(map.getZoom(), 16) });
      } else {
        map.fitBounds(bounds, {
          padding: { top: 100, right: 40, bottom: 60, left: 40 },
          maxZoom: 17,
          duration: 650,
        });
      }
    }
  } else if (result.coordinate) {
    map.easeTo({
      center: [result.coordinate.longitude, result.coordinate.latitude],
      zoom: Math.max(map.getZoom(), 16),
    });
  }
  if (result.queryCoordinate) {
    map.easeTo({
      center: [result.queryCoordinate.longitude, result.queryCoordinate.latitude],
      zoom: Math.max(map.getZoom(), 16),
    });
  }
}

function formatCoordinate(value: number): string {
  return value.toFixed(6).replace(".", ",");
}

function propertyValue(result: GeoSearchResult, keys: string[]): string {
  const properties = result.properties;
  if (!properties) return "";
  for (const key of keys) {
    const value = properties[key];
    if (value?.trim()) return value.trim();
  }
  return "";
}

/** Pares etiqueta/valor que alimentan el popup del resultado seleccionado. */
export function resultPopupRows(result: GeoSearchResult): PopupRow[] {
  const rows: PopupRow[] = [];
  const seenValues = new Set<string>();
  const add = (label: string, value: string | undefined): void => {
    const trimmed = value?.trim();
    if (!trimmed) return;
    const key = trimmed.toLocaleLowerCase("es");
    if (seenValues.has(key)) return;
    seenValues.add(key);
    rows.push({ label, value: trimmed });
  };

  const address = propertyValue(result, ["address", "label"]);
  if (address.toLocaleLowerCase("es") !== result.label.toLocaleLowerCase("es")) {
    add("Dirección", address);
  }
  add("Municipio", propertyValue(result, ["muni", "municipio", "municipality"]));
  add("Provincia", propertyValue(result, ["province", "provincia"]));
  add("Código postal", propertyValue(result, ["postalCode", "codigoPostal", "cp"]));
  add("Número", propertyValue(result, ["portalNumber", "portal", "numeroPortal"]));
  add("Tipo de vía", propertyValue(result, ["tip_via", "tipoVia"]));

  if (result.cadastralReference && isCadastralReference(result.cadastralReference)) {
    add("Referencia catastral", result.cadastralReference.toUpperCase());
  }
  if (result.type.toLocaleLowerCase("es") === "refcatastral") {
    const associated = propertyValue(result, ["refCatastral", "refcatastral"]);
    if (!isCadastralReference(associated)) add("Dirección asociada", associated);
  }
  if (result.coordinate) {
    add(
      "Coordenadas",
      `${formatCoordinate(result.coordinate.longitude)}, ${formatCoordinate(
        result.coordinate.latitude,
      )}`,
    );
  }
  return rows;
}

function cadastralReferenceOf(result: GeoSearchResult): string {
  const reference = result.cadastralReference?.trim();
  return reference && isCadastralReference(reference) ? reference.toUpperCase() : "";
}

/** Texto plano del resultado para copiar al portapapeles. */
export function resultCopyText(result: GeoSearchResult): string {
  const lines = [result.label];
  const typeLabel = cartoTypeLabel(result.type);
  if (typeLabel) lines.push(typeLabel);
  for (const row of resultPopupRows(result)) {
    lines.push(`${row.label}: ${row.value}`);
  }
  return lines.join("\n");
}

/** Copia texto con Clipboard API y recurre a `execCommand` si no está disponible. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Se intenta la alternativa clásica.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied =
      typeof document.execCommand === "function" && document.execCommand("copy");
    area.remove();
    return copied;
  } catch {
    return false;
  }
}

function setCopyFeedback(
  button: HTMLButtonElement,
  live: HTMLElement | null,
  ok: boolean,
): void {
  const message = ok
    ? "Datos copiados al portapapeles."
    : "No se han podido copiar los datos.";
  if (live) live.textContent = message;
  button.dataset.copyState = ok ? "copied" : "error";
  button.setAttribute(
    "aria-label",
    ok ? "Datos copiados" : "No se han podido copiar los datos",
  );
  button.title = ok ? "Datos copiados" : "No se han podido copiar los datos";
  const label = button.querySelector<HTMLElement>("[data-copy-label]");
  if (label) label.textContent = ok ? "Copiado" : "Error";
  window.setTimeout(() => {
    delete button.dataset.copyState;
    button.setAttribute("aria-label", "Copiar datos del resultado");
    button.title = "Copiar datos del resultado";
    if (label) label.textContent = "Copiar";
    if (live) live.textContent = "";
  }, 2200);
}

const CATASTRO_PARCEL_LABEL =
  "Abrir la parcela y sus inmuebles en la Sede Electrónica del Catastro";

/** Aplica al enlace la referencia de parcela del resultado, si existe. */
function applyCadastralLink(link: HTMLAnchorElement, result: GeoSearchResult): void {
  const reference = cadastralReferenceOf(result);
  if (!reference) {
    link.hidden = true;
    link.href = CATASTRO_SEARCH_URL;
    link.setAttribute("aria-label", "Buscar en la Sede Electrónica del Catastro");
    link.title = "Buscar en la Sede Electrónica del Catastro";
    return;
  }
  link.hidden = false;
  link.href = cadastralParcelUrl(reference);
  link.setAttribute("aria-label", CATASTRO_PARCEL_LABEL);
  link.title = CATASTRO_PARCEL_LABEL;
}

export type ResultPopupParts = {
  element: HTMLElement;
  copyButton: HTMLButtonElement;
  catastroLink: HTMLAnchorElement;
  feedback: HTMLElement;
};

/** Construye el contenido del popup; se exporta para probar sus acciones. */
export function createResultPopupContent(result: GeoSearchResult): ResultPopupParts {
  const container = document.createElement("div");
  container.className = "viewer-search-popup-body";

  const title = document.createElement("p");
  title.className = "viewer-search-popup-title";
  title.textContent = result.label;
  container.append(title);

  const typeLabel = cartoTypeLabel(result.type);
  if (typeLabel) {
    const type = document.createElement("p");
    type.className = "viewer-search-popup-type";
    type.textContent = typeLabel;
    container.append(type);
  }

  const rows = resultPopupRows(result);
  if (rows.length > 0) {
    const list = document.createElement("dl");
    list.className = "viewer-search-popup-rows";
    for (const row of rows) {
      const term = document.createElement("dt");
      term.textContent = row.label;
      const description = document.createElement("dd");
      description.textContent = row.value;
      list.append(term, description);
    }
    container.append(list);
  }

  const actions = document.createElement("div");
  actions.className = "viewer-search-popup-actions";

  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.className = "viewer-search-popup-action";
  copyButton.innerHTML = `${COPY_ICON}<span data-copy-label>Copiar</span>`;
  copyButton.setAttribute("aria-label", "Copiar datos del resultado");
  copyButton.title = "Copiar datos del resultado";

  const catastroLink = document.createElement("a");
  catastroLink.className = "viewer-search-popup-action viewer-search-catastro";
  catastroLink.target = "_blank";
  catastroLink.rel = "noopener noreferrer";
  catastroLink.innerHTML = `${CATASTRO_ICON}<span>Catastro</span>`;
  applyCadastralLink(catastroLink, result);

  const feedback = document.createElement("p");
  feedback.className = "visually-hidden";
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");

  actions.append(copyButton, catastroLink, feedback);
  container.append(actions);
  return { element: container, copyButton, catastroLink, feedback };
}

export function setupViewerSearch(
  root: HTMLElement,
  map: MapLibreMap,
  options: ViewerSearchOptions = {},
): ViewerSearchController {
  const toggle = root.querySelector<HTMLButtonElement>("#viewer-search-toggle");
  const panel = root.querySelector<HTMLElement>("#viewer-search-panel");
  const panelClose = root.querySelector<HTMLButtonElement>(
    "#viewer-search-panel-close",
  );
  const helpToggle = root.querySelector<HTMLButtonElement>(
    "#viewer-search-help-toggle",
  );
  const help = root.querySelector<HTMLElement>("#viewer-search-help");
  const input = root.querySelector<HTMLInputElement>("#viewer-search-input");
  const list = root.querySelector<HTMLElement>("#viewer-search-results");
  const status = root.querySelector<HTMLElement>("#viewer-search-status");
  const clear = root.querySelector<HTMLButtonElement>("#viewer-search-clear");
  const resultCard = root.querySelector<HTMLElement>("#viewer-search-selected");
  const resultOpen = root.querySelector<HTMLButtonElement>(
    "#viewer-search-selected-open",
  );
  const resultTitle = root.querySelector<HTMLElement>("#viewer-search-selected-title");
  const resultDetail = root.querySelector<HTMLElement>(
    "#viewer-search-selected-detail",
  );
  const resultClear = root.querySelector<HTMLButtonElement>(
    "#viewer-search-result-clear",
  );
  const resultCopy = root.querySelector<HTMLButtonElement>(
    "#viewer-search-selected-copy-action",
  );
  const resultCatastro = root.querySelector<HTMLAnchorElement>(
    "#viewer-search-selected-catastro",
  );
  const resultFeedback = root.querySelector<HTMLElement>(
    "#viewer-search-selected-feedback",
  );
  if (
    !input ||
    !list ||
    !status ||
    !clear ||
    !resultCard ||
    !resultTitle ||
    !resultDetail ||
    !resultClear
  ) {
    return {
      close: () => {},
      closePopup: () => {},
      setView: () => {},
      actualizarFicha: () => {},
    };
  }

  let candidates: GeoCandidate[] = [];
  /** Texto con el que se obtuvieron `candidates`; si el campo cambia, ya no son válidos. */
  let candidatesQuery = "";
  let activeIndex = -1;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let selected: GeoSearchResult | null = null;
  let popup: Popup | null = null;
  const popupHover = createPopupHoverControl(() => {
    popup?.remove();
    popup = null;
  });
  let activeView: "2d" | "3d" = options.initialView ?? "2d";
  let mapInteractionsBound = false;

  const closeList = (): void => {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };

  const cancelPopupClose = popupHover.cancel;
  const schedulePopupClose = popupHover.schedule;

  const closePopup = (): void => {
    cancelPopupClose();
    popup?.remove();
    popup = null;
  };

  /**
   * En una aplicación con cobertura, un resultado fuera de ella no se marca:
   * se anuncia y la cámara va al punto de la cobertura más próximo.
   */
  const fueraDeCobertura = (result: GeoSearchResult): boolean => {
    const cobertura = options.cobertura;
    const punto = puntoDeResultado(result);
    if (!cobertura || !punto || puntoEnBbox(punto, cobertura)) {
      return false;
    }
    const mensaje = `«${result.label}» queda fuera de la zona 3D disponible. Se muestra el punto más cercano de la cobertura.`;
    clearSelection();
    map.easeTo({ center: ajustarAlBbox(punto, cobertura), duration: 650 });
    status.textContent = mensaje;
    options.onFueraDeCobertura?.(mensaje);
    cerrarTrasResultado();
    return true;
  };

  let fichaButton: HTMLButtonElement | null = null;
  const actualizarFicha = (): void => {
    const ficha = options.fichaEdificio;
    if (!ficha) return;
    const referencia = selected ? cadastralReferenceOf(selected) : "";
    const edificio = referencia ? ficha.buscar(referencia.slice(0, 14)) : null;
    if (!edificio) {
      fichaButton?.remove();
      fichaButton = null;
      return;
    }
    if (!fichaButton) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "viewer-search-ficha";
      button.textContent = "Ver ficha del edificio";
      button.addEventListener("click", () =>
        ficha.abrir(button.dataset.edificio!, button),
      );
      resultCard.append(button);
      fichaButton = button;
    }
    fichaButton.dataset.edificio = edificio;
  };

  const setSelected = (result: GeoSearchResult | null): void => {
    selected = result;
    actualizarFicha();
    options.onResultChange?.(result);
  };

  const measurementActive = (): boolean =>
    root.querySelector('[data-measure-mode][aria-pressed="true"]') !== null;

  const openPopup = (encajar = false): void => {
    if (!selected || activeView === "3d" || measurementActive()) return;
    const result = selected;
    if (!result.coordinate) return;
    const { longitude, latitude } = result.coordinate;
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return;
    if (longitude === 0 && latitude === 0) return;
    closePopup();
    const parts = createResultPopupContent(result);
    const nextPopup = new Popup({
      offset: 14,
      closeButton: true,
      maxWidth: "320px",
      className: "viewer-search-popup",
    })
      .setLngLat([longitude, latitude])
      .setDOMContent(parts.element)
      .addTo(map);
    popup = nextPopup;
    devolverFocoAlCerrar(map, nextPopup);
    if (encajar) encajarPopup(map, nextPopup);
    const popupElement = nextPopup.getElement();
    popupElement.addEventListener("mouseenter", cancelPopupClose);
    popupElement.addEventListener("mouseleave", schedulePopupClose);
    parts.copyButton.addEventListener("click", async () => {
      const ok = await copyToClipboard(resultCopyText(result));
      setCopyFeedback(parts.copyButton, parts.feedback, ok);
    });
  };

  const closeHelp = (returnFocus = false): void => {
    if (!help || !helpToggle) return;
    help.hidden = true;
    helpToggle.setAttribute("aria-expanded", "false");
    if (returnFocus) helpToggle.focus();
  };

  const closePanel = (returnFocus = false): void => {
    if (panel) panel.hidden = true;
    toggle?.setAttribute("aria-expanded", "false");
    closeList();
    closeHelp();
    closePopup();
    if (returnFocus) toggle?.focus();
  };

  /**
   * El panel se oculta con el foco dentro, o ya perdido al ocultarse la lista: vuelve al
   * botón del buscador. Si el foco se movió a otro control mientras tanto, no se toca.
   */
  const cerrarTrasResultado = (): void => {
    const activo = document.activeElement;
    closePanel(!activo || activo === document.body || Boolean(panel?.contains(activo)));
  };

  const openPanel = (focus = true): void => {
    options.onOpen?.();
    if (panel) panel.hidden = false;
    toggle?.setAttribute("aria-expanded", "true");
    if (focus) input.focus();
  };

  const clearSelection = (): void => {
    setSelected(null);
    resultCard.hidden = true;
    if (resultCatastro) {
      resultCatastro.hidden = true;
      resultCatastro.href = CATASTRO_SEARCH_URL;
    }
    closePopup();
    updateMap(map, null);
  };

  const renderCandidates = (items: GeoCandidate[]): void => {
    candidates = items;
    activeIndex = -1;
    list.innerHTML = items
      .map(
        (candidate, index) => `
      <li role="presentation">
        <button type="button" class="viewer-search-option" role="option" id="viewer-search-option-${index}" aria-selected="false" data-index="${index}">
          <span class="viewer-search-option-icon" aria-hidden="true">⌖</span>
          <span class="viewer-search-option-copy">
            <span class="viewer-search-option-title">${escapeHtml(candidate.label)}</span>
            <span class="viewer-search-option-detail">${escapeHtml(
              candidate.meta || candidate.detail || cartoTypeLabel(candidate.type),
            )}</span>
          </span>
        </button>
      </li>`,
      )
      .join("");
    list.hidden = items.length === 0;
    input.setAttribute("aria-expanded", String(items.length > 0));
    if (items.length === 0)
      status.textContent = "No se han encontrado resultados verificables en Córdoba.";
  };

  const chooseCandidate = async (candidate: GeoCandidate): Promise<void> => {
    controller?.abort();
    controller = new AbortController();
    // La sugerencia desaparece al cerrar la lista: el foco pasa al campo, que sigue visible.
    if (list.contains(document.activeElement)) input.focus();
    closeList();
    const query = input.value.trim();
    const source = candidateSourceForQuery(query);
    input.value = candidate.label;
    status.textContent = "Resolviendo el resultado…";
    try {
      const result = await resolveCartoCandidate(
        candidate,
        source,
        controller.signal,
        source === "cadastral" ? query : undefined,
      );
      if (fueraDeCobertura(result)) return;
      resultTitle.textContent = result.label;
      resultDetail.textContent = result.meta || result.detail;
      resultCard.hidden = false;
      if (resultCatastro) {
        applyCadastralLink(resultCatastro, result);
      }
      updateMap(map, result);
      setSelected(result);
      status.textContent = "Resultado localizado en el visor.";
      cerrarTrasResultado();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      status.textContent =
        error instanceof Error
          ? error.message
          : "No se ha podido resolver el resultado.";
    }
  };

  /** Con `elegirUnico`, una única sugerencia se localiza sin otra pulsación. */
  const runQuery = async (query: string, elegirUnico = false): Promise<void> => {
    controller?.abort();
    controller = new AbortController();
    status.textContent = "Buscando en CartoCiudad…";
    try {
      const items = await searchCartoCiudad(query, controller.signal);
      candidatesQuery = query;
      renderCandidates(items);
      const unico = items.length === 1 ? items[0] : undefined;
      if (elegirUnico && unico) {
        void chooseCandidate(unico);
        return;
      }
      if (items.length > 0)
        status.textContent = `${items.length} sugerencias disponibles.`;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      closeList();
      status.textContent =
        error instanceof Error
          ? `${error.message} Comprueba la conexión o inténtalo de nuevo.`
          : "No se ha podido consultar CartoCiudad.";
    }
  };

  const runReverse = async (coordinate: {
    longitude: number;
    latitude: number;
  }): Promise<void> => {
    controller?.abort();
    controller = new AbortController();
    closeList();
    status.textContent = "Localizando la dirección más próxima…";
    try {
      const result = await reverseGeocode(coordinate, controller.signal);
      if (fueraDeCobertura(result)) return;
      resultTitle.textContent = result.label;
      resultDetail.textContent = `${
        result.meta || result.detail
      } · Dirección aproximada al punto consultado`;
      resultCard.hidden = false;
      if (resultCatastro) {
        applyCadastralLink(resultCatastro, result);
      }
      updateMap(map, result);
      setSelected(result);
      status.textContent = "Geocodificación inversa completada.";
      cerrarTrasResultado();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      status.textContent =
        error instanceof Error
          ? error.message
          : "No se ha podido localizar la coordenada.";
    }
  };

  input.addEventListener("input", () => {
    clearSelection();
    const query = input.value.trim();
    if (timer) clearTimeout(timer);
    controller?.abort();
    if (isCoordinateInput(query)) {
      closeList();
      status.textContent = parseCoordinates(query)
        ? "Pulsa Enter para localizar estas coordenadas."
        : "";
      return;
    }
    if (query.length < 3) {
      closeList();
      status.textContent = query ? "Escribe al menos tres caracteres." : "";
      return;
    }
    timer = setTimeout(() => void runQuery(query), 300);
  });

  /** Intro con un texto que aún no tiene una sugerencia elegida. */
  const buscarAhora = (query: string): void => {
    if (query.length < 3) {
      status.textContent = query
        ? "Escribe al menos tres caracteres."
        : "Escribe una dirección, un lugar, una referencia catastral o unas coordenadas.";
      return;
    }
    if (query === candidatesQuery && candidates.length > 1) {
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
      status.textContent = `${candidates.length} sugerencias disponibles. Elige una con las flechas arriba y abajo.`;
      return;
    }
    void runQuery(query, true);
  };

  // Sin esto, el envío implícito del formulario recarga la página y pierde el estado del visor.
  input.form?.addEventListener("submit", (event) => event.preventDefault());

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" && candidates.length > 0) {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % candidates.length;
      list
        .querySelectorAll<HTMLButtonElement>("[role=option]")
        .forEach((option, index) => {
          option.setAttribute("aria-selected", String(index === activeIndex));
        });
      input.setAttribute(
        "aria-activedescendant",
        `viewer-search-option-${activeIndex}`,
      );
    } else if (event.key === "ArrowUp" && candidates.length > 0) {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + candidates.length) % candidates.length;
      list
        .querySelectorAll<HTMLButtonElement>("[role=option]")
        .forEach((option, index) => {
          option.setAttribute("aria-selected", String(index === activeIndex));
        });
      input.setAttribute(
        "aria-activedescendant",
        `viewer-search-option-${activeIndex}`,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (timer) clearTimeout(timer);
      const query = input.value.trim();
      const vigentes = query === candidatesQuery;
      const coordinate = parseCoordinates(query);
      if (coordinate) {
        void runReverse(coordinate);
      } else if (isCoordinateInput(query)) {
        closeList();
        status.textContent =
          "Formato o rango de coordenadas no válido. Usa longitud, latitud (EPSG:4326) o X (Este), Y (Norte) (EPSG:25830), separados por coma o espacio. No inviertas el orden de los ejes.";
      } else if (vigentes && activeIndex >= 0 && candidates[activeIndex]) {
        void chooseCandidate(candidates[activeIndex]);
      } else if (vigentes && candidates.length === 1) {
        void chooseCandidate(candidates[0]);
      } else {
        buscarAhora(query);
      }
    } else if (event.key === "Escape") {
      if (!list.hidden) {
        closeList();
      } else if (help && !help.hidden) {
        closeHelp(true);
      } else {
        closePanel(true);
      }
    }
  });

  list.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>("[data-index]");
    const index = Number(button?.dataset.index);
    if (button && Number.isInteger(index) && candidates[index])
      void chooseCandidate(candidates[index]);
  });

  clear.addEventListener("click", () => {
    if (timer) clearTimeout(timer);
    controller?.abort();
    input.value = "";
    candidates = [];
    list.replaceChildren();
    closeList();
    clearSelection();
    status.textContent = "";
    input.focus();
  });

  resultClear.addEventListener("click", () => {
    clearSelection();
    status.textContent = "Selección eliminada.";
    toggle?.focus();
  });

  resultCopy?.addEventListener("click", async () => {
    if (!selected) return;
    const ok = await copyToClipboard(resultCopyText(selected));
    setCopyFeedback(resultCopy, resultFeedback, ok);
  });

  toggle?.addEventListener("click", () => {
    if (panel && !panel.hidden) {
      closePanel(true);
    } else {
      openPanel();
    }
  });

  panelClose?.addEventListener("click", () => closePanel(true));

  helpToggle?.addEventListener("click", () => {
    if (!help) return;
    const opening = help.hidden;
    help.hidden = !opening;
    helpToggle.setAttribute("aria-expanded", String(opening));
    if (opening) help.focus();
  });

  resultOpen?.addEventListener("click", () => openPanel());

  root.addEventListener("click", (event) => {
    if (!panel || panel.hidden) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (
      panel.contains(target) ||
      toggle?.contains(target) ||
      resultCard.contains(target)
    ) {
      return;
    }
    closePanel(false);
  });

  document.addEventListener("keydown", (event) => {
    if (!root.isConnected || event.key !== "Escape") return;
    if (!panel || panel.hidden) {
      if (popup) {
        event.stopImmediatePropagation();
        closePopup();
      }
      return;
    }
    if (!list.hidden) {
      event.stopImmediatePropagation();
      closeList();
      return;
    }
    if (help && !help.hidden) {
      event.stopImmediatePropagation();
      closeHelp(true);
      return;
    }
    event.stopImmediatePropagation();
    closePanel(true);
  });

  const bindMapInteractions = (): void => {
    if (mapInteractionsBound) return;
    mapInteractionsBound = true;
    for (const layer of RESULT_LAYER_IDS) {
      map.on("click", layer, () => openPopup(true));
    }
    map.on("mouseenter", "geosearch-point", () => {
      if (activeView === "3d" || measurementActive()) return;
      cancelPopupClose();
      map.getCanvas().style.cursor = "pointer";
      openPopup();
    });
    map.on("mouseleave", "geosearch-point", () => {
      map.getCanvas().style.cursor = "";
      schedulePopupClose();
    });
  };

  map.on("load", () => {
    ensureMapLayers(map);
    bindMapInteractions();
    if (selected) updateMap(map, selected);
  });
  if (map.isStyleLoaded()) {
    ensureMapLayers(map);
    bindMapInteractions();
  }

  return {
    close: () => closePanel(),
    closePopup,
    setView: (view: "2d" | "3d") => {
      activeView = view;
      if (view === "3d") closePopup();
      map.getCanvas().style.cursor = "";
    },
    actualizarFicha,
  };
}
