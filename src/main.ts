import "./style.css";
import { renderApp } from "./app";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz de la aplicación.");
}

renderApp(root);
