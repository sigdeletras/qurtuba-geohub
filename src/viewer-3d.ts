import { Tile3DLayer } from "@deck.gl/geo-layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { PNOA_TILESET_URL } from "./viewer-sources";

export function createPnoa3DLayer(
  status: HTMLElement,
  isActive: () => boolean,
  onCoordinate: (coordinate: unknown) => void = () => undefined,
  onNoIntersection: () => void = () => undefined,
): Tile3DLayer<unknown> {
  return new Tile3DLayer({
    id: "pnoa-3d-tiles",
    data: PNOA_TILESET_URL,
    pickable: "3d",
    onClick: (info) => {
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
    onTileLoad: () => {
      if (isActive()) {
        status.textContent = "Teselas 3D PNOA cargadas.";
      }
    },
    onTileError: (_tile, _url, message) => {
      console.error("No se pudo cargar una tesela PNOA 3D.", message);
      if (isActive()) {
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

export function createPnoa3DCoordinateTools(root: HTMLElement): {
  setEnabled: (enabled: boolean) => void;
  showCoordinate: (coordinate: unknown) => void;
  clearNoIntersection: () => void;
} {
  const toolsGroup = root.querySelector<HTMLElement>("#pnoa-coordinate-tools-3d");
  const toggle = root.querySelector<HTMLButtonElement>("#pnoa-coordinate-toggle");
  const context = root.querySelector<HTMLElement>("#pnoa-coordinate-context");
  const result = root.querySelector<HTMLElement>("#pnoa-coordinate-result");
  const copyButton = root.querySelector<HTMLButtonElement>('[data-pnoa-action="copy"]');
  const clearButton = root.querySelector<HTMLButtonElement>(
    '[data-pnoa-action="clear"]',
  );

  if (!toolsGroup || !toggle || !context || !result || !copyButton || !clearButton) {
    throw new Error("No se encontró el control de consulta PNOA 3D.");
  }

  let enabled = false;
  let currentCoordinate: PnoaCoordinate | null = null;

  const clear = (): void => {
    currentCoordinate = null;
    copyButton.disabled = true;
    result.textContent = "Haz clic en el terreno 3D para consultar una intersección.";
  };

  toggle.addEventListener("click", () => {
    if (!enabled) {
      return;
    }
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    context.hidden = expanded;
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
      context.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
  });

  return {
    setEnabled: (nextEnabled: boolean): void => {
      enabled = nextEnabled;
      toolsGroup.hidden = !nextEnabled;
      if (!nextEnabled) {
        clear();
        context.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      }
    },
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
