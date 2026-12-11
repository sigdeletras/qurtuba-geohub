import { LngLatBounds, type GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";
import {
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
const LAYER_IDS = [
  "geosearch-fill",
  "geosearch-line",
  "geosearch-point",
  "geosearch-query",
];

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

export function setupViewerSearch(root: HTMLElement, map: MapLibreMap): void {
  const input = root.querySelector<HTMLInputElement>("#viewer-search-input");
  const list = root.querySelector<HTMLElement>("#viewer-search-results");
  const status = root.querySelector<HTMLElement>("#viewer-search-status");
  const coordinateHelp = root.querySelector<HTMLElement>(
    "#viewer-search-coordinate-help",
  );
  const clear = root.querySelector<HTMLButtonElement>("#viewer-search-clear");
  const resultCard = root.querySelector<HTMLElement>("#viewer-search-selected");
  const resultTitle = root.querySelector<HTMLElement>("#viewer-search-selected-title");
  const resultDetail = root.querySelector<HTMLElement>(
    "#viewer-search-selected-detail",
  );
  const resultClear = root.querySelector<HTMLButtonElement>(
    "#viewer-search-result-clear",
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
  )
    return;

  let candidates: GeoCandidate[] = [];
  let activeIndex = -1;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let selected: GeoSearchResult | null = null;

  const closeList = (): void => {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };

  const clearSelection = (): void => {
    selected = null;
    resultCard.hidden = true;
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
            <span class="viewer-search-option-detail">${escapeHtml(candidate.detail || candidate.type)}</span>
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
      selected = result;
      resultTitle.textContent = result.label;
      resultDetail.textContent = result.detail;
      resultCard.hidden = false;
      updateMap(map, result);
      status.textContent = "Resultado localizado en el visor.";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      status.textContent =
        error instanceof Error
          ? error.message
          : "No se ha podido resolver el resultado.";
    }
  };

  const runQuery = async (query: string): Promise<void> => {
    controller?.abort();
    controller = new AbortController();
    status.textContent = "Buscando en CartoCiudad…";
    try {
      const items = await searchCartoCiudad(query, controller.signal);
      renderCandidates(items);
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
      selected = result;
      resultTitle.textContent = result.label;
      resultDetail.textContent = `${result.detail} · Dirección aproximada al punto consultado`;
      resultCard.hidden = false;
      updateMap(map, result);
      status.textContent = "Geocodificación inversa completada.";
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
    if (coordinateHelp) coordinateHelp.hidden = query.length > 0;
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
      const query = input.value.trim();
      const coordinate = parseCoordinates(query);
      if (coordinate) {
        event.preventDefault();
        void runReverse(coordinate);
      } else if (isCoordinateInput(query)) {
        event.preventDefault();
        closeList();
        status.textContent =
          "Formato o rango de coordenadas no válido. Usa longitud, latitud (EPSG:4326) o X (Este), Y (Norte) (EPSG:25830), separados por coma o espacio. No inviertas el orden de los ejes.";
      } else if (activeIndex >= 0 && candidates[activeIndex]) {
        event.preventDefault();
        void chooseCandidate(candidates[activeIndex]);
      } else if (candidates.length === 1) {
        event.preventDefault();
        void chooseCandidate(candidates[0]);
      }
    } else if (event.key === "Escape") {
      closeList();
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
    if (coordinateHelp) coordinateHelp.hidden = false;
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
  });

  map.on("load", () => {
    ensureMapLayers(map);
    if (selected) updateMap(map, selected);
  });
}
