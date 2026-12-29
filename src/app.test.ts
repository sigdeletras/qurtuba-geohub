import { describe, expect, it } from "vitest";
import { ESTADO_ELEMENTOS, renderApp } from "./app";
import { getAplicacionesDisponibles } from "./viewer-apps";

function render(): HTMLElement {
  const root = document.createElement("div");
  renderApp(root);
  return root;
}

const ESTADOS_PERMITIDOS = ["Disponible", "En desarrollo", "Planificado"];

// Longitud del texto normalizado de #principios antes de sustituir las cuatro
// tarjetas por el gráfico (spec portada-simplificar, #253): 675 caracteres.
const LONGITUD_PRINCIPIOS_ANTES = 675;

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
      "Estos ámbitos organizan la plataforma sin exigir que todas las capacidades estén disponibles a la vez.",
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
      "Cada aplicación, para una tarea.",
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
      "Aquí encuentras las capacidades que ya puedes usar y las aplicaciones publicadas.",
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

  it("replaces the principle cards with an accessible graphic", () => {
    const root = render();
    const chapter = root.querySelector("#principios");
    const graphics = chapter?.querySelectorAll('svg[role="img"]') ?? [];

    expect(chapter?.getAttribute("data-chapter")).toBe("06");
    expect(chapter?.classList.contains("chapter--dark")).toBe(true);
    expect(text(chapter?.querySelector(".eyebrow"))).toBe("Cómo se trabaja");
    expect(text(chapter?.querySelector("h2"))).toBe(
      "Apertura, interoperabilidad y trazabilidad.",
    );
    expect(text(chapter?.querySelector(".chapter-deck"))).toBe(
      "Cuatro criterios para publicar, documentar y validar la información.",
    );
    expect(graphics).toHaveLength(1);
    const svg = graphics[0] as SVGElement;
    const titulo = svg.querySelector("title");
    const descripcion = svg.querySelector("desc");
    expect(svg.getAttribute("aria-labelledby")).toBe(titulo?.id);
    expect(svg.getAttribute("aria-describedby")).toBe(descripcion?.id);
    expect(text(titulo)).not.toBe("");
    for (const criterio of [
      "apertura",
      "interoperabilidad",
      "trazabilidad",
      "calidad",
    ]) {
      expect(text(descripcion)).toContain(criterio);
    }
    expect(
      Array.from(svg.querySelectorAll("text")).map((etiqueta) => text(etiqueta)),
    ).toEqual(["Dato", "Apertura", "Interoperabilidad", "Trazabilidad", "Calidad"]);
    expect(
      svg.querySelectorAll("a, [tabindex], animate, animateTransform"),
    ).toHaveLength(0);
    expect(
      chapter?.querySelectorAll(".principle-card, .principle-grid, h3"),
    ).toHaveLength(0);
  });

  it("halves the text of the principles chapter", () => {
    const longitud = text(render().querySelector("#principios")).length;

    expect(longitud).toBeLessThanOrEqual(Math.floor(LONGITUD_PRINCIPIOS_ANTES / 2));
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
