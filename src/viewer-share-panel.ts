/** Botón y panel «Compartir» de la barra del visor. */
import { renderPanelHead } from "./panel-close";
import { icono } from "./viewer-icons";

const SHARE_ICON = icono("share");

export function renderShareToggle(): string {
  return `<button type="button" class="tool-button" id="share-toggle" aria-expanded="false" aria-controls="share-panel" aria-label="Compartir esta vista" title="Compartir">${SHARE_ICON}<span class="tool-label">Compartir</span></button>`;
}

/** Con `conZona` (Gemelo urbano) reserva el aviso de que el enlace lleva la zona. */
export function renderSharePanel({ conZona = false } = {}): string {
  return `
    <section class="share-panel" id="share-panel" role="group" aria-label="Compartir vista" hidden>
      ${renderPanelHead("Compartir vista", "share-panel", "el panel de compartir")}
      <label class="share-label" for="share-url">Enlace a esta vista</label>
      <input class="share-url" id="share-url" type="text" readonly spellcheck="false">${conZona ? `<p class="share-note share-zona" id="share-zona" hidden>El enlace incluye la zona dibujada.</p>` : ""}
      <div class="share-actions">
        <button type="button" class="share-action" id="share-copy">${icono("copy")}<span>Copiar enlace</span></button>
        <button type="button" class="share-action" id="share-send" hidden>${SHARE_ICON}<span>Enviar</span></button>
      </div>
      <p class="share-feedback" id="share-feedback" role="status" aria-live="polite"></p>
      <p class="share-note">El enlace conserva el encuadre y los ajustes principales del mapa. Lo que se ve puede variar según la pantalla y los datos publicados. No incluye la simbología personalizada de los recursos, mediciones, selecciones ni búsquedas.</p>
    </section>
  `;
}

export type SharePanel = { close: (returnFocus?: boolean) => void };

export function setupSharePanel(
  root: HTMLElement,
  options: {
    /** Enlace absoluto con el estado actual del visor. */
    crearEnlace: () => string;
    /** El enlace lleva una zona dibujada. */
    incluyeZona?: () => boolean;
    /** Se llama antes de abrir: el resto de paneles aún conserva su estado. */
    onOpen?: () => void;
  },
): SharePanel {
  const toggle = root.querySelector<HTMLButtonElement>("#share-toggle");
  const panel = root.querySelector<HTMLElement>("#share-panel");
  const field = root.querySelector<HTMLInputElement>("#share-url");
  const copy = root.querySelector<HTMLButtonElement>("#share-copy");
  const send = root.querySelector<HTMLButtonElement>("#share-send");
  const feedback = root.querySelector<HTMLElement>("#share-feedback");
  if (!toggle || !panel || !field || !copy || !send || !feedback) {
    return { close: () => undefined };
  }

  const setOpen = (open: boolean, returnFocus = false): void => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (!open && returnFocus) {
      toggle.focus();
    }
  };

  const avisoZona = root.querySelector<HTMLElement>("#share-zona");

  const actualizar = (): string => {
    const enlace = options.crearEnlace();
    field.value = enlace;
    if (avisoZona) {
      avisoZona.hidden = !options.incluyeZona?.();
      if (avisoZona.hidden) copy.removeAttribute("aria-describedby");
      else copy.setAttribute("aria-describedby", avisoZona.id);
    }
    return enlace;
  };

  const seleccionar = (mensaje: string): void => {
    field.focus();
    field.select();
    feedback.textContent = mensaje;
  };

  toggle.addEventListener("click", () => {
    if (!panel.hidden) {
      setOpen(false, true);
      return;
    }
    options.onOpen?.();
    actualizar();
    feedback.textContent = "";
    setOpen(true);
    copy.focus();
  });

  copy.addEventListener("click", () => {
    const enlace = actualizar();
    const manual = (): void =>
      seleccionar(
        "No se pudo copiar automáticamente. El enlace está seleccionado: cópialo con Ctrl+C o desde el menú del dispositivo.",
      );
    if (!navigator.clipboard?.writeText) {
      manual();
      return;
    }
    void navigator.clipboard.writeText(enlace).then(() => {
      feedback.textContent = "Enlace copiado.";
    }, manual);
  });

  send.hidden = typeof navigator.share !== "function";
  send.addEventListener("click", () => {
    const url = actualizar();
    void navigator.share({ title: "Qurtuba GeoHub", url }).catch((error: unknown) => {
      // Cancelar el diálogo del sistema no es un error.
      if ((error as { name?: string })?.name !== "AbortError") {
        seleccionar("No se pudo enviar. Copia el enlace seleccionado.");
      }
    });
  });

  root.addEventListener("click", (event) => {
    const target = event.target;
    if (
      !panel.hidden &&
      target instanceof Node &&
      !panel.contains(target) &&
      !toggle.contains(target)
    ) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (panel.hidden || !root.isConnected || event.key !== "Escape") {
      return;
    }
    event.stopImmediatePropagation();
    setOpen(false, true);
  });

  return { close: (returnFocus = false) => setOpen(false, returnFocus) };
}
