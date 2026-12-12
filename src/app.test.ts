import { describe, expect, it } from "vitest";
import { renderApp } from "./app";

function render(): HTMLElement {
  const root = document.createElement("div");
  renderApp(root);
  return root;
}

function text(element: Element | null | undefined): string {
  return element?.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

describe("renderApp", () => {
  it("presents the territorial purpose and the main access to the viewer", () => {
    const root = render();

    expect(root.querySelector("header .wordmark")?.textContent).toBe("Qurtuba GeoHub");
    expect(root.querySelector("main h1")?.textContent).toBe(
      "Comprender Córdoba a través de sus datos.",
    );
    expect(root.querySelector(".hero-copy")?.textContent).toContain(
      "plataforma abierta para explorar, analizar y experimentar",
    );
    expect(root.querySelector(".hero-copy")?.textContent).toContain(
      "gemelo digital urbano",
    );
    expect(root.querySelector(".primary-link")?.textContent).toBe("Explorar Córdoba");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(root.querySelector(".secondary-link")?.getAttribute("href")).toBe(
      "#plataforma",
    );
    expect(root.querySelector(".hero-status")?.textContent).toContain(
      "Visor 2D/3D disponible",
    );
    expect(root.querySelector(".hero-status")?.textContent).toContain(
      "Catálogo en preparación",
    );
    expect(root.querySelectorAll("img")).toHaveLength(0);
  });

  it("explains the five platform scopes with their real state", () => {
    const root = render();
    const cards = Array.from(root.querySelectorAll(".scope-card"));

    expect(cards).toHaveLength(5);
    expect(cards.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "Datos",
      "Explorar",
      "Analizar",
      "Laboratorio",
      "Cuaderno",
    ]);
    expect(
      cards.map((card) => card.querySelector(".scope-status")?.textContent),
    ).toEqual([
      "En preparación",
      "Disponible",
      "Propuesto",
      "En preparación",
      "Disponible",
    ]);
    expect(cards[3]?.classList.contains("scope-card-lab")).toBe(true);
    expect(cards[1]?.querySelector(".card-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(cards[4]?.querySelector(".card-link")?.getAttribute("href")).toBe(
      "./cuaderno/",
    );
    expect(root.querySelector(".section-intro")?.textContent).toContain(
      "Los estados indican la situación real",
    );
  });

  it("presents AI applied to GIS as experimentation, not a production feature", () => {
    const root = render();
    const aiLine = root.querySelector(".ai-line");

    expect(aiLine?.querySelector("h3")?.textContent).toBe(
      "IA aplicada a SIG y desarrollo",
    );
    expect(text(aiLine)).toContain("no una funcionalidad de producción");
    expect(text(aiLine)).toContain("PostgreSQL/PostGIS");
    expect(text(aiLine)).toContain("MCP");
    expect(text(aiLine)).toContain("criterio geográfico y técnico");
    expect(aiLine?.querySelector("a")?.getAttribute("href")).toBe(
      "https://github.com/sigdeletras/qurtuba-geohub/blob/master/docs/project-vision.md",
    );
  });

  it("lists the available applications with links to open and to the sheet", () => {
    const root = render();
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

  it("separates available capabilities from pending work and undelimited areas", () => {
    const root = render();
    const capabilities = Array.from(root.querySelectorAll(".capability-card"));

    expect(capabilities).toHaveLength(3);
    expect(
      capabilities.map((card) => card.querySelector(".card-status")?.textContent),
    ).toEqual(["Disponible", "En evolución", "Disponible"]);
    expect(capabilities.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "Visor PNOA 2D y 3D",
      "Buscador y geolocalizador",
      "Cuaderno editorial",
    ]);

    const areasNote = text(root.querySelector(".areas-note"));
    expect(areasNote).toContain("sigue pendiente");
    expect(areasNote).toContain("ámbito municipal");

    const pendingNote = text(root.querySelector(".pending-note"));
    expect(pendingNote).toContain("Catálogo y observatorio");
    expect(pendingNote).toContain("Edificios LOD1 e información IoT");
    expect(pendingNote).toContain("Indicadores y análisis territorial");
    expect(pendingNote).toContain("Funcionalidades de IA en producción");
  });

  it("presents the professional origin with attribution and verified links", () => {
    const root = render();
    const profile = root.querySelector(".profile");

    expect(profile?.querySelector("h2")?.textContent).toBe("Impulsado desde Córdoba.");
    expect(profile?.textContent).toContain("Patricio Soriano Castro");
    expect(profile?.textContent).toContain("Geoinquietos Córdoba");
    expect(profile?.textContent).toContain("OSGeo");
    expect(profile?.textContent).toContain("Geoinnova");
    expect(profile?.textContent).toContain(
      "No atribuye a la organización la propiedad",
    );
    expect(profile?.textContent).toContain("Spanish INSPIRE Catastral Downloader");

    const links = Array.from(profile?.querySelectorAll(".profile-links a") ?? []).map(
      (link) => link.getAttribute("href"),
    );
    expect(links).toEqual([
      "https://es.linkedin.com/in/patriciosorianocastro",
      "https://geoinnova.org/quienes-somos/",
      "https://github.com/sigdeletras",
      "https://sigdeletras.com/sobre-mi/",
      "https://sigdeletras.com/formacion/",
      "https://sigdeletras.com/presentaciones/",
      "https://www.osgeo.org/",
      "https://geoinquietos.org/grupos/cordoba",
      "https://github.com/sigdeletras/qurtuba-geohub",
    ]);
  });

  it("explains Cuaderno as an editorial memory and links to it", () => {
    const root = render();
    const notebook = root.querySelector(".notebook");

    expect(notebook?.querySelector("h2")?.textContent).toBe(
      "Memoria de método y aprendizaje.",
    );
    expect(text(notebook)).toContain("No publica automáticamente");
    expect(text(notebook)).toContain("no se convierte en un diario de commits");
    expect(notebook?.querySelector("a")?.getAttribute("href")).toBe("./cuaderno/");
  });

  it("states the principles and the attribution in the footer", () => {
    const root = render();
    const principles = root.querySelectorAll(".principle-card");
    const footer = root.querySelector(".site-footer");

    expect(principles).toHaveLength(4);
    expect(
      Array.from(principles).map((card) => card.querySelector("h3")?.textContent),
    ).toEqual([
      "Apertura y reutilización",
      "Interoperabilidad",
      "Trazabilidad",
      "Calidad y reproducibilidad",
    ]);
    expect(text(footer)).toContain(
      "No es un portal oficial ni un producto de Geoinnova.",
    );
    expect(
      Array.from(footer?.querySelectorAll("a") ?? []).map((link) =>
        link.getAttribute("href"),
      ),
    ).toEqual([
      "https://github.com/sigdeletras/qurtuba-geohub",
      "https://github.com/sigdeletras/qurtuba-geohub/blob/master/docs/project-vision.md",
      "https://github.com/sigdeletras/qurtuba-geohub/blob/master/LICENSE",
      "./cuaderno/",
    ]);
  });

  it("uses secure external URLs", () => {
    const root = render();
    const externalLinks = Array.from(root.querySelectorAll('a[href^="http"]'));

    expect(externalLinks.length).toBeGreaterThan(0);
    for (const link of externalLinks) {
      expect(link.getAttribute("href")).toMatch(/^https:\/\//);
    }
  });
});
