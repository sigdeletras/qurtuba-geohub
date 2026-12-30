import "./style.css";
import { renderComoSeConstruye } from "./como-se-construye";
import { activarMenuCabecera } from "./site-chrome";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz de la página.");
}

activarMenuCabecera(document);
renderComoSeConstruye(root);
