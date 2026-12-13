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

function contains(element: Element | null | undefined, value: string): void {
  expect(text(element)).toContain(value);
}

describe("renderComoSeConstruye", () => {
  it("covers the cycle and its human approval gates", () => {
    const root = render();
    const cycle = root.querySelector("#ciclo");

    expect(root.querySelectorAll(".build-steps > li")).toHaveLength(8);
    contains(cycle, "Un Issue abierto no la activa por sí solo");
    contains(cycle, "Los agentes no aprueban ni integran");
  });

  it("describes a provider-neutral harness", () => {
    const environment = render().querySelector("#entorno");

    contains(environment, "Instrucciones y límites");
    contains(environment, "Contexto y documentación");
    contains(environment, "Procedimientos y herramientas");
    contains(environment, "Controles de calidad");
    contains(environment, "harness");
    expect(text(environment)).not.toContain("Claude");
    expect(text(environment)).not.toContain("OpenAI");
  });

  it("separates human decisions from automated checks", () => {
    const supervision = render().querySelector("#supervision");

    contains(supervision, "Aprobar especificaciones");
    contains(supervision, "decidir la integración");
    contains(supervision, "validación geoespacial");
    contains(supervision, "no certifica por sí sola");
  });

  it("distinguishes GIS research from possible platform AI", () => {
    const research = render().querySelector("#investigacion");

    contains(research, "IA aplicada a SIG y análisis geográfico");
    contains(research, "Posibilidad exploratoria");
    contains(research, "No es una capacidad comprometida");
    contains(research, "asistente conversacional");
  });

  it("keeps the page in the footer, not the main navigation", () => {
    const root = render();
    const footerLink = root.querySelector(
      ".site-footer a[href='./como-se-construye.html']",
    );

    const nav = root.querySelector(".site-nav");

    expect(footerLink?.textContent).toBe("Cómo se construye Qurtuba");
    expect(text(nav)).not.toContain("Cómo se construye");
    expect(root.querySelectorAll(".chapter-index a")).toHaveLength(4);
  });

  it("reuses the shared chrome and section navigation", () => {
    const root = render();

    expect(
      root.querySelector(".site-header .wordmark")?.textContent,
    ).toBe("Qurtuba GeoHub");
    expect(root.querySelector(".site-footer .footer-wordmark")).not.toBeNull();
    expect(
      Array.from(root.querySelectorAll(".chapter-index a")).map((link) =>
        link.getAttribute("href"),
      ),
    ).toEqual(["#ciclo", "#entorno", "#supervision", "#investigacion"]);
    expect(root.querySelectorAll("h1")).toHaveLength(1);
    expect(root.querySelectorAll("h2[id]")).toHaveLength(4);
  });
});
