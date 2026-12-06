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
    expect(root.querySelector(".viewer-credits")?.textContent).toContain(
      "Ortofotografía PNOA",
    );
    expect(root.querySelector(".viewer-home-link")?.getAttribute("href")).toBe("./");
  });
});
