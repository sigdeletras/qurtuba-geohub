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
    expect(page.querySelector(".build-flow__connections")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(page.querySelector(".build-flow__return")).not.toBeNull();
  });

  it("explains the harness and human supervision", () => {
    const page = render();

    expect(text(page.querySelector("#entorno"))).toContain("harness");
    expect(text(page.querySelector("#supervision"))).toContain(
      "Validación geoespacial",
    );
  });

  it("focuses the page on agentic development and removes the other AI lines", () => {
    const page = render();

    expect(page.querySelector("#investigacion")).toBeNull();
    expect(page.querySelectorAll(".chapter-index a")).toHaveLength(3);
    expect(text(page)).not.toContain("Otras líneas de IA");
    expect(text(page)).not.toContain("IA aplicada a SIG");
    expect(text(page)).not.toContain("IA integrada en la plataforma");
    expect(page.querySelector(".build-references a")?.getAttribute("href")).toContain(
      "/blob/master/docs/ai-development.md",
    );
  });

  it("links from the footer but not from the main navigation", () => {
    const page = render();
    const footerLink = page.querySelector(
      ".site-footer a[href='./como-se-construye.html']",
    );
    const nav = page.querySelector(".site-nav");

    expect(footerLink?.textContent).toBe("Cómo se construye Qurtuba");
    expect(text(nav)).not.toContain("Cómo se construye");
    expect(page.querySelectorAll(".chapter-index a")).toHaveLength(3);
  });
});
