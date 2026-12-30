import "./style.css";
import { iniciarCatalogo } from "./catalogo";
import { activarMenuCabecera } from "./site-chrome";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz del catálogo.");
}

activarMenuCabecera(document);
void iniciarCatalogo(root);
