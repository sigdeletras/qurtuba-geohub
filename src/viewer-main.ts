import { renderViewer } from "./viewer";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz del visor.");
}

renderViewer(root);
