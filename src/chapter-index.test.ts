import { describe, expect, it } from "vitest";
import { initChapterIndex, resolveChapterTone } from "./chapter-index";

function chapter(className: string): HTMLElement {
  const element = document.createElement("section");
  element.className = className;
  return element;
}

function rect(top: number): DOMRect {
  return {
    top,
    bottom: top,
    height: 0,
    left: 0,
    right: 0,
    width: 0,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

describe("resolveChapterTone", () => {
  it("keeps the paper surface for light chapters", () => {
    expect(resolveChapterTone(chapter("chapter chapter--paper"))).toBe("paper");
    expect(resolveChapterTone(chapter("chapter chapter--mist"))).toBe("paper");
  });

  it("switches to the contrast tone for laboratory and dark chapters", () => {
    expect(resolveChapterTone(chapter("chapter chapter--lab"))).toBe("lab");
    expect(resolveChapterTone(chapter("chapter chapter--dark"))).toBe("dark");
  });
});

describe("initChapterIndex", () => {
  function renderIndex(): HTMLElement {
    const root = document.createElement("div");
    root.innerHTML = `
      <nav class="chapter-index">
        <ol>
          <li><a href="#proyecto">Proyecto</a></li>
          <li><a href="#laboratorio">Laboratorio</a></li>
          <li><a href="#principios">Principios</a></li>
        </ol>
      </nav>
      <section id="proyecto" class="chapter chapter--paper"></section>
      <section id="laboratorio" class="chapter chapter--lab"></section>
      <section id="principios" class="chapter chapter--dark"></section>
    `;
    return root;
  }

  it("marks the chapter under the band and adopts its tone", () => {
    const root = renderIndex();
    root.querySelector("#proyecto")!.getBoundingClientRect = () => rect(-900);
    root.querySelector("#laboratorio")!.getBoundingClientRect = () => rect(0);
    root.querySelector("#principios")!.getBoundingClientRect = () => rect(900);

    initChapterIndex(root);

    const nav = root.querySelector<HTMLElement>(".chapter-index");
    expect(nav?.dataset.tone).toBe("lab");
    expect(
      root.querySelector('a[href="#laboratorio"]')?.getAttribute("aria-current"),
    ).toBe("location");
    expect(
      root.querySelector('a[href="#proyecto"]')?.getAttribute("aria-current"),
    ).toBeNull();
  });

  it("keeps the default paper tone before reaching the first chapter", () => {
    const root = renderIndex();
    for (const id of ["proyecto", "laboratorio", "principios"]) {
      root.querySelector(`#${id}`)!.getBoundingClientRect = () => rect(1200);
    }

    initChapterIndex(root);

    expect(root.querySelector<HTMLElement>(".chapter-index")?.dataset.tone).toBe(
      "paper",
    );
    expect(root.querySelector(".chapter-index a[aria-current]")).toBeNull();
  });
});
