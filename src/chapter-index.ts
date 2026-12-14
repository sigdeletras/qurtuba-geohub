export type ChapterTone = "paper" | "lab" | "dark";

/**
 * Deriva el tono del índice del capítulo que queda bajo la franja sticky.
 * Los capítulos claros comparten el tono papel; el laboratorio y el cierre
 * oscuro invierten el índice para no dejar una banda clara sobre superficies
 * de contraste.
 */
export function resolveChapterTone(target: Element): ChapterTone {
  if (target.classList.contains("chapter--lab")) {
    return "lab";
  }

  if (target.classList.contains("chapter--dark")) {
    return "dark";
  }

  return "paper";
}

export function initChapterIndex(root: HTMLElement): void {
  const nav = root.querySelector<HTMLElement>(".chapter-index");
  if (!nav) {
    return;
  }

  const items = Array.from(nav.querySelectorAll<HTMLAnchorElement>("a"))
    .map((link) => {
      const href = link.getAttribute("href") ?? "";
      const target = href.startsWith("#")
        ? root.querySelector<HTMLElement>(href)
        : null;
      return target ? { link, target } : null;
    })
    .filter(
      (item): item is { link: HTMLAnchorElement; target: HTMLElement } => item !== null,
    );

  if (items.length === 0) {
    return;
  }

  let frame = 0;

  const update = () => {
    frame = 0;
    const threshold = nav.offsetHeight + 24;
    let current: (typeof items)[number] | null = null;

    for (const item of items) {
      if (item.target.getBoundingClientRect().top <= threshold) {
        current = item;
      }
    }

    for (const item of items) {
      if (item === current) {
        item.link.setAttribute("aria-current", "location");
      } else {
        item.link.removeAttribute("aria-current");
      }
    }

    nav.dataset.tone = current ? resolveChapterTone(current.target) : "paper";
  };

  const schedule = () => {
    if (frame !== 0) {
      return;
    }
    frame = window.requestAnimationFrame(update);
  };

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  update();
}
