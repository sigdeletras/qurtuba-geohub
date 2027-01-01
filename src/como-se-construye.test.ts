import { describe, expect, it } from "vitest";
import { renderComoSeConstruye } from "./como-se-construye";

function render(): HTMLElement {
  const root = document.createElement("div");
  renderComoSeConstruye(root);
  return root;
}

function text(element: Element | null | undefined): string {
  return element?.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

describe("renderComoSeConstruye", () => {
  it("renders the complete development cycle", () => {
    const page = render();

    expect(page.querySelectorAll(".build-flow__step")).toHaveLength(6);
    expect(text(page.querySelector("#ciclo"))).toContain("Descubrir");
    expect(text(page.querySelector("#ciclo"))).toContain("Autorizar");
    expect(text(page.querySelector("#ciclo"))).toContain("Pull Request");
    expect(page.querySelectorAll(".build-flow__step--human")).toHaveLength(2);
    expect(
      page.querySelector(".build-flow__connections")?.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(page.querySelector(".build-flow__return")).not.toBeNull();
  });

  it("explains the harness and human supervision", () => {
    const page = render();

    expect(text(page.querySelector("#entorno"))).toContain("harness");
    expect(text(page.querySelector("#supervision"))).toContain(
      "Validación geoespacial",
    );
  });

  it("gathers the three AI lines and the editorial criterion in the first section", () => {
    const page = render();
    const lines = page.querySelector("#lineas-ia");
    const primary = lines?.querySelector(".lab-primary");
    const secondary = Array.from(lines?.querySelectorAll(".lab-secondary-card") ?? []);

    expect(page.querySelector("#investigacion")).toBeNull();
    expect(lines?.classList.contains("chapter--lab")).toBe(true);
    expect(lines?.getAttribute("data-chapter")).toBe("01");
    expect(lines?.querySelector("h2")?.textContent).toBe(
      "Tres líneas de trabajo con IA.",
    );
    expect(text(lines?.querySelector(".eyebrow"))).toBe(
      "Línea transversal · Laboratorio y Cuaderno",
    );
    expect(text(lines)).toContain("forma parte de la construcción de Qurtuba");
    expect(primary?.querySelector("h3")?.textContent).toBe("Desarrollo agéntico");
    expect(text(primary)).toContain(
      "Qurtuba GeoHub se está construyendo con el apoyo activo de la inteligencia artificial mediante un enfoque de desarrollo agéntico.",
    );
    expect(text(primary)).toContain(
      "Los agentes participan en distintas fases de ingeniería de software: análisis, especificación, planificación, programación, documentación y validación.",
    );
    expect(text(primary)).toContain(
      "La dirección técnica, las decisiones y la supervisión del proceso corresponden a una persona. La revisión y la validación final siguen siendo humanas.",
    );
    expect(primary?.querySelector("a")).toBeNull();
    expect(text(lines?.querySelector(".lab-primary .lab-note"))).toContain(
      "Criterio y supervisión humana. La IA amplía la capacidad de trabajo",
    );
    expect(secondary.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "IA aplicada a SIG y análisis geográfico",
      "IA integrada en la plataforma",
    ]);
    expect(text(secondary[0])).toContain("transferencia profesional");
    expect(text(secondary[1])).toContain("No hay funcionalidades de IA comprometidas");
    expect(text(secondary[1])).toContain("asistentes conversacionales en producción");
    expect(text(page)).not.toContain("Otras líneas de IA");
    expect(page.querySelector(".build-references a")?.getAttribute("href")).toContain(
      "/blob/master/docs/ai-development.md",
    );
  });

  it("states the editorial criterion of Cuaderno in the AI section", () => {
    const note = render().querySelector("#lineas-ia .lab-secondary-grid > .lab-note");

    expect(note?.querySelector("h3")?.textContent).toBe(
      "Criterio editorial del Cuaderno.",
    );
    expect(text(note)).toContain(
      "No publica automáticamente actividad de redes sociales, no reproduce artículos completos sin revisar derechos y edición y no se convierte en un diario de commits. Cada texto debe aportar conocimiento reutilizable.",
    );
    expect(text(note)).toContain(
      "Una pieza de demostración publicada y un flujo editorial en evolución. El Cuaderno crecerá con metodologías, casos y aprendizajes del proyecto.",
    );
  });

  it("numbers four sections whose index entries match their anchors", () => {
    const page = render();
    const links = Array.from(page.querySelectorAll(".chapter-index a"));

    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#lineas-ia",
      "#ciclo",
      "#entorno",
      "#supervision",
    ]);
    links.forEach((link, index) => {
      const target = page.querySelector(link.getAttribute("href") ?? "");
      const number = String(index + 1).padStart(2, "0");
      expect(target?.getAttribute("data-chapter")).toBe(number);
      expect(link.querySelector(".chapter-index__number")?.textContent).toBe(number);
    });
  });

  it("links from the footer but not from the main navigation", () => {
    const page = render();
    const footerLink = page.querySelector(
      ".site-footer a[href='./como-se-construye.html']",
    );
    const nav = page.querySelector(".site-nav");

    expect(footerLink?.textContent).toBe("Cómo se construye Qurtuba");
    expect(text(nav)).not.toContain("Cómo se construye");
    expect(page.querySelectorAll(".chapter-index a")).toHaveLength(4);
  });
});
