import { enfocarControl } from "./viewer-focus";

/**
 * Botón «Cerrar» común a los paneles flotantes del visor. No tiene lógica propia:
 * al pulsarlo se activa el control que abre ese panel (el que lo referencia con
 * `aria-controls`), de modo que cada panel se cierra con su mecanismo habitual, y el
 * foco vuelve a ese control.
 */
const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

export function renderPanelHead(
  title: string,
  panelId: string,
  accessibleName: string,
): string {
  const label = `Cerrar ${accessibleName}`;
  return `<div class="panel-head"><p class="basemap-panel-title">${title}</p><button type="button" class="panel-close" data-panel-close="${panelId}" aria-label="${label}" title="${label}">${CLOSE_ICON}</button></div>`;
}

export function bindPanelClose(root: HTMLElement): void {
  root.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    const button = target.closest<HTMLElement>("[data-panel-close]");
    const panelId = button?.dataset.panelClose;
    if (!button || !panelId) {
      return;
    }
    const toggle = root.querySelector<HTMLButtonElement>(
      `[aria-controls="${panelId}"]`,
    );
    if (toggle?.getAttribute("aria-expanded") === "true") {
      toggle.click();
    }
    enfocarControl(root, toggle);
  });
}
