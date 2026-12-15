import "./style.css";
import { renderFicha } from "./ficha";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("No se encontró el elemento raíz de la ficha.");
}

const params = new URLSearchParams(window.location.search);
const capacidadId = params.get("app") ?? params.get("cap");
renderFicha(root, capacidadId);
