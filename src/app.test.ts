import { describe, expect, it, vi } from "vitest";
import { ESTADO_ELEMENTOS, renderApp } from "./app";
import { CAPTURAS } from "./app-capturas";
import { getAplicacionesDisponibles } from "./viewer-apps";
import { contarCatalogo, type Catalogo } from "./catalogo-data";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function render(): HTMLElement {
  const root = document.createElement("div");
  renderApp(root, null);
  return root;
}

const ESTADOS_PERMITIDOS = ["Disponible", "En desarrollo", "Planificado"];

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
      "plataforma abierta para explorar y analizar información geoespacial",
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
    expect(root.querySelectorAll(".hero img")).toHaveLength(0);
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

  it("explains the five platform scopes without status badges", () => {
    const root = render();
    const platform = root.querySelector("#plataforma");
    const cards = Array.from(root.querySelectorAll(".scope-card"));

    expect(cards).toHaveLength(5);
    expect(cards.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "Datos",
      "Explorar",
      "Analizar",
      "Laboratorio",
      "Cuaderno",
    ]);
    expect(cards.map((card) => text(card.querySelector(".card-number")))).toEqual([
      "01",
      "02",
      "03",
      "04",
      "05",
    ]);
    expect(platform?.querySelectorAll(".status-legend")).toHaveLength(0);
    expect(platform?.querySelectorAll(".scope-status")).toHaveLength(0);
    expect(platform?.querySelectorAll(".card-status")).toHaveLength(0);
    expect(platform?.querySelectorAll(".scope-card-top")).toHaveLength(0);
    expect(text(platform)).not.toContain("Los estados indican");
    expect(text(platform?.querySelector(".section-intro"))).toBe(
      "La plataforma se organiza en estos cinco ámbitos. No todos están igual de avanzados.",
    );
    expect(cards[3]?.classList.contains("scope-card-lab")).toBe(true);
    expect(cards[1]?.querySelector(".card-link")?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(cards[4]?.querySelector(".card-link")?.getAttribute("href")).toBe(
      "./cuaderno/",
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
      "Qurtuba se construye con ayuda de la inteligencia artificial, bajo dirección y validación humanas. El proyecto sirve también para explorar sus posibilidades en el ámbito geoespacial. Por ahora no hay asistentes conversacionales en producción ni funciones de IA comprometidas.",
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
    expect(cards[0]?.querySelectorAll("a")[0]?.getAttribute("href")).toBe(
      "./visor.html",
    );
    expect(cards[0]?.querySelectorAll("a")[1]?.getAttribute("href")).toBe(
      "./ficha.html?app=explorador",
    );
    expect(cards[1]?.querySelector("h4")?.textContent).toBe("Gemelo urbano");
    expect(cards[1]?.querySelectorAll("a")[0]?.getAttribute("href")).toBe(
      "./gemelo.html",
    );
    expect(cards[1]?.querySelectorAll("a")[1]?.getAttribute("href")).toBe(
      "./ficha.html?app=gemelo-urbano",
    );
    expect(cards[2]?.querySelector("h4")?.textContent).toBe("Vista aérea 3D");
    expect(cards[2]?.querySelectorAll("a")[0]?.getAttribute("href")).toBe(
      "./vista-aerea-3d.html",
    );
    expect(cards[2]?.querySelectorAll("a")[1]?.getAttribute("href")).toBe(
      "./ficha.html?app=vista-aerea-3d",
    );
    getAplicacionesDisponibles().forEach((aplicacion, indice) => {
      expect(cards[indice]?.querySelector("h4")?.textContent).toBe(aplicacion.nombre);
      expect(cards[indice]?.querySelector("a")?.getAttribute("href")).toBe(
        `./${aplicacion.entrada}`,
      );
    });
    expect(root.querySelector("#capacidades-visor-title")?.textContent).toBe(
      "Una aplicación para cada tarea.",
    );
    const intro = root.querySelector(".apps-intro");
    expect(intro?.querySelector('a[href="./visor.html"]')).not.toBeNull();
    expect(intro?.querySelector('a[href="./gemelo.html"]')).not.toBeNull();
    expect(intro?.querySelector('a[href="./vista-aerea-3d.html"]')).not.toBeNull();
  });

  it("lists two capabilities with their status and drops the project status block", () => {
    const root = render();
    const capabilities = Array.from(root.querySelectorAll(".capability-card"));

    expect(capabilities).toHaveLength(2);
    expect(capabilities.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "Sección editorial",
      "Catálogo de datos",
    ]);
    expect(
      capabilities.map((card) => card.querySelector(".card-status")?.textContent),
    ).toEqual([ESTADO_ELEMENTOS.cuaderno, ESTADO_ELEMENTOS.catalogo]);
    expect(text(root.querySelector("main"))).not.toContain("Buscador y geolocalizador");

    for (const selector of [
      "#estado-title",
      "#areas-title",
      "#pendiente-title",
      ".capacity-notes",
      ".areas-note",
      ".pending-note",
    ]) {
      expect(root.querySelector(selector), selector).toBeNull();
    }
    const main = text(root.querySelector("main"));
    for (const ausente of [
      "Estado del proyecto",
      "Todavía pendiente",
      "Áreas demostrativas",
      "lo que todavía falta",
    ]) {
      expect(main).not.toContain(ausente);
    }
    expect(text(root.querySelector("#capacidades .section-intro"))).toBe(
      "Estas son las secciones y aplicaciones publicadas hasta ahora.",
    );
  });

  it("presents the data catalogue as the second capability", () => {
    const root = render();
    const card = root.querySelectorAll("#capacidades .capability-card")[1] ?? null;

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
    expect(card?.querySelector(".cat-figures")).toBeNull();
  });

  it("shows the catalogue figures computed from the versioned index", () => {
    const indice = JSON.parse(
      readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
    ) as Catalogo;
    const c = contarCatalogo(indice);
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const root = document.createElement("div");
    renderApp(root);
    vi.unstubAllGlobals();
    expect(fetchSpy).not.toHaveBeenCalled();
    const card = root.querySelectorAll("#capacidades .capability-card")[1];
    const items = [...(card?.querySelectorAll(".cat-figures li") ?? [])].map((li) =>
      text(li),
    );
    expect(items).toEqual([
      `${c.tematicas.toLocaleString("es-ES")} ${c.tematicas === 1 ? "temática" : "temáticas"}`,
      `${c.datasets.toLocaleString("es-ES")} ${c.datasets === 1 ? "dataset" : "datasets"}`,
      `${c.recursos.toLocaleString("es-ES")} ${c.recursos === 1 ? "recurso" : "recursos"}`,
      `${c.organismos.toLocaleString("es-ES")} ${c.organismos === 1 ? "organismo" : "organismos"}`,
    ]);
    const lista = card?.querySelector(".cat-figures");
    expect(lista?.tagName).toBe("UL");
    expect(lista?.getAttribute("role")).toBe("list");
    expect(lista?.closest("[aria-live],[role=status]")).toBeNull();
    expect(card?.querySelectorAll("a")).toHaveLength(1);
  });

  it("leaves the rest of the home unchanged without figures", () => {
    const conCifras = document.createElement("div");
    renderApp(conCifras);
    conCifras.querySelector(".cat-figures")?.remove();
    const sinCifras = document.createElement("div");
    renderApp(sinCifras, null);
    const limpia = (html: string) => html.replace(/\s+/g, " ").replace(/> </g, "><");
    expect(limpia(conCifras.innerHTML)).toBe(limpia(sinCifras.innerHTML));
  });

  it("does not call console.error when there are no figures", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    renderApp(document.createElement("div"), null);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("takes the catalogue card status from ESTADO_ELEMENTOS", () => {
    const status = () =>
      render()
        .querySelectorAll("#capacidades .capability-card")[1]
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

  it("uses a closed status vocabulary without any legend", () => {
    const root = render();
    const etiquetas = [...root.querySelectorAll("#capacidades .card-status")].map(
      (element) => text(element),
    );

    expect(etiquetas.length).toBeGreaterThan(0);
    for (const etiqueta of etiquetas) {
      expect(ESTADOS_PERMITIDOS).toContain(etiqueta);
    }
    expect(root.querySelectorAll(".status-legend")).toHaveLength(0);
    for (const antigua of ["Propuesto", "En evolución", "En preparación"]) {
      expect(text(root)).not.toContain(antigua);
    }
    expect(text(root)).not.toContain("Catálogo en preparación");
  });

  it("renders every status from the single source", () => {
    const root = render();
    const capacidades = Array.from(root.querySelectorAll(".capability-card"));
    const claves = ["cuaderno", "catalogo"] as const;

    expect(capacidades).toHaveLength(claves.length);
    claves.forEach((clave, indice) => {
      expect(text(capacidades[indice]?.querySelector(".card-status"))).toBe(
        ESTADO_ELEMENTOS[clave],
      );
    });
    const aplicaciones = Array.from(root.querySelectorAll(".app-card"));
    expect(aplicaciones.length).toBeGreaterThan(0);
    for (const tarjeta of [...capacidades, ...aplicaciones]) {
      expect(ESTADOS_PERMITIDOS).toContain(text(tarjeta.querySelector(".card-status")));
    }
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
      "Incluye datos abiertos de entidades públicas, mapas",
    );
    expect(text(root.querySelector("#capacidades .section-intro"))).toContain(
      "secciones y aplicaciones publicadas",
    );
  });

  it("keeps the hero copy and actions literal", () => {
    const root = render();

    expect(text(root.querySelector(".hero-copy"))).toBe(
      "Una plataforma abierta para explorar y analizar información geoespacial de Córdoba, experimentar con ella y avanzar hacia su gemelo digital urbano.",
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
    const root = render();
    const intro = text(root.querySelector(".apps-intro"));
    const cards = Array.from(root.querySelectorAll(".app-card"));
    const aerea = cards.find(
      (card) => card.querySelector("h4")?.textContent === "Vista aérea 3D",
    );

    expect(intro).toContain("Noroeste, Santa Cruz y Las Quemadas");
    expect(text(aerea)).toContain("zona de cobertura limitada");
    expect(text(root.querySelector("main"))).not.toContain("barrios concretos");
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

  it("names the author with a link to Origen and no photo in Proyecto", () => {
    const root = render();
    const reference = root.querySelector("#proyecto .origin-reference");

    expect(text(reference)).toBe(
      "Qurtuba GeoHub es una iniciativa independiente de Patricio Soriano Castro, geógrafo y desarrollador SIG. Conoce su origen y enfoque profesional.",
    );
    expect(text(reference?.querySelector("strong"))).toBe("Patricio Soriano Castro");
    expect(root.querySelector("#proyecto img")).toBeNull();
    expect(reference?.querySelector("a")?.getAttribute("href")).toBe("./origen.html");
  });

  it("summarises Cuaderno as an editorial memory and links to it", () => {
    const root = render();
    const notebook = root.querySelector("#cuaderno");
    const paragraphs = Array.from(notebook?.querySelectorAll("p:not(.eyebrow)") ?? []);
    const links = Array.from(notebook?.querySelectorAll("a") ?? []);

    expect(notebook?.classList.contains("notebook")).toBe(true);
    expect(notebook?.querySelector("h2")?.textContent).toBe(
      "Método y aprendizajes del proyecto.",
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

  describe("principles chapter", () => {
    const PRINCIPIOS_ESPERADOS = [
      [
        "01",
        "Apertura y reutilización.",
        "Uso de información geográfica pública, con facilidades para consultarla y reutilizarla, y respeto a las licencias y condiciones de cada fuente.",
      ],
      [
        "02",
        "Transparencia y trazabilidad.",
        "Documentación de la procedencia de los datos, sus características y los procesos aplicados para transformarlos o generar nuevos resultados.",
      ],
      [
        "03",
        "Interoperabilidad.",
        "Estándares, formatos y tecnologías que permiten compartir, conectar y usar la información en distintas herramientas.",
      ],
      [
        "04",
        "Calidad y reproducibilidad.",
        "Métodos documentados y verificables, con una distinción clara entre la información original, las estimaciones y los resultados derivados.",
      ],
    ];

    it("shows the label, the index entry and the headline", () => {
      const root = render();
      const chapter = root.querySelector("#principios");
      const entrada = root.querySelector('.chapter-index a[href="#principios"]');

      expect(chapter?.getAttribute("data-chapter")).toBe("06");
      expect(chapter?.classList.contains("chapter--dark")).toBe(true);
      expect(text(chapter?.querySelector(".eyebrow"))).toBe("Principios");
      expect(text(chapter?.querySelector("h2"))).toBe("Cómo se trabaja con los datos.");
      expect(text(entrada?.querySelector(".chapter-index__number"))).toBe("06");
      expect(text(entrada).replace(/^06\s*/, "")).toBe("Principios");
    });

    it("introduces the chapter with the two paragraphs", () => {
      const decks = Array.from(
        render().querySelectorAll("#principios .chapter-deck"),
      ).map((deck) => text(deck));

      expect(decks).toEqual([
        "La información geográfica pública ayuda a comprender mejor el territorio cuando es accesible, está documentada y se sabe cómo se ha obtenido. De esa idea parte Qurtuba GeoHub.",
        "Las tecnologías abiertas y los métodos reproducibles permiten ver tanto las posibilidades como los límites de los datos.",
      ]);
    });

    it("lists the four principles with number, title and text", () => {
      const lista = render().querySelector("#principios ol.principles-list");
      const items = Array.from(lista?.children ?? []);

      expect(items.map((item) => item.tagName)).toEqual(["LI", "LI", "LI", "LI"]);
      expect(lista?.getAttribute("role")).toBe("list");
      expect(
        items.map((item) => [
          text(item.querySelector(".principles-item__number")),
          text(item.querySelector("h3")),
          text(item.querySelector("p")),
        ]),
      ).toEqual(PRINCIPIOS_ESPERADOS);
    });

    it("gives each principle its own decorative icon and no previous graphic", () => {
      const chapter = render().querySelector("#principios");
      const dibujos = Array.from(
        chapter?.querySelectorAll(".principles-list li") ?? [],
      ).map((item) => {
        const svgs = item.querySelectorAll("svg");
        expect(svgs).toHaveLength(1);
        const svg = svgs[0];
        expect(svg.getAttribute("aria-hidden")).toBe("true");
        expect(svg.getAttribute("focusable")).toBe("false");
        expect(svg.hasAttribute("role")).toBe(false);
        expect(svg.querySelectorAll("title, text")).toHaveLength(0);
        return svg.innerHTML;
      });

      expect(new Set(dibujos).size).toBe(4);
      expect(chapter?.querySelectorAll('svg[role="img"]')).toHaveLength(0);
      expect(chapter?.querySelector(".principles-graphic")).toBeNull();
      expect(text(chapter)).not.toContain("Criterios en torno al dato");
      expect(chapter?.querySelectorAll("img, picture")).toHaveLength(0);
    });

    it("closes with the limits of the information outside the list", () => {
      const chapter = render().querySelector("#principios");
      const cierre = chapter?.querySelector(".principles-closing");

      expect(text(cierre?.querySelector("h3"))).toBe("Los límites de la información.");
      expect(text(cierre?.querySelector("p"))).toBe(
        "Los datos públicos no siempre están completos, actualizados o disponibles con el detalle necesario. Por eso se indican sus limitaciones y se explica qué se puede concluir a partir de ellos y qué no.",
      );
      expect(cierre?.closest("ol")).toBeNull();
      expect(chapter?.lastElementChild).toBe(cierre);
    });

    it("keeps one h2 followed by five h3", () => {
      const niveles = Array.from(
        render().querySelectorAll(
          "#principios h1, #principios h2, #principios h3, #principios h4",
        ),
      ).map((encabezado) => encabezado.tagName);

      expect(niveles).toEqual(["H2", "H3", "H3", "H3", "H3", "H3"]);
    });
  });

  it("explains the technical terms the first time they appear", () => {
    const main = text(render().querySelector("main"));
    const explicaciones: [string, string][] = [
      [
        "metadatos de procedencia",
        "metadatos de procedencia (su origen, fecha y licencia)",
      ],
      [
        "interoperabilidad",
        "interoperabilidad (que distintos sistemas puedan compartirlos)",
      ],
      ["medir en planta", "medir en planta (distancias y superficies sobre el mapa)"],
      ["GeoJSON", "descargar en GeoJSON (un formato abierto de datos geográficos)"],
    ];

    for (const [termino, frase] of explicaciones) {
      expect(main).toContain(frase);
      expect(main.toLowerCase().indexOf(termino.toLowerCase())).toBe(
        main.indexOf(frase) + frase.toLowerCase().indexOf(termino.toLowerCase()),
      );
    }
    expect(main).not.toMatch(/\bCRS\b/);
    expect(main).not.toContain("CartoCiudad");
  });

  it("keeps an impersonal voice, without first person plural", () => {
    const main = text(render().querySelector("main"));

    expect(main).not.toMatch(
      /(?<!\p{L})(nosotros|nuestr[oa]s?|\p{L}+[aei]mos)(?!\p{L})/iu,
    );
    expect(main).not.toMatch(/(?<!\p{L})ayudarnos(?!\p{L})/iu);
  });

  it("has no glossary", () => {
    const root = render();

    expect(root.querySelector("#glosario")).toBeNull();
    expect(root.querySelector('[href^="#glosario"]')).toBeNull();
    expect(root.querySelector(".term-link")).toBeNull();
    expect(text(root).toLowerCase()).not.toContain("glosario");
  });

  it("states the attribution in the footer", () => {
    const root = render();
    const footer = root.querySelector(".site-footer");

    expect(text(footer)).toContain(
      "Iniciativa abierta sobre Córdoba, creada por Patricio Soriano Castro.",
    );
    expect(text(footer)).toContain("Datos abiertos");
    expect(text(footer)).not.toContain("Geoinnova");
    expect(
      Array.from(footer?.querySelectorAll("a") ?? []).map((link) =>
        link.getAttribute("href"),
      ),
    ).toEqual([
      "#inicio",
      "./origen.html",
      "./visor.html",
      "./gemelo.html",
      "./vista-aerea-3d.html",
      "./catalogo.html",
      "./cuaderno/",
      "./#capacidades",
      "./origen.html",
      "./como-se-construye.html",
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
});

describe("capturas de las aplicaciones", () => {
  const tarjetas = () =>
    Array.from(render().querySelectorAll<HTMLElement>(".app-card"));

  it("muestra una imagen por aplicación disponible, con el id en su src", () => {
    const root = render();
    const disponibles = getAplicacionesDisponibles();
    expect(root.querySelectorAll("main img")).toHaveLength(disponibles.length);
    const cards = Array.from(root.querySelectorAll(".app-card"));
    expect(cards).toHaveLength(disponibles.length);
    cards.forEach((card, i) => {
      const imgs = card.querySelectorAll("img");
      expect(imgs).toHaveLength(1);
      expect(imgs[0].getAttribute("src")).toContain(disponibles[i].id);
    });
  });

  it("declara los atributos de carga y el texto alternativo", () => {
    const disponibles = getAplicacionesDisponibles();
    tarjetas().forEach((card, i) => {
      const img = card.querySelector("img");
      expect(img?.getAttribute("width")).toBe("960");
      expect(img?.getAttribute("height")).toBe("600");
      expect(img?.getAttribute("loading")).toBe("lazy");
      expect(img?.getAttribute("decoding")).toBe("async");
      expect(img?.getAttribute("sizes")).toBeTruthy();
      expect(img?.getAttribute("srcset")).toMatch(/ 480w,.* 960w$/);
      expect(img?.getAttribute("alt")).toBe(CAPTURAS[disponibles[i].id]?.alt);
    });
  });

  it("no añade pie de foto a las capturas", () => {
    tarjetas().forEach((card) => {
      expect(card.querySelector("figcaption")).toBeNull();
    });
  });
});
