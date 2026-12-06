import { describe, expect, it } from "vitest";
import { renderApp } from "./app";

describe("renderApp", () => {
  it("renders the project introduction and current availability clearly", () => {
    const root = document.createElement("div");

    renderApp(root);

    expect(root.querySelector("header .wordmark")?.textContent).toBe("Qurtuba Geohub");
    expect(root.querySelector("main h1")?.textContent).toBe(
      "Explora Córdoba a través de sus datos.",
    );
    expect(root.querySelector(".status-panel")?.textContent).toContain(
      "todavía no están disponibles",
    );
    expect(root.querySelectorAll(".area-card")).toHaveLength(3);
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "https://github.com/sigdeletras/qurtuba-geohub",
    );
  });
});
