import { describe, expect, it } from "vitest";
import { renderFicha } from "./ficha";
import { LOD1_DATUM_NOTE } from "./viewer-capabilities";

function render(id: string | null): HTMLElement {
  const root = document.createElement("div");
  renderFicha(root, id);
  return root;
}

describe("renderFicha", () => {
  it("renders the Explorador sheet with its usage, scope and provenance", () => {
    const root = render("explorador");

    expect(root.querySelector("h1")?.textContent).toBe("Explorador");
    expect(root.querySelector(".eyebrow")?.textContent).toBe("Aplicación");
    expect(root.querySelector(".sheet-task")?.textContent).toContain(
      "datos abiertos de Córdoba",
    );
    expect(root.querySelector('[aria-labelledby="sheet-como-se-usa"]')).not.toBeNull();
    expect(root.querySelector('[aria-labelledby="sheet-alcance"]')).not.toBeNull();
    expect(
      root.querySelector('[aria-labelledby="sheet-datos"]')?.textContent,
    ).toContain("PNOA");
    expect(
      root.querySelector('[aria-labelledby="sheet-limitaciones"]')?.textContent,
    ).toContain("no tienen en cuenta cuestas ni alturas");
    expect(root.querySelector("#sheet-vistas-title")?.textContent).toBe(
      "Vistas y herramientas",
    );
    expect(
      root.querySelector('[aria-labelledby="sheet-vistas-title"]')?.textContent,
    ).toContain("Catálogo de datos abiertos");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(root.querySelectorAll(".site-header a")[1]?.getAttribute("href")).toBe("./");
    // El Explorador es solo 2D: la ficha no promete 3D ni teselas PNOA.
    const vistas = root.querySelector(
      '[aria-labelledby="sheet-vistas-title"]',
    )?.textContent;
    expect(vistas).toContain("Vista 2D");
    expect(vistas).not.toContain("Vista 3D");
    expect(vistas).not.toContain("Modelo fotográfico");
    expect(root.textContent).not.toContain("Capacidad del visor");
    expect(document.title).toBe("Explorador · Qurtuba GeoHub");
  });

  it("renders the Gemelo urbano sheet with its link and the datum note", () => {
    const root = render("gemelo-urbano");

    expect(root.querySelector("h1")?.textContent).toBe("Gemelo urbano");
    expect(root.querySelector(".eyebrow")?.textContent).toBe("Aplicación");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./gemelo.html",
    );
    expect(
      root.querySelector('[aria-labelledby="sheet-limitaciones"]')?.textContent,
    ).toContain(LOD1_DATUM_NOTE);
    expect(
      root.querySelector('[aria-labelledby="sheet-vistas-title"]')?.textContent,
    ).toContain("Edificios en 3D");
    expect(
      root.querySelector('[aria-labelledby="sheet-alcance"]')?.textContent,
    ).not.toContain("excluyentes");
    expect(document.title).toBe("Gemelo urbano · Qurtuba GeoHub");
  });

  it.each(["explorador", "gemelo-urbano", "vista-aerea-3d"])(
    "renders the eight sections of %s in order, with its tasks",
    (id) => {
      const root = render(id);
      const secciones = [...root.querySelectorAll("article h2")].map(
        (titulo) => titulo.textContent,
      );
      const permite = [
        ...root.querySelectorAll('[aria-labelledby="sheet-que-permite"] li'),
      ];
      const usa = [
        ...root.querySelectorAll('[aria-labelledby="sheet-como-se-usa"] h3'),
      ];

      expect(secciones).toEqual([
        "Qué permite",
        "Cómo se usa",
        "Vistas y herramientas",
        "Alcance",
        "Datos y procedencia",
        "Limitaciones",
        "Historial de cambios",
        "Próximos pasos",
      ]);
      expect(usa.map((h3) => h3.textContent)).toEqual(
        permite.map((li) => li.textContent),
      );
    },
  );

  it("keeps the technical text folded and the key warnings visible", () => {
    const visible = (id: string): string => {
      const root = render(id);
      root.querySelectorAll("details").forEach((nodo) => nodo.remove());
      return root.textContent ?? "";
    };

    expect(visible("explorador")).toContain("Las medidas se toman sobre el plano");
    expect(visible("gemelo-urbano")).toContain("Los volúmenes son aproximados");
    expect(visible("vista-aerea-3d")).toContain("no es una altitud");
    for (const details of render("gemelo-urbano").querySelectorAll("details")) {
      expect(details.open).toBe(false);
      expect(details.querySelector("summary")).not.toBeNull();
    }
  });

  it("shows the version, dated history and descriptive links", () => {
    const root = render("gemelo-urbano");
    const enlace = root.querySelector('a[href="#sheet-historial"]');
    const historial = root.querySelector('[aria-labelledby="sheet-historial"]')!;

    expect(root.querySelector(".sheet-version")?.textContent).toMatch(
      /^Versión \d{4}\.\d{2}\.\d{2} · Historial de cambios$/,
    );
    expect(enlace).not.toBeNull();
    expect(root.querySelector("#sheet-historial")).not.toBeNull();
    expect(historial.querySelector("time")?.getAttribute("datetime")).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );
    expect(historial.querySelector('a[href$="/pull/348"]')?.textContent).toBe(
      "PR #348",
    );
    expect(historial.textContent).toContain("un único visor");
  });

  it("separates planned work from ideas", () => {
    const proximos = render("vista-aerea-3d").querySelector(
      '[aria-labelledby="sheet-proximos"]',
    )!;

    expect([...proximos.querySelectorAll("h3")].map((h3) => h3.textContent)).toEqual([
      "Planificado",
      "En estudio",
    ]);
    expect(proximos.textContent).toContain("Sin fecha comprometida");
    expect(proximos.textContent).toContain("Ideas sin aprobar");
    expect(proximos.textContent).toContain("Nada planificado por ahora.");
    expect(proximos.textContent).toContain("fachadas");
  });

  it("keeps the previous capability ids resolving to their application", () => {
    expect(render("mediciones").querySelector("h1")?.textContent).toBe("Explorador");
    expect(render("edificios-noroeste").querySelector("h1")?.textContent).toBe(
      "Gemelo urbano",
    );
  });

  it("lists the published applications when no sheet is requested", () => {
    const root = render(null);

    expect(root.querySelector("h1")?.textContent).toBe(
      "Aplicaciones de Qurtuba GeoHub",
    );
    const lista = root.querySelector('[aria-labelledby="sheet-aplicaciones-title"]');
    expect(lista?.textContent).toContain("Explorador");
    expect(lista?.textContent).toContain("Gemelo urbano");
    expect(lista?.textContent).toContain("Vista aérea 3D");
    expect(lista?.querySelectorAll('a[href="./vista-aerea-3d.html"]').length).toBe(1);
    expect(lista?.querySelectorAll('a[href="./visor.html"]').length).toBe(1);
    expect(lista?.querySelectorAll('a[href="./gemelo.html"]').length).toBe(1);
    expect(
      lista?.querySelectorAll('a[href="./ficha.html?app=explorador"]').length,
    ).toBe(1);
    expect(lista?.textContent?.match(/Versión \d{4}\.\d{2}\.\d{2}/g)).toHaveLength(3);
    expect(root.querySelector(".sheet-task")?.textContent).toContain("en 3D");
    expect(document.title).toBe("Aplicaciones · Qurtuba GeoHub");
  });

  it("renders the Vista aérea 3D sheet with coverage, source and Z caveat", () => {
    const root = render("vista-aerea-3d");

    expect(root.querySelector("h1")?.textContent).toBe("Vista aérea 3D");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./vista-aerea-3d.html",
    );
    expect(
      root.querySelector('[aria-labelledby="sheet-alcance"]')?.textContent,
    ).toContain("AND_2025_14021_COR");
    expect(
      root.querySelector('[aria-labelledby="sheet-datos"]')?.textContent,
    ).toContain("servicios3d.idee.es");
    expect(
      root.querySelector('[aria-labelledby="sheet-limitaciones"]')?.textContent,
    ).toContain("Z devuelta por PNOA 3D");
    expect(document.title).toBe("Vista aérea 3D · Qurtuba GeoHub");
  });

  it("shows a recoverable state when the application does not exist", () => {
    for (const id of ["desconocida"]) {
      const root = render(id);

      expect(root.querySelector("h1")?.textContent).toBe("Aplicación no encontrada");
      expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
        "./visor.html",
      );
      expect(document.title).toBe("Aplicación no encontrada · Qurtuba GeoHub");
    }
  });
});
