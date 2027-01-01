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
      "La programación de Qurtuba GeoHub se apoya en agentes de IA, un enfoque conocido como desarrollo agéntico.",
    );
    expect(text(primary)).toContain(
      "Los agentes participan en el análisis, la especificación, la planificación, la programación, la documentación y la validación.",
    );
    expect(text(primary)).toContain(
      "Una persona lleva la dirección técnica, decide y supervisa el proceso. También hace la revisión y la validación final.",
    );
    expect(primary?.querySelector("a")).toBeNull();
    expect(text(lines?.querySelector(".lab-primary .lab-note"))).toContain(
      "Lo que depende de una persona. El conocimiento geográfico, el criterio técnico",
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
      "Cada artículo debe contar algo útil para otras personas. No se vuelca actividad de redes sociales ni listas de commits, y antes de reproducir un artículo completo se revisan los derechos y la edición.",
    );
    expect(text(note)).toContain(
      "El primer artículo cuenta el origen del proyecto. Después llegarán metodologías, casos y aprendizajes.",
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
