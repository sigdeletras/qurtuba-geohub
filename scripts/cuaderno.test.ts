import { describe, expect, it } from "vitest";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildCuaderno, escapeHtml, parseFrontmatter, validateArticle } from "./cuaderno.mjs";

describe("parseFrontmatter", () => {
  it("reads scalar fields and YAML lists", () => {
    const source = "---\ntitle: \"Artículo de prueba\"\nslug: \"articulo-de-prueba\"\ndate: \"2026-12-09\"\nupdated: null\ndescription: \"Descripción\"\nauthor: \"Autora\"\nstatus: published\ntags:\n  - datos-abiertos\n  - cartografia\nrelated_features: []\n---\nTexto del artículo.";
    const parsed = parseFrontmatter(source);
    expect(parsed.metadata.title).toBe("Artículo de prueba");
    expect(parsed.metadata.tags).toEqual(["datos-abiertos", "cartografia"]);
    expect(parsed.metadata.updated).toBeNull();
    expect(parsed.body).toBe("Texto del artículo.");
  });

  it("rejects unknown and duplicate fields", () => {
    expect(() => parseFrontmatter("---\nunknown: value\n---\nTexto")).toThrow("Campo frontmatter no reconocido");
    expect(() => parseFrontmatter("---\ntitle: Uno\ntitle: Dos\n---\nTexto")).toThrow("Campo frontmatter duplicado");
  });
});

describe("validateArticle", () => {
  const valid = {
    title: "Artículo", slug: "articulo", date: "2026-12-09",
    description: "Descripción", author: "Autora", status: "published", tags: ["datos-abiertos"],
  };
  it("accepts a valid article without optional assets", async () => {
    await expect(validateArticle(valid, "Texto", "articulo.md")).resolves.toMatchObject(valid);
  });
  it("rejects invalid slugs, dates, status and duplicated tags", async () => {
    await expect(validateArticle({ ...valid, slug: "../articulo" }, "", "articulo.md")).rejects.toThrow("Slug no válido");
    await expect(validateArticle({ ...valid, date: "2026-02-30" }, "", "articulo.md")).rejects.toThrow("Fecha ISO no válida");
    await expect(validateArticle({ ...valid, status: "public" }, "", "articulo.md")).rejects.toThrow("status debe ser draft o published");
    await expect(validateArticle({ ...valid, tags: ["datos-abiertos", "datos-abiertos"] }, "", "articulo.md")).rejects.toThrow("etiquetas duplicadas");
    await expect(validateArticle(valid, "![ ](/media/falta.png)", "articulo.md")).rejects.toThrow("texto alternativo");
  });
});

describe("buildCuaderno", () => {
  it("publishes static HTML and omits drafts from public outputs", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "qurtuba-cuaderno-"));
    const contentDir = path.join(root, "content");
    const distDir = path.join(root, "dist");
    await mkdir(contentDir, { recursive: true });
    await mkdir(distDir, { recursive: true });
    await writeFile(path.join(distDir, "index.html"), '<link rel="stylesheet" href="./assets/app.css" />');
    const article = (slug: string, status: string, title: string) =>
      "---\ntitle: \"" + title + "\"\nslug: \"" + slug + "\"\ndate: \"2026-12-09\"\ndescription: \"Resumen\"\nauthor: \"Autora\"\nstatus: " + status + "\ntags:\n  - datos-abiertos\n---\n## Contenido\n\nTexto del artículo.\n\n<script>alert(1)</script>";
    await writeFile(path.join(contentDir, "articulo.md"), article("articulo", "published", "Artículo publicado").replace("Texto del artículo.", "Texto del artículo.\\n\\n<small>Pie de imagen de prueba.</small>"));
    await writeFile(path.join(contentDir, "borrador.md"), article("borrador", "draft", "Borrador interno"));
    try {
      const result = await buildCuaderno({
        contentDir,
        distDir,
        config: { origin: "https://example.test", basePath: "/qurtuba-geohub/" },
      });
      const index = await readFile(path.join(distDir, "cuaderno", "index.html"), "utf8");
      const page = await readFile(path.join(distDir, "cuaderno", "articulo", "index.html"), "utf8");
      const tagPage = await readFile(
        path.join(distDir, "cuaderno", "etiquetas", "datos-abiertos", "index.html"),
        "utf8",
      );
      const sitemap = await readFile(path.join(distDir, "sitemap.xml"), "utf8");
      const feed = await readFile(path.join(distDir, "feed.xml"), "utf8");
      expect(result).toEqual({ articles: 1, tags: 1 });
      expect(index).toContain("Artículo publicado");
      expect(index).not.toContain("Borrador interno");
      expect(page).toContain("<h2>Contenido</h2>");
      expect(page).toContain("<small>Pie de imagen de prueba.</small>");
      expect(page).toContain("&lt;script&gt;");
      expect(page).toContain("/qurtuba-geohub/assets/app.css");
      expect(sitemap).toContain("/cuaderno/articulo/");
      expect(sitemap).not.toContain("/cuaderno/borrador/");
      expect(feed).toContain("Artículo publicado");
      expect(feed).not.toContain("Borrador interno");
      await expect(readFile(path.join(distDir, "robots.txt"), "utf8")).resolves.toContain("Sitemap:");
      for (const html of [index, page, tagPage]) {
        expect(html).toContain('class="site-header"');
        expect(html).toContain('class="site-footer"');
        expect(html).toContain('href="/qurtuba-geohub/cuaderno/" aria-current="page"');
        expect(html).toContain('href="/qurtuba-geohub/gemelo.html"');
        expect(html).toContain('href="/qurtuba-geohub/vista-aerea-3d.html"');
        expect(html).not.toContain('href="/qurtuba-geohub/gemelo.html" aria-current');
        expect(html).not.toContain("cuaderno-header");
        expect(html).not.toContain("cuaderno-footer");
      }
      expect(index).toContain('class="chapter-index chapter-index--notebook"');
      expect(index).toContain("nav.dataset.tone = tone");
      expect(index).toContain("chapter--dark");
      expect(index).toContain('class="chapter chapter--dark cuaderno-criteria" data-chapter="03"');
      expect(index).toContain('class="cuaderno-tag-cloud"');
      expect(page).toContain('class="cuaderno-aside"');
      expect(page).toContain("Ficha del artículo");
      expect(page).toContain('class="cuaderno-article-nav"');
      expect(tagPage).toContain("Lecturas relacionadas.");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe("menú de la cabecera en el Cuaderno", () => {
  it("inlines a self-contained menu script before the header", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "qurtuba-cuaderno-menu-"));
    const contentDir = path.join(root, "content");
    const distDir = path.join(root, "dist");
    await mkdir(contentDir, { recursive: true });
    await mkdir(distDir, { recursive: true });
    await writeFile(path.join(distDir, "index.html"), "");
    await writeFile(path.join(contentDir, "articulo.md"), "---\ntitle: Artículo\nslug: articulo\ndate: 2026-12-09\ndescription: Resumen\nauthor: Autora\nstatus: published\ntags:\n  - datos-abiertos\n---\nTexto.");
    try {
      await buildCuaderno({
        contentDir,
        distDir,
        config: { origin: "https://example.test", basePath: "/qurtuba-geohub/" },
      });
      const pages = await Promise.all([
        ["index.html"],
        ["articulo", "index.html"],
        ["etiquetas", "datos-abiertos", "index.html"],
      ].map((parts) => readFile(path.join(distDir, "cuaderno", ...parts), "utf8")));
      const scripts = pages.map((html) => {
        const found = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
          .filter((match) => match[1].includes("con-menu"));
        expect(found).toHaveLength(1);
        expect(found[0].index).toBeLessThan(html.indexOf('class="site-header"'));
        return found[0][1];
      });

      const parsed = new DOMParser().parseFromString(pages[0], "text/html");
      document.body.innerHTML = parsed.querySelector(".site-header")!.outerHTML;
      // Solo recibe `document`: cualquier referencia externa fallaría.
      new Function("document", scripts[0])(document);
      const button = document.querySelector<HTMLButtonElement>(".site-menu-toggle")!;
      button.click();
      expect(button.getAttribute("aria-expanded")).toBe("true");
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      expect(button.getAttribute("aria-expanded")).toBe("false");
    } finally {
      document.body.innerHTML = "";
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe("escapeHtml", () => {
  it("escapes HTML metacharacters", () => {
    expect(escapeHtml('<script a="b">')).toBe("&lt;script a=&quot;b&quot;&gt;");
  });
});
