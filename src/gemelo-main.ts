import { getAplicacion } from "./viewer-apps";
import { renderViewer } from "./viewer";

const root = document.querySelector<HTMLElement>("#app");
const gemelo = getAplicacion("gemelo-urbano");

if (!root || !gemelo) {
  throw new Error("No se pudo iniciar el Gemelo urbano.");
}

renderViewer(root, gemelo);
