import { EXPLORADOR_TRANSITORIO, rutaGemeloDesdeEnlaceLegado } from "./viewer-apps";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz del visor.");
}

// Los enlaces antiguos que abrían los edificios LOD1 en visor.html pasan al Gemelo urbano.
const destinoGemelo = rutaGemeloDesdeEnlaceLegado(window.location.search);
if (destinoGemelo) {
  window.location.replace(destinoGemelo);
} else {
  void import("./viewer").then(({ renderViewer }) =>
    renderViewer(root, EXPLORADOR_TRANSITORIO),
  );
}
