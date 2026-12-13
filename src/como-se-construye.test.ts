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
  it(
    "explains the current agentic development method without claiming autonomy",
    () => {
      const root = render();
      const hero = root.querySelector(".build-hero");

      expect(root.querySelector("main h1")?.textContent).toContain(
        "con IA y criterio humano",
      );
      expect(text(hero)).toContain(
        "responsabilidad sobre el resultado siguen siendo humanas",
      );
      expect(root.querySelectorAll(".build-steps > li")).toHaveLength(8);
      expect(text(root.querySelector("#ciclo"))).toContain(
        "Un Issue abierto no la activa por sí solo",
      );
      expect(text(root.querySelector("#ciclo"))).toContain(
        "Los agentes no aprueban ni integran",
      );
    },
  );

  it("describes the harness as a provider-neutral working environment", () => {
    const root = render();
    const environment = root.querySelector("#entorno");

    expect(text(environment)).toContain("Instrucciones y límites");
    expect(text(environment)).toContain("Contexto y documentación");
    expect(text(environment)).toContain("Procedimientos y herramientas");
    expect(text(environment)).toContain("Controles de calidad");
    expect(text(environment)).toContain("harness");
    expect(text(environment)).not.toContain("Claude");
    expect(text(environment)).not.toContain("OpenAI");
  });

  it("keeps human responsibility distinct from automated checks", () => {
    const root = render();
    const supervision = root.querySelector("#supervision");

    expect(text(supervision)).toContain("Aprobar especificaciones");
    expect(text(supervision)).toContain("decidir la integración");
    expect(text(supervision)).toContain("validación geoespacial");
    expect(text(supervision)).toContain("no certifica por sí sola");
  });

  it("separates GIS experimentation from possible platform AI", () => {
    const root = render();
    const research = root.querySelector("#investigacion");

    expect(text(research)).toContain("IA aplicada a SIG y análisis geográfico");
    expect(text(research)).toContain("Posibilidad exploratoria");
    expect(text(research)).toContain("No es una capacidad comprometida");
    expect(text(research)).toContain(
      "no se plantea actualmente un asistente conversacional",
    );
  });

  it("is linked from the shared footer but not from the main navigation", () => {
    const root = render();

    expect(
      root.querySelector(".site-footer a[href='./como-se-construye.html']")
        ?.textContent,
    ).toBe("Cómo se construye Qurtuba");
    expect(root.querySelector(".site-nav")?.textContent).not.toContain(
      "Cómo se construye",
    );
    expect(root.querySelectorAll(".chapter-index a")).toHaveLength(4);
  });

  it("uses the shared editorial chrome and accessible section links", () => {
    const root = render();

    expect(root.querySelector(".site-header .wordmark")?.textContent).toBe(
      "Qurtuba GeoHub",
    );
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
