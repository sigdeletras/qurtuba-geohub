import { describe, expect, it } from "vitest";
import { renderViewerLayout } from "./viewer";

describe("renderViewerLayout", () => {
  it("renders a minimal, accessible 2D/3D selector over the map", () => {
    const root = document.createElement("div");

    renderViewerLayout(root);

    expect(
      root.querySelector("#cordoba-map")?.getAttribute("aria-label"),
    ).toBe("Mapa navegable de Córdoba");
    expect(root.querySelector(".viewer-tools")).not.toBeNull();
    expect(
      root.querySelector(
        '.view-switch[role="group"][aria-label="Modo de visualización"]',
      ),
    ).not.toBeNull();
    expect(
      root.querySelector('[data-view="2d"]')?.getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      root.querySelector('[data-view="3d"]')?.getAttribute("aria-pressed"),
    ).toBe("false");
    expect(root.querySelectorAll(".view-button")).toHaveLength(2);
    expect(
      root.querySelector("#viewer-status")?.getAttribute("aria-live"),
    ).toBe("polite");
    expect(root.querySelector(".viewer-panel")).toBeNull();
    expect(root.querySelector(".viewer-eyebrow")).toBeNull();
    expect(root.querySelector(".viewer-hint")).toBeNull();
    expect(root.querySelector(".viewer-credits")).toBeNull();
    expect(
      root.querySelector(".viewer-home-link")?.getAttribute("href"),
    ).toBe("./");
  });
});
