import { getAplicacion } from "./viewer-apps";
import { renderViewer } from "./viewer";

const root = document.querySelector<HTMLElement>("#app");
const vistaAerea = getAplicacion("vista-aerea-3d");

if (!root || !vistaAerea) {
  throw new Error("No se pudo iniciar la Vista aérea 3D.");
}

renderViewer(root, vistaAerea);
