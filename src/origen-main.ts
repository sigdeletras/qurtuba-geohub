import "./style.css";
import { renderOrigen } from "./origen";
import { activarMenuCabecera } from "./site-chrome";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz de la página de origen.");
}

activarMenuCabecera(document);
renderOrigen(root);
