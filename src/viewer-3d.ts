import { Tile3DLayer } from "@deck.gl/geo-layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { PNOA_TILESET_URL } from "./viewer-sources";

export function createPnoa3DLayer(
  status: HTMLElement,
  isActive: () => boolean,
): Tile3DLayer<unknown> {
  return new Tile3DLayer({
    id: "pnoa-3d-tiles",
    data: PNOA_TILESET_URL,
    pickable: "3d",
    onClick: (info) => {
      if (!info.picked) {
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
        status.textContent =
          "Picking PNOA 3D registrado en consola de desarrollo.";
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
