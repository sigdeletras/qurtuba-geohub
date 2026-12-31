/** Mapa sin WebGL que registra capas, fuentes e imágenes, para las pruebas. */
import { vi } from "vitest";

export function mapaFalso(estiloListo = true) {
  const capas = new Set<string>();
  const fuentes = new Set<string>();
  const orden: string[] = [];
  const imagenes = new Set<string>();
  const mapa = {
    marcarEstiloListo: (): void => {
      estiloListo = true;
    },
    once: vi.fn((_: string, fn: () => void) => {
      estiloListo = true;
      fn();
    }),
    addSource: vi.fn((id: string) => {
      if (!estiloListo) throw new Error("Style is not done loading.");
      fuentes.add(id);
    }),
    addLayer: vi.fn((capa: { id: string }) => {
      capas.add(capa.id);
      orden.push(capa.id);
    }),
    getSource: (id: string) => (fuentes.has(id) ? { setData: vi.fn() } : undefined),
    getLayer: (id: string) => (capas.has(id) ? { id } : undefined),
    removeLayer: vi.fn((id: string) => {
      capas.delete(id);
      orden.splice(orden.indexOf(id), 1);
    }),
    removeSource: vi.fn((id: string) => void fuentes.delete(id)),
    moveLayer: vi.fn((id: string) => {
      orden.splice(orden.indexOf(id), 1);
      orden.push(id);
    }),
    setLayoutProperty: vi.fn(),
    setPaintProperty: vi.fn(),
    fitBounds: vi.fn(),
    getPitch: vi.fn(() => 55),
    getBearing: vi.fn(() => 20),
    addImage: vi.fn((id: string) => void imagenes.add(id)),
    updateImage: vi.fn(),
    removeImage: vi.fn((id: string) => void imagenes.delete(id)),
    hasImage: (id: string) => imagenes.has(id),
    setLayerZoomRange: vi.fn(),
    triggerRepaint: vi.fn(),
  };
  return { mapa, capas, fuentes, orden, imagenes };
}
