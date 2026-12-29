import { describe, expect, it } from "vitest";
import { ESTADO_ELEMENTOS, GLOSARIO, SIGNIFICADO_ESTADOS, renderApp } from "./app";
import { getAplicacionesDisponibles } from "./viewer-apps";

function render(): HTMLElement {
  const root = document.createElement("div");
  renderApp(root);
  return root;
}

function text(element: Element | null | undefined): string {
  return element?.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

describe("renderApp", () => {
  it("presents the territorial purpose and the main access to the viewer", () => {
    const root = render();

    expect(root.querySelector("header .wordmark")?.textContent).toBe("Qurtuba GeoHub");
    expect(root.querySelector("main h1")?.textContent).toBe(
      "Comprender Córdoba a través de sus (geo)datos.",
    );
    expect(root.querySelector(".hero-copy")?.textContent).toContain(
      "plataforma abierta para explorar, analizar y experimentar",
    );
    expect(root.querySelector(".hero-copy")?.textContent).toContain(
      "gemelo digital urbano",
    );
    expect(root.querySelector(".hero-copy a")?.getAttribute("href")).toBe(
      "https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos",
    );
    expect(root.querySelector(".primary-link")?.textContent).toBe("Explorador");
    expect(root.querySelector(".primary-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(root.querySelector(".secondary-link")?.getAttribute("href")).toBe(
      "#plataforma",
    );
    expect(root.querySelector(".hero-status")).toBeNull();
    const contours = root.querySelector(".hero-contours");
    expect(contours?.getAttribute("aria-hidden")).toBe("true");
    expect(contours?.querySelector(".hero-contours__ink")).not.toBeNull();
    expect(root.querySelectorAll("img")).toHaveLength(0);
  });

  it("groups the landing into six chapters with a sticky numbered index", () => {
    const root = render();
    const chapters = Array.from(root.querySelectorAll(".chapter"));
    const indexLinks = Array.from(root.querySelectorAll(".chapter-index a"));

    expect(chapters).toHaveLength(6);
    expect(chapters.map((chapter) => chapter.getAttribute("data-chapter"))).toEqual([
      "01",
      "02",
      "03",
      "04",
      "05",
      "06",
    ]);
    expect(root.querySelectorAll(".chapter-number")).toHaveLength(0);
    expect(chapters.map((chapter) => chapter.querySelector("h2")?.id)).toEqual([
      "proyecto-title",
      "plataforma-title",
      "laboratorio-title",
      "capacidades-title",
      "cuaderno-title",
      "principios-title",
    ]);
    expect(indexLinks.map((link) => link.getAttribute("href"))).toEqual([
      "#proyecto",
      "#plataforma",
      "#laboratorio",
      "#capacidades",
      "#cuaderno",
      "#principios",
    ]);
    expect(indexLinks).toHaveLength(6);
    expect(root.querySelector(".chapter-strata")).toBeNull();
  });

  it("explains the five platform scopes with their real state", () => {
    const root = render();
    const cards = Array.from(root.querySelectorAll(".scope-card"));

    expect(cards).toHaveLength(5);
    expect(cards.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "Datos",
      "Explorar",
      "Analizar",
      "Laboratorio",
      "Cuaderno",
    ]);
    expect(
      cards.map((card) => card.querySelector(".scope-status")?.textContent),
    ).toEqual([
      ESTADO_ELEMENTOS.datos,
      ESTADO_ELEMENTOS.explorar,
      ESTADO_ELEMENTOS.analizar,
      ESTADO_ELEMENTOS.laboratorio,
      ESTADO_ELEMENTOS.cuaderno,
    ]);
    expect(cards[3]?.classList.contains("scope-card-lab")).toBe(true);
    expect(cards[1]?.querySelector(".card-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(cards[4]?.querySelector(".card-link")?.getAttribute("href")).toBe(
      "./cuaderno/",
    );
    expect(root.querySelector(".section-intro")?.textContent).toContain(
      "Los estados indican la situación real",
    );
  });

  it("summarises the AI chapter and links to how Qurtuba is built", () => {
    const root = render();
    const lab = root.querySelector("#laboratorio");
    const paragraphs = Array.from(lab?.querySelectorAll("p:not(.eyebrow)") ?? []);
    const links = Array.from(lab?.querySelectorAll("a") ?? []);

    expect(lab?.classList.contains("chapter--lab")).toBe(true);
    expect(lab?.querySelector("h2")?.textContent).toBe("IA en Qurtuba");
    expect(text(lab?.querySelector(".eyebrow"))).toBe(
      "Línea transversal · Laboratorio",
    );
    expect(paragraphs.map((p) => text(p))).toEqual([
      "La inteligencia artificial forma parte de cómo construimos Qurtuba, con dirección y validación humanas, y abre nuevas posibilidades de experimentación en el ámbito geoespacial. No hay funcionalidades de IA comprometidas ni asistentes conversacionales en producción.",
    ]);
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute("href")).toBe("./como-se-construye.html");
    expect(text(links[0])).toBe("Cómo se construye Qurtuba →");
    expect(lab?.querySelector(".chapter-summary")).not.toBeNull();
  });

  it("moves the AI lines out of the landing", () => {
    const content = text(render().querySelector("main"));

    expect(content).not.toContain("Desarrollo agéntico");
    expect(content).not.toContain("IA aplicada a SIG");
    expect(content).not.toContain("IA integrada en la plataforma");
    expect(content).not.toContain("Criterio y supervisión humana");
    expect(render().querySelector(".ai-line")).toBeNull();
  });

  it("presents the published applications with canonical links and sheets", () => {
    const root = render();
    const cards = root.querySelectorAll(".app-card");

    expect(root.textContent).not.toContain("Aplicaciones del visor");
    expect(root.textContent).not.toContain("visor único");
    expect(cards).toHaveLength(getAplicacionesDisponibles().length);
    expect(cards[0]?.querySelector(".card-number")?.textContent).toBe("Aplicación");
    expect(cards[0]?.querySelector("h4")?.textContent).toBe("Explorador");
    expect(cards[0]?.querySelector(".card-status")?.textContent).toBe("Disponible");
    expect(
      cards[0]?.querySelectorAll(".app-card-actions a")[0]?.getAttribute("href"),
    ).toBe("./visor.html");
    expect(
      cards[0]?.querySelectorAll(".app-card-actions a")[1]?.getAttribute("href"),
    ).toBe("./ficha.html?app=explorador");
    expect(cards[1]?.querySelector("h4")?.textContent).toBe("Gemelo urbano");
    expect(
      cards[1]?.querySelectorAll(".app-card-actions a")[0]?.getAttribute("href"),
    ).toBe("./gemelo.html");
    expect(
      cards[1]?.querySelectorAll(".app-card-actions a")[1]?.getAttribute("href"),
    ).toBe("./ficha.html?app=gemelo-urbano");
    expect(cards[2]?.querySelector("h4")?.textContent).toBe("Vista aérea 3D");
    expect(
      cards[2]?.querySelectorAll(".app-card-actions a")[0]?.getAttribute("href"),
    ).toBe("./vista-aerea-3d.html");
    expect(
      cards[2]?.querySelectorAll(".app-card-actions a")[1]?.getAttribute("href"),
    ).toBe("./ficha.html?app=vista-aerea-3d");
    getAplicacionesDisponibles().forEach((aplicacion, indice) => {
      expect(cards[indice]?.querySelector("h4")?.textContent).toBe(aplicacion.nombre);
      expect(
        cards[indice]?.querySelector(".app-card-actions a")?.getAttribute("href"),
      ).toBe(`./${aplicacion.entrada}`);
    });
    expect(root.querySelector("#capacidades-visor-title")?.textContent).toBe(
      "Cada aplicación, para una tarea.",
    );
    const intro = root.querySelector(".apps-intro");
    expect(intro?.querySelector('a[href="./visor.html"]')).not.toBeNull();
    expect(intro?.querySelector('a[href="./gemelo.html"]')).not.toBeNull();
    expect(intro?.querySelector('a[href="./vista-aerea-3d.html"]')).not.toBeNull();
  });

  it("separates available capabilities from pending work and undelimited areas", () => {
    const root = render();
    const capabilities = Array.from(root.querySelectorAll(".capability-card"));

    expect(capabilities).toHaveLength(3);
    expect(
      capabilities.map((card) => card.querySelector(".card-status")?.textContent),
    ).toEqual([
      ESTADO_ELEMENTOS.buscador,
      ESTADO_ELEMENTOS.cuaderno,
      ESTADO_ELEMENTOS.catalogo,
    ]);
    expect(capabilities.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "Buscador y geolocalizador",
      "Sección editorial",
      "Catálogo de datos",
    ]);

    const areasNote = text(root.querySelector(".areas-note"));
    expect(areasNote).toContain("sigue pendiente");
    expect(areasNote).toContain("ámbito municipal");

    const pendingNote = text(root.querySelector(".pending-note"));
    expect(pendingNote).toContain("Observatorio de datos abiertos");
    expect(pendingNote).not.toContain("Catálogo y observatorio");
    expect(pendingNote).toContain("Información IoT y otras capas temáticas");
    expect(pendingNote).not.toContain("Edificios LOD1");
    expect(pendingNote).toContain("Indicadores y análisis territorial");
    expect(pendingNote).not.toContain("IA en producción");
  });

  it("presents the data catalogue as the third capability", () => {
    const root = render();
    const card = root.querySelectorAll("#capacidades .capability-card")[2] ?? null;

    expect(text(root.querySelector("#capacidades h2"))).toBe("Lo que ya puedes hacer.");
    expect(text(card?.querySelector("h3"))).toBe("Catálogo de datos");
    expect(text(card?.querySelector("p"))).toBe(
      "Listado de datos abiertos de Córdoba con la procedencia y la licencia de cada conjunto, que puedes filtrar por temática, abrir en el Explorador o descargar en GeoJSON (un formato abierto de datos geográficos).",
    );
    const links = card?.querySelectorAll("a") ?? [];
    expect(links).toHaveLength(1);
    expect(text(links[0])).toBe("Abrir el catálogo");
    expect(links[0]?.getAttribute("href")).toBe("./catalogo.html");
    expect(text(card)).not.toMatch(/\d/);
  });

  it("takes the catalogue card status from ESTADO_ELEMENTOS", () => {
    const status = () =>
      render()
        .querySelectorAll("#capacidades .capability-card")[2]
        ?.querySelector(".card-status") ?? null;

    expect(ESTADO_ELEMENTOS.catalogo).toBe("Disponible");
    expect(text(status())).toBe(ESTADO_ELEMENTOS.catalogo);
    expect(status()?.classList.contains("card-status-available")).toBe(true);

    const estados = ESTADO_ELEMENTOS as { catalogo: string };
    const original = estados.catalogo;
    try {
      estados.catalogo = "Planificado";
      expect(text(status())).toBe("Planificado");
      expect(status()?.classList.contains("card-status-available")).toBe(false);
    } finally {
      estados.catalogo = original;
    }
  });

  it("uses a single status vocabulary with one legend", () => {
    const root = render();
    const permitidos = Object.keys(SIGNIFICADO_ESTADOS);
    const etiquetas = [
      ...root.querySelectorAll(".scope-status, .card-status, .pending-status"),
      ...root.querySelectorAll(".status-legend dt"),
    ].map((element) => text(element));

    expect(etiquetas.length).toBeGreaterThan(0);
    for (const etiqueta of etiquetas) {
      expect(permitidos).toContain(etiqueta);
    }
    const legends = root.querySelectorAll(".status-legend");
    expect(legends).toHaveLength(1);
    expect(legends[0]?.closest("#plataforma")).not.toBeNull();
    expect(
      Array.from(legends[0]?.querySelectorAll("dt") ?? []).map((dt) => text(dt)),
    ).toEqual(permitidos);
    for (const antigua of ["Propuesto", "En evolución", "En preparación"]) {
      expect(text(root)).not.toContain(antigua);
    }
    expect(text(root)).not.toContain("Catálogo en preparación");
    expect(text(root.querySelector(".scope-card"))).not.toContain("En preparación");
  });

  it("renders every status from the single source", () => {
    const root = render();
    const ambitos = Array.from(root.querySelectorAll(".scope-card"));
    const claves = [
      "datos",
      "explorar",
      "analizar",
      "laboratorio",
      "cuaderno",
    ] as const;
    claves.forEach((clave, indice) => {
      expect(text(ambitos[indice]?.querySelector(".scope-status"))).toBe(
        ESTADO_ELEMENTOS[clave],
      );
    });

    const pendientes = Array.from(root.querySelectorAll(".pending-note li"));
    const clavesPendientes = ["observatorio", "iot", "analizar"] as const;
    expect(pendientes).toHaveLength(clavesPendientes.length);
    clavesPendientes.forEach((clave, indice) => {
      expect(text(pendientes[indice]?.querySelector(".pending-status"))).toBe(
        ESTADO_ELEMENTOS[clave],
      );
    });
    expect(text(ambitos[2]?.querySelector(".scope-status"))).toBe(
      text(pendientes[2]?.querySelector(".pending-status")),
    );

    expect(ESTADO_ELEMENTOS.explorar).toBe("Disponible");
    expect(ESTADO_ELEMENTOS.cuaderno).toBe("Disponible");
  });

  it("links the laboratory card to the AI chapter", () => {
    const root = render();
    const laboratorio = root.querySelector(".scope-card-lab .card-link");

    expect(laboratorio?.getAttribute("href")).toBe("#laboratorio");
    expect(text(laboratorio)).toContain("IA en Qurtuba");
  });

  it("no longer refers to a single viewer", () => {
    const content = text(render()).toLowerCase();

    expect(content).not.toContain("el visor");
    expect(content).not.toContain("visor único");
    expect(content).not.toContain("probar en el visor");
  });

  it("corrects the project and capabilities wording", () => {
    const root = render();

    expect(text(root.querySelector("#proyecto"))).toContain(
      "Un gemelo digital urbano requiere",
    );
    expect(text(root.querySelector("#proyecto"))).toContain(
      "Qurtuba GeoHub reúne información geoespacial sobre la ciudad de Córdoba (España) para facilitar su consulta, comparación y reutilización.",
    );
    expect(text(root.querySelector("#proyecto"))).toContain(
      "El proyecto conecta datos abiertos publicados por entidades públicas, representación cartográfica",
    );
    expect(text(root.querySelector("#capacidades .section-intro"))).toContain(
      "Aquí encuentras las capacidades que ya puedes usar",
    );
  });

  it("keeps the hero copy and actions literal", () => {
    const root = render();

    expect(text(root.querySelector(".hero-copy"))).toBe(
      "Una plataforma abierta para explorar, analizar y experimentar con información geoespacial de Córdoba. Un laboratorio de datos territoriales y desarrollo progresivo del gemelo digital urbano.",
    );
    const acciones = Array.from(root.querySelectorAll(".hero-actions a"));
    expect(acciones.map((link) => [text(link), link.getAttribute("href")])).toEqual([
      ["Explorador", "./visor.html"],
      ["Gemelo urbano", "./gemelo.html"],
      ["Cuaderno", "./cuaderno/"],
      ["Cómo se organiza", "#plataforma"],
    ]);
  });

  it("offers one filled access, two outlined accesses and a reading link in the hero", () => {
    const root = render();
    const hero = root.querySelector(".hero-actions");

    expect(hero?.querySelectorAll("a")).toHaveLength(4);
    expect(hero?.querySelectorAll(".primary-link")).toHaveLength(1);
    expect(hero?.querySelectorAll(".outline-link")).toHaveLength(2);
    expect(hero?.querySelectorAll(".secondary-link")).toHaveLength(1);
    expect(hero?.querySelector(".secondary-link")?.getAttribute("href")).toBe(
      "#plataforma",
    );
    expect(hero?.querySelectorAll("a[href='./visor.html']")).toHaveLength(1);
  });

  it("describes the demonstration areas by application", () => {
    const nota = text(render().querySelector(".areas-note"));

    expect(nota).toContain("Santa Cruz");
    expect(nota).toContain("Las Quemadas");
    expect(nota).toContain("Vista aérea 3D");
    expect(nota).toContain("sigue pendiente");
    expect(nota).not.toContain("barrios concretos");
  });

  it("keeps the professional origin in a secondary page without landing prominence", () => {
    const root = render();
    const originReference = root.querySelector(".origin-reference");

    expect(root.querySelector(".profile")).toBeNull();
    expect(root.querySelector(".profile-links")).toBeNull();
    expect(originReference?.querySelector("a")?.getAttribute("href")).toBe(
      "./origen.html",
    );
    expect(root.querySelector(".site-nav")?.textContent).toContain("Origen");
  });

  it("summarises Cuaderno as an editorial memory and links to it", () => {
    const root = render();
    const notebook = root.querySelector("#cuaderno");
    const paragraphs = Array.from(notebook?.querySelectorAll("p:not(.eyebrow)") ?? []);
    const links = Array.from(notebook?.querySelectorAll("a") ?? []);

    expect(notebook?.classList.contains("notebook")).toBe(true);
    expect(notebook?.querySelector("h2")?.textContent).toBe(
      "Memoria de método y aprendizaje.",
    );
    expect(paragraphs.map((p) => text(p))).toEqual([
      "Es la sección editorial de Qurtuba GeoHub. Recoge metodologías, experiencias profesionales, decisiones técnicas, formación y aplicaciones de la IA a los SIG con contexto y fuentes. Por ahora contiene una pieza de demostración.",
    ]);
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute("href")).toBe("./cuaderno/");
    expect(text(links[0])).toBe("Abrir la sección editorial");
    expect(text(notebook)).not.toContain("No publica automáticamente");
    expect(text(notebook)).not.toContain("diario de commits");
  });

  it("limits the mentions of Cuaderno in the main content to four", () => {
    const main = render().querySelector("main");
    const mentions = (main?.textContent ?? "").match(/Cuaderno/g) ?? [];

    expect(mentions.length).toBeLessThanOrEqual(4);
  });

  it("states the principles and the attribution in the footer", () => {
    const root = render();
    const principles = root.querySelectorAll(".principle-card");
    const footer = root.querySelector(".site-footer");

    expect(principles).toHaveLength(4);
    expect(
      Array.from(principles).map((card) => card.querySelector("h3")?.textContent),
    ).toEqual([
      "Apertura y reutilización",
      "Interoperabilidad",
      "Trazabilidad",
      "Calidad y reproducibilidad",
    ]);
    expect(text(footer)).toContain(
      "impulsada desde la experiencia profesional y comunitaria",
    );
    expect(text(footer)).toContain("Datos abiertos");
    expect(text(footer)).not.toContain("Geoinnova");
    expect(
      Array.from(footer?.querySelectorAll("a") ?? []).map((link) =>
        link.getAttribute("href"),
      ),
    ).toEqual([
      "#inicio",
      "./visor.html",
      "./gemelo.html",
      "./vista-aerea-3d.html",
      "./catalogo.html",
      "./cuaderno/",
      "./#capacidades",
      "./origen.html",
      "./como-se-construye.html",
      "https://github.com/sigdeletras/qurtuba-geohub/blob/master/docs/project-vision.md",
      "https://github.com/sigdeletras/qurtuba-geohub",
      "https://github.com/sigdeletras/qurtuba-geohub/blob/master/LICENSE",
      "https://github.com/sigdeletras/qurtuba-geohub/issues",
      "https://github.com/sigdeletras/qurtuba-geohub#readme",
      "#inicio",
    ]);
  });

  it("uses secure external URLs", () => {
    const root = render();
    const externalLinks = Array.from(root.querySelectorAll('a[href^="http"]'));

    expect(externalLinks.length).toBeGreaterThan(0);
    for (const link of externalLinks) {
      expect(link.getAttribute("href")).toMatch(/^https:\/\//);
    }
  });

  describe("glosario", () => {
    const FORMAS: Record<keyof typeof GLOSARIO, RegExp> = {
      "gemelo-digital": /gemelo digital/i,
      iot: /\bIoT\b/,
      sig: /\bSIG\b/,
      lod1: /\bLOD1\b/,
      pnoa: /\bPNOA\b/,
      malla: /\bmalla\b/i,
    };
    const claves = Object.keys(GLOSARIO) as (keyof typeof GLOSARIO)[];

    /** Primera coincidencia en los nodos de texto de main, sin contar #glosario. */
    function primeraAparicion(root: HTMLElement, forma: RegExp): Text | null {
      const main = root.querySelector("main") as HTMLElement;
      const glosario = main.querySelector("#glosario");
      const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let nodo = walker.nextNode(); nodo; nodo = walker.nextNode()) {
        if (glosario?.contains(nodo)) continue;
        if (forma.test(nodo.textContent ?? "")) return nodo as Text;
      }
      return null;
    }

    it("defines between one and eight entries in a single constant", () => {
      expect(claves.length).toBeGreaterThanOrEqual(1);
      expect(claves.length).toBeLessThanOrEqual(8);
    });

    it("renders the glossary from the constant, once per definition", () => {
      const root = render();
      const glosario = root.querySelector("#glosario");
      const dts = [...(glosario?.querySelectorAll("dt") ?? [])];
      const dds = [...(glosario?.querySelectorAll("dd") ?? [])];

      expect(dts.map((dt) => text(dt))).toEqual(claves.map((c) => GLOSARIO[c].termino));
      expect(dds.map((dd) => text(dd))).toEqual(
        claves.map((c) => GLOSARIO[c].definicion),
      );
      expect(new Set(dts.map((dt) => dt.id)).size).toBe(claves.length);
      const pagina = text(root);
      claves.forEach((clave) => {
        expect(pagina.split(GLOSARIO[clave].definicion)).toHaveLength(2);
      });
    });

    it("sits at the end of the capabilities chapter without becoming a chapter", () => {
      const root = render();
      const glosario = root.querySelector("#capacidades > #glosario");

      expect(glosario?.tagName).toBe("SECTION");
      expect(glosario?.nextElementSibling).toBeNull();
      expect(text(glosario?.querySelector(".eyebrow"))).toBe("Términos técnicos");
      expect(text(glosario?.querySelector("h3"))).toBe("Glosario breve.");
      expect(root.querySelectorAll("[data-chapter]")).toHaveLength(6);
      expect(root.querySelectorAll(".chapter-index li")).toHaveLength(6);
    });

    it("shows a changed definition after rendering again", () => {
      const original = GLOSARIO.sig.definicion;
      const mutable = GLOSARIO.sig as { definicion: string };
      try {
        mutable.definicion = "Definición temporal.";
        expect(text(render().querySelector("#glosario-sig + dd"))).toBe(
          "Definición temporal.",
        );
      } finally {
        mutable.definicion = original;
      }
    });

    it("links to the glossary from the project chapter", () => {
      const root = render();
      const enlaces = root.querySelectorAll('main a[href="#glosario"]');

      expect(enlaces).toHaveLength(1);
      expect(enlaces[0]?.closest("#proyecto")).not.toBeNull();
      expect(text(enlaces[0])).toBe("glosario breve");
      expect(root.querySelector("#glosario")).not.toBeNull();
    });

    it("links the first appearance of every term to its entry", () => {
      const root = render();
      claves.forEach((clave) => {
        const nodo = primeraAparicion(root, FORMAS[clave]);
        const enlace = nodo?.parentElement?.closest("a");
        if (clave === "gemelo-digital") {
          expect(enlace?.getAttribute("href")).toBe(
            "https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos",
          );
          expect(
            root.querySelector(`#proyecto .prose a[href="#glosario-${clave}"]`),
          ).not.toBeNull();
        } else {
          expect(enlace?.getAttribute("href")).toBe(`#glosario-${clave}`);
        }
        expect(root.querySelectorAll(`main a[href="#glosario-${clave}"]`)).toHaveLength(
          1,
        );
        expect(root.querySelector(`dt#glosario-${clave}`)).not.toBeNull();
      });
    });

    it("explains the other terms in the text", () => {
      const root = render();
      const explicaciones: [RegExp, string][] = [
        [
          /metadatos de procedencia/,
          "metadatos de procedencia (su origen, fecha y licencia)",
        ],
        [
          /interoperabilidad/,
          "interoperabilidad (que distintos sistemas puedan compartirlos)",
        ],
        [/medir en planta/, "medir en planta (distancias y superficies sobre el mapa)"],
        [/CartoCiudad/, "CartoCiudad (el servicio público estatal de direcciones)"],
        [/GeoJSON/, "GeoJSON (un formato abierto de datos geográficos)"],
      ];
      const main = text(root.querySelector("main"));
      explicaciones.forEach(([forma, literal]) => {
        const posicion = main.search(forma);
        expect(posicion).toBeGreaterThanOrEqual(0);
        expect(main.slice(posicion, posicion + literal.length)).toBe(literal);
      });
      expect(main).not.toMatch(/\bCRS\b/);
      expect(main).toContain("sistema de coordenadas");
    });

    it("does not promise capabilities that are not published", () => {
      expect(GLOSARIO.iot.definicion).toContain(
        SIGNIFICADO_ESTADOS[ESTADO_ELEMENTOS.iot],
      );
      const definiciones = claves.map((c) => GLOSARIO[c].definicion).join(" ");
      expect(definiciones).not.toMatch(/LiDAR|observatorio|tiempo real|simula/i);
    });

    it("is an accessible description list with descriptive term links", () => {
      const root = render();
      const glosario = root.querySelector("#glosario");
      const titulo = glosario?.getAttribute("aria-labelledby") ?? "";

      expect(root.querySelector(`h3#${titulo}`)).not.toBeNull();
      expect(glosario?.querySelectorAll("dl")).toHaveLength(1);
      glosario?.querySelectorAll("dl > div").forEach((entrada) => {
        expect(entrada.querySelectorAll("dt")).toHaveLength(1);
        expect(entrada.querySelectorAll("dd")).toHaveLength(1);
      });
      root.querySelectorAll(".term-link").forEach((enlace) => {
        expect(enlace.getAttribute("aria-label")?.startsWith(text(enlace))).toBe(true);
      });
    });
  });
});
