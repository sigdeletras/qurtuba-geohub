import { afterEach, describe, expect, it, vi } from "vitest";
import {
  renderSharePanel,
  renderShareToggle,
  setupSharePanel,
} from "./viewer-share-panel";

const ENLACE = "http://localhost/visor.html?cam=-4.779400,37.888200,15.00,0.0,0.0";

function montar() {
  const root = document.createElement("div");
  root.innerHTML = `${renderShareToggle()}${renderSharePanel()}`;
  document.body.appendChild(root);
  setupSharePanel(root, { crearEnlace: () => ENLACE });
  const el = <T extends HTMLElement>(selector: string): T =>
    root.querySelector<T>(selector) as T;
  return {
    root,
    toggle: el<HTMLButtonElement>("#share-toggle"),
    panel: el("#share-panel"),
    field: el<HTMLInputElement>("#share-url"),
    copy: el<HTMLButtonElement>("#share-copy"),
    send: el<HTMLButtonElement>("#share-send"),
    feedback: el("#share-feedback"),
  };
}

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe("panel Compartir", () => {
  it("genera el enlace al abrir, en un campo de solo lectura", () => {
    const ui = montar();
    expect(ui.panel.hidden).toBe(true);

    ui.toggle.click();

    expect(ui.panel.hidden).toBe(false);
    expect(ui.toggle.getAttribute("aria-expanded")).toBe("true");
    expect(ui.field.value).toBe(ENLACE);
    expect(ui.field.readOnly).toBe(true);
    expect(ui.send.hidden).toBe(true);
  });

  it("copia al portapapeles y lo confirma en la región de estado", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const ui = montar();
    ui.toggle.click();

    ui.copy.click();
    await Promise.resolve();

    expect(writeText).toHaveBeenCalledWith(ENLACE);
    expect(ui.feedback.textContent).toBe("Enlace copiado.");
    expect(ui.feedback.getAttribute("aria-live")).toBe("polite");
  });

  it.each([
    ["sin portapapeles", {}],
    [
      "si lo rechaza",
      { clipboard: { writeText: () => Promise.reject(new Error("no")) } },
    ],
  ])("deja el enlace seleccionado %s", async (_caso, navegador) => {
    vi.stubGlobal("navigator", navegador);
    const ui = montar();
    ui.toggle.click();

    ui.copy.click();
    await new Promise((resolver) => setTimeout(resolver));

    expect(document.activeElement).toBe(ui.field);
    expect(ui.field.selectionStart).toBe(0);
    expect(ui.field.selectionEnd).toBe(ENLACE.length);
    expect(ui.feedback.textContent).toContain("seleccionado");
  });

  it("ofrece «Enviar» con navigator.share", () => {
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { share });
    const ui = montar();
    ui.toggle.click();

    ui.send.click();

    expect(ui.send.hidden).toBe(false);
    expect(share).toHaveBeenCalledWith({ title: "Qurtuba GeoHub", url: ENLACE });
  });

  it("se cierra con Escape y devuelve el foco, y al pulsar fuera", () => {
    const ui = montar();
    ui.toggle.click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(ui.panel.hidden).toBe(true);
    expect(document.activeElement).toBe(ui.toggle);

    ui.toggle.click();
    ui.root.click();
    expect(ui.panel.hidden).toBe(true);
  });
});
