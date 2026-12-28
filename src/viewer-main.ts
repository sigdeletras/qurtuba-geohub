import {
  getAplicacion,
  rutaGemeloDesdeEnlaceLegado,
  rutaVistaAereaDesdeEnlaceLegado,
} from "./viewer-apps";

const root = document.querySelector<HTMLElement>("#app");
const explorador = getAplicacion("explorador");

if (!root || !explorador) {
  throw new Error("No se pudo iniciar el Explorador.");
}

// Los enlaces antiguos de visor.html que abrían LOD1 o la malla PNOA pasan a su aplicación.
const destino =
  rutaGemeloDesdeEnlaceLegado(window.location.search) ??
  rutaVistaAereaDesdeEnlaceLegado(window.location.search);
if (destino) {
  window.location.replace(destino);
} else {
  void import("./viewer").then(({ renderViewer }) => renderViewer(root, explorador));
}
