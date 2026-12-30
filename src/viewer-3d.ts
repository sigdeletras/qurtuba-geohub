import { Tile3DLayer } from "@deck.gl/geo-layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { enfocarControl } from "./viewer-focus";
import { PNOA_TILESET_URL } from "./viewer-sources";

function puedeActualizarEstadoPnoa(status: HTMLElement): boolean {
  const text = status.textContent ?? "";
  return (
    text.startsWith("Cargando teselas 3D PNOA") ||
    text.startsWith("Teselas 3D PNOA activas") ||
    text.startsWith("Capa «Teselas 3D PNOA» activada") ||
    text.startsWith("Vista 3D sin teselas PNOA") ||
    text.startsWith("Mapa base:")
  );
}

/** Tesela cuyo contenido es otro `tileset.json`, sin geometría propia. */
export function esSubtileset(tile: unknown): boolean {
  const url: unknown =
    tile && typeof tile === "object" && "contentUrl" in tile
      ? tile.contentUrl
      : undefined;
  return typeof url === "string" && /\.json(?:[?#]|$)/i.test(url);
}

export function createPnoa3DLayer(
  status: HTMLElement,
  isActive: () => boolean,
  onCoordinate: (coordinate: unknown) => void = () => undefined,
  onNoIntersection: () => void = () => undefined,
  isQueryActive: () => boolean = () => true,
  onTileEvent: (cargada: boolean) => void = () => undefined,
): Tile3DLayer<unknown> {
  return new Tile3DLayer({
    id: "pnoa-3d-tiles",
    data: PNOA_TILESET_URL,
    pickable: "3d",
    onClick: (info) => {
      if (!isQueryActive()) {
        return;
      }
      if (!info.picked) {
        if (isActive()) {
          status.textContent = "No se encontró una intersección PNOA 3D en este punto.";
          onNoIntersection();
        }
        return;
      }

      const pickedObject = info.object;
      const objectSummary =
        pickedObject && typeof pickedObject === "object"
          ? {
              type: pickedObject.constructor?.name ?? "object",
              keys: Object.keys(pickedObject).slice(0, 20),
            }
          : pickedObject;

      console.info("Diagnóstico de picking PNOA 3D", {
        picked: info.picked,
        coordinate: info.coordinate,
        object: objectSummary,
        viewportId: info.viewport?.id,
        layerId: info.layer?.id,
      });
      if (isActive()) {
        status.textContent = "Intersección PNOA 3D encontrada.";
        onCoordinate(info.coordinate);
      }
    },
    onTileLoad: (tile) => {
      // Un subtileset JSON solo enlaza teselas: no demuestra que la malla se vea.
      if (esSubtileset(tile)) {
        return;
      }
      onTileEvent(true);
      if (isActive() && puedeActualizarEstadoPnoa(status)) {
        status.textContent = "Teselas 3D PNOA cargadas.";
      }
    },
    onTileError: (_tile, message, url) => {
      console.error("No se pudo cargar una tesela PNOA 3D.", message, url);
      onTileEvent(false);
      if (isActive() && puedeActualizarEstadoPnoa(status)) {
        status.textContent =
          "No se pudo cargar una tesela 3D; puedes seguir navegando en el mapa.";
      }
    },
  });
}

export function createPnoa3DOverlay(): MapboxOverlay {
  return new MapboxOverlay({ interleaved: true, layers: [] });
}

export type PnoaCoordinate = {
  longitude: number;
  latitude: number;
  z?: number;
};

function formatNumber(value: number, maximumFractionDigits = 6): string {
  return new Intl.NumberFormat("es-ES", {
    maximumFractionDigits,
  }).format(value);
}

export function parsePnoaCoordinate(value: unknown): PnoaCoordinate | null {
  if (!Array.isArray(value) || value.length < 2) {
    return null;
  }
  const longitude = value[0];
  const latitude = value[1];
  const z = value[2];
  if (
    typeof longitude !== "number" ||
    typeof latitude !== "number" ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < -180 ||
    longitude > 180 ||
    latitude < -90 ||
    latitude > 90
  ) {
    return null;
  }
  if (typeof z === "number" && Number.isFinite(z)) {
    return { longitude, latitude, z };
  }
  return { longitude, latitude };
}

export function formatPnoaCoordinate(coordinate: PnoaCoordinate): string {
  const lines = [
    `Longitud: ${formatNumber(coordinate.longitude)} grados`,
    `Latitud: ${formatNumber(coordinate.latitude)} grados`,
  ];
  if (coordinate.z !== undefined) {
    lines.push(`Z devuelta por PNOA 3D: ${formatNumber(coordinate.z, 6)}`);
  }
  return lines.join(" · ");
}

export type PnoaCoordinateTools = {
  setEnabled: (enabled: boolean) => void;
  setAvailable: (available: boolean, explanation?: string) => void;
  isQueryActive: () => boolean;
  showCoordinate: (coordinate: unknown) => void;
  clearNoIntersection: () => void;
};

export function createPnoa3DCoordinateTools(
  root: HTMLElement,
  options: { onQueryChange?: (active: boolean) => void } = {},
): PnoaCoordinateTools {
  const toolsGroup = root.querySelector<HTMLElement>("#pnoa-coordinate-tools-3d");
  const toggle = root.querySelector<HTMLButtonElement>("#pnoa-coordinate-toggle");
  const context = root.querySelector<HTMLElement>("#pnoa-coordinate-context");
  const result = root.querySelector<HTMLElement>("#pnoa-coordinate-result");
  const unavailable = root.querySelector<HTMLElement>("#pnoa-coordinate-unavailable");
  const copyButton = root.querySelector<HTMLButtonElement>('[data-pnoa-action="copy"]');
  const clearButton = root.querySelector<HTMLButtonElement>(
    '[data-pnoa-action="clear"]',
  );

  if (!toolsGroup || !toggle || !context || !result || !copyButton || !clearButton) {
    throw new Error("No se encontró el control de consulta PNOA 3D.");
  }

  let enabled = false;
  let available = true;
  let currentCoordinate: PnoaCoordinate | null = null;

  const isQueryActive = (): boolean =>
    enabled && available && toggle.getAttribute("aria-expanded") === "true";

  const notifyQueryChange = (): void => {
    options.onQueryChange?.(isQueryActive());
  };

  const collapse = (): void => {
    context.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
  };

  const syncAvailability = (): void => {
    toggle.disabled = !available;
    if (unavailable) {
      unavailable.hidden = available;
      unavailable.textContent = available
        ? ""
        : (unavailable.dataset.explanation ?? "");
    }
    if (!available) {
      collapse();
    }
  };

  const clear = (): void => {
    currentCoordinate = null;
    copyButton.disabled = true;
    result.textContent = "Haz clic en el terreno 3D para consultar una intersección.";
  };

  toggle.addEventListener("click", () => {
    if (!enabled || !available) {
      return;
    }
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    context.hidden = expanded;
    notifyQueryChange();
  });

  clearButton.addEventListener("click", clear);

  copyButton.addEventListener("click", () => {
    if (!currentCoordinate) {
      return;
    }
    const text = formatPnoaCoordinate(currentCoordinate);
    if (!navigator.clipboard?.writeText) {
      result.textContent = "El portapapeles no está disponible en este contexto.";
      return;
    }
    void navigator.clipboard
      .writeText(text)
      .then(() => {
        result.textContent = "Consulta PNOA 3D copiada al portapapeles.";
      })
      .catch(() => {
        result.textContent = "No se pudo copiar la consulta PNOA 3D.";
      });
  });

  document.addEventListener("keydown", (event) => {
    if (enabled && !context.hidden && event.key === "Escape") {
      clear();
      collapse();
      notifyQueryChange();
      enfocarControl(root, toggle);
    }
  });

  syncAvailability();

  return {
    setEnabled: (nextEnabled: boolean): void => {
      enabled = nextEnabled;
      toolsGroup.hidden = !nextEnabled;
      syncAvailability();
      if (!nextEnabled) {
        clear();
        collapse();
      }
      notifyQueryChange();
    },
    setAvailable: (nextAvailable: boolean, explanation?: string): void => {
      available = nextAvailable;
      if (unavailable) {
        unavailable.dataset.explanation = explanation ?? "";
      }
      syncAvailability();
      if (!available) {
        clear();
      }
      notifyQueryChange();
    },
    isQueryActive,
    showCoordinate: (coordinate: unknown): void => {
      const parsed = parsePnoaCoordinate(coordinate);
      if (!parsed) {
        result.textContent =
          "No se devolvió una coordenada válida para esta intersección.";
        currentCoordinate = null;
        copyButton.disabled = true;
        return;
      }
      currentCoordinate = parsed;
      copyButton.disabled = false;
      result.textContent = formatPnoaCoordinate(parsed);
    },
    clearNoIntersection: (): void => {
      currentCoordinate = null;
      copyButton.disabled = true;
      result.textContent = "No se encontró una intersección PNOA 3D en este punto.";
    },
  };
}
