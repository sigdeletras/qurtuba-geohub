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
      "El visor inicial ya está disponible",
    );
    expect(root.querySelector(".status-panel")?.textContent).toContain("Mediciones");
    expect(root.querySelectorAll(".area-card")).toHaveLength(3);
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(root.querySelector(".secondary-link")?.getAttribute("href")).toBe(
      "https://github.com/sigdeletras/qurtuba-geohub",
    );
  });

  it("lists the available applications with links to open and to the sheet", () => {
    const root = document.createElement("div");

    renderApp(root);

    const cards = root.querySelectorAll(".app-card");

    expect(cards).toHaveLength(1);
    expect(cards[0]?.querySelector("h3")?.textContent).toBe("Mediciones");
    expect(cards[0]?.querySelector(".card-status")?.textContent).toBe("Disponible");
    expect(cards[0]?.querySelectorAll("a")[0]?.getAttribute("href")).toBe(
      "./visor.html?app=mediciones&view=2d",
    );
    expect(cards[0]?.querySelectorAll("a")[1]?.getAttribute("href")).toBe(
      "./ficha.html?app=mediciones",
    );
    expect(root.querySelector("#apps-title")?.textContent).toBe(
      "Empieza por lo que necesitas hacer.",
    );
  });
});
