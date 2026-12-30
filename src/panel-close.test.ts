// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { bindPanelClose, renderPanelHead } from "./panel-close";

describe("botón de cerrar de los paneles", () => {
  it("renderiza un botón accesible asociado al panel", () => {
    const root = document.createElement("div");
    root.innerHTML = renderPanelHead("Capas", "menu-capas", "el menú de capas");
    const button = root.querySelector<HTMLButtonElement>("[data-panel-close]");
    expect(button?.dataset.panelClose).toBe("menu-capas");
    expect(button?.getAttribute("aria-label")).toBe("Cerrar el menú de capas");
    expect(button?.getAttribute("title")).toBe("Cerrar el menú de capas");
    expect(root.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("activa el control que abre el panel y le devuelve el foco", () => {
    const root = document.createElement("div");
    root.innerHTML = `
      <button id="t" aria-controls="p" aria-expanded="true">Abrir</button>
      <section id="p">${renderPanelHead("Panel", "p", "el panel")}</section>`;
    document.body.append(root);
    bindPanelClose(root);
    const toggle = root.querySelector<HTMLButtonElement>("#t");
    const onToggle = vi.fn(() => toggle?.setAttribute("aria-expanded", "false"));
    toggle?.addEventListener("click", onToggle);

    root.querySelector<HTMLButtonElement>("[data-panel-close]")?.click();
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(toggle);

    // Si el panel ya está cerrado, no vuelve a abrirse.
    root.querySelector<HTMLButtonElement>("[data-panel-close]")?.click();
    expect(onToggle).toHaveBeenCalledTimes(1);
    root.remove();
  });

  it("lleva el foco al botón del menú si el control está en un menú cerrado", () => {
    const root = document.createElement("div");
    root.innerHTML = `
      <button id="menu-toggle" aria-controls="menu" aria-expanded="false">Menú</button>
      <div class="tool-group-panel" id="menu" hidden>
        <button id="t" aria-controls="p" aria-expanded="true">Abrir</button>
      </div>
      <section id="p">${renderPanelHead("Panel", "p", "el panel")}</section>`;
    document.body.append(root);
    bindPanelClose(root);

    root.querySelector<HTMLButtonElement>("[data-panel-close]")?.click();
    expect(document.activeElement?.id).toBe("menu-toggle");
    root.remove();
  });
});
