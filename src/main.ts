import "./style.css";
import { renderApp } from "./app";
import { activarMenuCabecera } from "./site-chrome";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz de la aplicación.");
}

activarMenuCabecera(document);
renderApp(root);
