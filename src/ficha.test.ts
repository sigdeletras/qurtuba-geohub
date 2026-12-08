import { describe, expect, it } from "vitest";
import { renderFicha } from "./ficha";

describe("renderFicha", () => {
  it("renders the Mediciones sheet with its usage, scope and provenance", () => {
    const root = document.createElement("div");

    renderFicha(root, "mediciones");

    expect(root.querySelector("h1")?.textContent).toBe("Mediciones");
    expect(root.querySelector(".sheet-summary")?.textContent).toContain(
      "Consulta coordenadas",
    );
    expect(root.querySelector('[aria-labelledby="sheet-como-se-usa"]')).not.toBeNull();
    expect(root.querySelector('[aria-labelledby="sheet-alcance"]')).not.toBeNull();
    expect(
      root.querySelector('[aria-labelledby="sheet-datos"]')?.textContent,
    ).toContain("PNOA");
    expect(
      root.querySelector('[aria-labelledby="sheet-limitaciones"]')?.textContent,
    ).toContain("planimétricas");
    expect(root.querySelector("#sheet-vistas-title")?.textContent).toBe(
      "Vistas y herramientas",
    );
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html?app=mediciones&view=2d",
    );
    expect(root.querySelectorAll(".site-header a")[1]?.getAttribute("href")).toBe("./");
    expect(document.title).toBe("Mediciones · Qurtuba Geohub");
  });

  it("shows a recoverable state when the application does not exist", () => {
    const root = document.createElement("div");

    renderFicha(root, "desconocida");

    expect(root.querySelector("h1")?.textContent).toBe("Aplicación no encontrada");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(document.title).toBe("Aplicación no encontrada · Qurtuba Geohub");
  });

  it("shows the same recoverable state when no application is requested", () => {
    const root = document.createElement("div");

    renderFicha(root, null);

    expect(root.querySelector("h1")?.textContent).toBe("Aplicación no encontrada");
  });
});
