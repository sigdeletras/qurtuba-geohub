import "./style.css";
import { iniciarCatalogo } from "./catalogo";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz del catálogo.");
}

void iniciarCatalogo(root);
