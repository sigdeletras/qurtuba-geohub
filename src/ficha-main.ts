import "./style.css";
import { renderFicha } from "./ficha";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz de la ficha.");
}

const aplicacionId = new URLSearchParams(window.location.search).get("app");
renderFicha(root, aplicacionId);
