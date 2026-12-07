import { describe, expect, it } from "vitest";
import { renderViewerLayout } from "./viewer";

describe("renderViewerLayout", () => {
  it("renders a minimal, accessible 2D/3D selector over the map", () => {
    const root = document.createElement("div");

    renderViewerLayout(root);

    const map = root.querySelector("#cordoba-map");
    const viewSwitch = root.querySelector(
      '.view-switch[role="group"][aria-label="Modo de visualización"]',
    );
    const button2d = root.querySelector('[data-view="2d"]');
    const button3d = root.querySelector('[data-view="3d"]');
    const status = root.querySelector("#viewer-status");
    const homeLink = root.querySelector(".viewer-home-link");
    const measurementToggle = root.querySelector("#measurement-toggle");
    const measurementPanel = root.querySelector("#measurement-panel");
    const pnoaCoordinateWidget = root.querySelector("#pnoa-coordinate-widget");
    const pnoaCoordinateToggle = root.querySelector("#pnoa-coordinate-toggle");
    const pnoaCoordinatePanel = root.querySelector("#pnoa-coordinate-panel");

    expect(map?.getAttribute("aria-label")).toBe("Mapa navegable de Córdoba");
    expect(root.querySelector(".viewer-tools")).not.toBeNull();
    expect(viewSwitch).not.toBeNull();
    expect(button2d?.getAttribute("aria-pressed")).toBe("true");
    expect(button3d?.getAttribute("aria-pressed")).toBe("false");
    expect(root.querySelectorAll(".view-button")).toHaveLength(2);
    expect(status?.getAttribute("aria-live")).toBe("polite");
    expect(root.querySelector(".viewer-panel")).toBeNull();
    expect(root.querySelector(".viewer-eyebrow")).toBeNull();
    expect(root.querySelector(".viewer-hint")).toBeNull();
    expect(root.querySelector(".viewer-credits")).toBeNull();
    expect(homeLink?.getAttribute("href")).toBe("./");
    expect(measurementToggle?.textContent).toBe("Medir");
    expect(measurementToggle?.getAttribute("aria-expanded")).toBe("false");
    expect(measurementPanel?.hasAttribute("hidden")).toBe(true);
    expect(root.querySelectorAll("[data-measure-mode]")).toHaveLength(4);
    expect(root.querySelectorAll("[data-measure-action]")).toHaveLength(5);
    expect(pnoaCoordinateWidget?.hasAttribute("hidden")).toBe(true);
    expect(pnoaCoordinateToggle?.getAttribute("aria-expanded")).toBe("false");
    expect(pnoaCoordinatePanel?.hasAttribute("hidden")).toBe(true);
    expect(root.querySelectorAll("[data-pnoa-action]")).toHaveLength(2);
  });
});
