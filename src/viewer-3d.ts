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
