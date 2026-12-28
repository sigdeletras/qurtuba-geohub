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
    expect(root.querySelector(".hero-copy a")?.getAttribute("href")).toBe(
      "https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos",
    );
    expect(root.querySelector(".primary-link")?.textContent).toBe("Explorar Córdoba");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(root.querySelector(".secondary-link")?.getAttribute("href")).toBe(
      "#plataforma",
    );
    expect(root.querySelector(".hero-status")?.textContent).toContain(
      "Tres aplicaciones disponibles",
    );
    expect(root.querySelector(".hero-status")?.textContent).toContain(
      "Catálogo en preparación",
    );
    const contours = root.querySelector(".hero-contours");
    expect(contours?.getAttribute("aria-hidden")).toBe("true");
    expect(contours?.querySelector(".hero-contours__ink")).not.toBeNull();
    expect(root.querySelectorAll("img")).toHaveLength(0);
  });

  it("groups the landing into six chapters with a sticky numbered index", () => {
    const root = render();
    const chapters = Array.from(root.querySelectorAll(".chapter"));
    const indexLinks = Array.from(root.querySelectorAll(".chapter-index a"));

    expect(chapters).toHaveLength(6);
    expect(chapters.map((chapter) => chapter.getAttribute("data-chapter"))).toEqual([
      "01",
      "02",
      "03",
      "04",
      "05",
      "06",
    ]);
    expect(root.querySelectorAll(".chapter-number")).toHaveLength(0);
    expect(chapters.map((chapter) => chapter.querySelector("h2")?.id)).toEqual([
      "proyecto-title",
      "plataforma-title",
      "laboratorio-title",
      "capacidades-title",
      "cuaderno-title",
      "principios-title",
    ]);
    expect(indexLinks.map((link) => link.getAttribute("href"))).toEqual([
      "#proyecto",
      "#plataforma",
      "#laboratorio",
      "#capacidades",
      "#cuaderno",
      "#principios",
    ]);
    expect(indexLinks).toHaveLength(6);
    expect(root.querySelector(".chapter-strata")).toBeNull();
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

  it("presents the three AI lines with agentic development as the main one", () => {
    const root = render();
    const lab = root.querySelector("#laboratorio");
    const primary = lab?.querySelector(".lab-primary");
    const secondary = Array.from(lab?.querySelectorAll(".lab-secondary-card") ?? []);

    expect(lab?.classList.contains("chapter--lab")).toBe(true);
    expect(lab?.querySelector("h2")?.textContent).toBe("IA en Qurtuba");
    expect(text(lab)).toContain("forma parte de cómo construimos Qurtuba");
    expect(primary?.querySelector("h3")?.textContent).toBe("Desarrollo agéntico");
    expect(text(primary)).toContain("apoyo activo de la inteligencia artificial");
    expect(text(primary)).toContain("La dirección técnica");
    expect(primary?.querySelector("a")?.getAttribute("href")).toBe(
      "./como-se-construye.html",
    );
    expect(secondary.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "IA aplicada a SIG y análisis geográfico",
      "IA integrada en la plataforma",
    ]);
    expect(text(secondary[0])).toContain("transferencia profesional");
    expect(text(secondary[1])).toContain("No hay funcionalidades de IA comprometidas");
    expect(text(secondary[1])).toContain("asistentes conversacionales en producción");
    expect(root.querySelector(".ai-line")).toBeNull();
  });

  it("presents the published applications with canonical links and sheets", () => {
    const root = render();
    const cards = root.querySelectorAll(".app-card");

    expect(root.textContent).not.toContain("Aplicaciones del visor");
    expect(root.textContent).not.toContain("visor único");
    expect(cards).toHaveLength(3);
    expect(cards[0]?.querySelector(".card-number")?.textContent).toBe("Aplicación");
    expect(cards[0]?.querySelector("h4")?.textContent).toBe("Explorador");
    expect(cards[0]?.querySelector(".card-status")?.textContent).toBe("Disponible");
    expect(cards[0]?.querySelectorAll("a")[0]?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(cards[0]?.querySelectorAll("a")[1]?.getAttribute("href")).toBe(
      "./ficha.html?app=explorador",
    );
    expect(cards[1]?.querySelector("h4")?.textContent).toBe("Gemelo urbano");
    expect(cards[1]?.querySelectorAll("a")[0]?.getAttribute("href")).toBe(
      "./gemelo.html",
    );
    expect(cards[1]?.querySelectorAll("a")[1]?.getAttribute("href")).toBe(
      "./ficha.html?app=gemelo-urbano",
    );
    expect(cards[2]?.querySelector("h4")?.textContent).toBe("Vista aérea 3D");
    expect(cards[2]?.querySelectorAll("a")[0]?.getAttribute("href")).toBe(
      "./vista-aerea-3d.html",
    );
    expect(cards[2]?.querySelectorAll("a")[1]?.getAttribute("href")).toBe(
      "./ficha.html?app=vista-aerea-3d",
    );
    expect(root.querySelector("#capacidades-visor-title")?.textContent).toBe(
      "Cada aplicación, para una tarea.",
    );
    const intro = root.querySelector(".apps-intro");
    expect(intro?.querySelector('a[href="./visor.html"]')).not.toBeNull();
    expect(intro?.querySelector('a[href="./gemelo.html"]')).not.toBeNull();
    expect(intro?.querySelector('a[href="./vista-aerea-3d.html"]')).not.toBeNull();
  });

  it("separates available capabilities from pending work and undelimited areas", () => {
    const root = render();
    const capabilities = Array.from(root.querySelectorAll(".capability-card"));

    expect(capabilities).toHaveLength(3);
    expect(
      capabilities.map((card) => card.querySelector(".card-status")?.textContent),
    ).toEqual(["Disponible", "En evolución", "Disponible"]);
    expect(capabilities.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "Explorador, Gemelo urbano y Vista aérea 3D",
      "Buscador y geolocalizador",
      "Cuaderno editorial",
    ]);

    const areasNote = text(root.querySelector(".areas-note"));
    expect(areasNote).toContain("sigue pendiente");
    expect(areasNote).toContain("ámbito municipal");

    const pendingNote = text(root.querySelector(".pending-note"));
    expect(pendingNote).toContain("Catálogo y observatorio");
    expect(pendingNote).toContain("Información IoT y otras capas temáticas");
    expect(pendingNote).not.toContain("Edificios LOD1");
    expect(pendingNote).toContain("Indicadores y análisis territorial");
    expect(pendingNote).toContain("Funcionalidades de IA en producción");
  });

  it("keeps the professional origin in a secondary page without landing prominence", () => {
    const root = render();
    const originReference = root.querySelector(".origin-reference");

    expect(root.querySelector(".profile")).toBeNull();
    expect(root.querySelector(".profile-links")).toBeNull();
    expect(originReference?.querySelector("a")?.getAttribute("href")).toBe(
      "./origen.html",
    );
    expect(root.querySelector(".site-nav")?.textContent).toContain("Origen");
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
      "impulsada desde la experiencia profesional y comunitaria",
    );
    expect(text(footer)).toContain("Datos abiertos");
    expect(text(footer)).not.toContain("Geoinnova");
    expect(
      Array.from(footer?.querySelectorAll("a") ?? []).map((link) =>
        link.getAttribute("href"),
      ),
    ).toEqual([
      "#inicio",
      "./visor.html",
      "./gemelo.html",
      "./vista-aerea-3d.html",
      "./catalogo.html",
      "./cuaderno/",
      "./#capacidades",
      "./origen.html",
      "./como-se-construye.html",
      "https://github.com/sigdeletras/qurtuba-geohub/blob/master/docs/project-vision.md",
      "https://github.com/sigdeletras/qurtuba-geohub",
      "https://github.com/sigdeletras/qurtuba-geohub/blob/master/LICENSE",
      "https://github.com/sigdeletras/qurtuba-geohub/issues",
      "https://github.com/sigdeletras/qurtuba-geohub#readme",
      "#inicio",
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
