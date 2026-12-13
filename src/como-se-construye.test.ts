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

    expect(page.querySelectorAll(".build-steps li")).toHaveLength(8);
    expect(text(page.querySelector("#ciclo"))).toContain("autorización humana");
    expect(text(page.querySelector("#ciclo"))).toContain("Pull Request");
  });

  it("explains the harness and human supervision", () => {
    const page = render();

    expect(text(page.querySelector("#entorno"))).toContain("harness");
    expect(text(page.querySelector("#supervision"))).toContain(
      "Validación geoespacial",
    );
  });

  it("keeps the two other AI lines clearly differentiated", () => {
    const page = render();
    const research = text(page.querySelector("#investigacion"));

    expect(research).toContain("IA aplicada a SIG");
    expect(research).toContain("Posibilidad exploratoria");
    expect(research).toContain("asistente conversacional");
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
