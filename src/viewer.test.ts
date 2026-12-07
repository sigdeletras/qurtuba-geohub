import { describe, expect, it } from "vitest";
import { renderViewerLayout } from "./viewer";

describe("renderViewerLayout", () => {
  it("renders accessible 2D and 3D controls and source attribution", () => {
    const root = document.createElement("div");

    renderViewerLayout(root);

    expect(root.querySelector("#cordoba-map")?.getAttribute("aria-label")).toBe(
      "Mapa navegable de Córdoba",
    );
    expect(root.querySelector('[data-view="2d"]')?.getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(root.querySelector('[data-view="3d"]')?.getAttribute("aria-pressed")).toBe(
      "false",
    );
    const heading = root.querySelector(".viewer-panel-heading");
    expect(heading?.querySelector("h1")?.textContent).toBe("Explora la ciudad");
    expect(
      heading?.querySelector('[role="group"][aria-label="Modo de visualización"]'),
    ).not.toBeNull();
    expect(heading?.querySelectorAll(".view-button")).toHaveLength(2);
    expect(root.querySelector(".viewer-credits")?.textContent).toContain(
      "Ortofotografía PNOA",
    );
    expect(root.querySelector(".viewer-home-link")?.getAttribute("href")).toBe("./");
  });
});
