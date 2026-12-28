import type { ConfiguracionVista, Vista } from "./viewer-capabilities";

export type EncuadreMapa = {
  centro: [number, number];
  zoom: number;
  bearing: number;
};

export function calcularCamaraVista(
  vista: Vista,
  config: ConfiguracionVista & { centro: [number, number]; zoom: number },
  encuadreActual: EncuadreMapa | null,
): {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  zoomMin: number;
  zoomMax: number;
} {
  const zoomMin = config.zoomMin ?? 0;
  const zoomMax = config.zoomMax ?? 24;
  const pitch = vista === "2d" ? 0 : (config.pitch ?? 0);
  if (!encuadreActual) {
    return {
      center: config.centro,
      zoom: config.zoom,
      pitch,
      bearing: config.bearing ?? 0,
      zoomMin,
      zoomMax,
    };
  }
  return {
    center: encuadreActual.centro,
    zoom: Math.min(Math.max(encuadreActual.zoom, zoomMin), zoomMax),
    pitch,
    bearing: encuadreActual.bearing,
    zoomMin,
    zoomMax,
  };
}
