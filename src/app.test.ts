import { describe, expect, it } from "vitest";
import { renderApp } from "./app";

describe("renderApp", () => {
  it("renders the project name and preparation status", () => {
    const root = document.createElement("div");

    renderApp(root);

    expect(root.querySelector("main h1")?.textContent).toBe("Qurtuba Geohub");
    expect(root.querySelector("main p")?.textContent).toBe(
      "Plataforma en preparación.",
    );
  });
});
