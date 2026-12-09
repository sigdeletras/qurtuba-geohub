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
      "---\ntitle: \"" + title + "\"\nslug: \"" + slug + "\"\ndate: \"2026-12-09\"\ndescription: \"Resumen\"\nauthor: \"Autora\"\nstatus: " + status + "\ntags:\n  - datos-abiertos\n---\n## Contenido\n\nTexto del artículo.\n\n| Campo | Valor |\n| --- | --- |\n| Campo | Dato |\n\n<script>alert(1)</script>";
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
      const sitemap = await readFile(path.join(distDir, "sitemap.xml"), "utf8");
      const feed = await readFile(path.join(distDir, "feed.xml"), "utf8");
      expect(result).toEqual({ articles: 1, tags: 1 });
      expect(index).toContain("Artículo publicado");
      expect(index).not.toContain("Borrador interno");
      expect(page).toContain("<h2>Contenido</h2>");
      expect(page).toContain("<table>");
      expect(page).toContain("<thead>");
      expect(page).toContain("<tbody>");
      expect(page).toContain("<th>Campo</th>");
      expect(page).toContain("<td>Dato</td>");
      expect(page).toContain("<small>Pie de imagen de prueba.</small>");
      expect(page).toContain("&lt;script&gt;");
      expect(page).toContain("/qurtuba-geohub/assets/app.css");
      expect(sitemap).toContain("/cuaderno/articulo/");
      expect(sitemap).not.toContain("/cuaderno/borrador/");
      expect(feed).toContain("Artículo publicado");
      expect(feed).not.toContain("Borrador interno");
      await expect(readFile(path.join(distDir, "robots.txt"), "utf8")).resolves.toContain("Sitemap:");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe("escapeHtml", () => {
  it("escapes HTML metacharacters", () => {
    expect(escapeHtml('<script a="b">')).toBe("&lt;script a=&quot;b&quot;&gt;");
  });
});


describe("cuaderno table styles", () => {
  it("uses the approved wine token directly on alternating body cells", async () => {
    const css = await readFile(new URL("../public/cuaderno.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.cuaderno-prose tbody tr:nth-child\(even\)\s*>\s*td\s*\{[^}]*background-color:\s*var\(--cuaderno-domain-soft\)/s);
    expect(css).toMatch(/\.cuaderno-prose thead th\s*\{[^}]*font-weight:\s*700/s);
    expect(css).toMatch(/\.cuaderno-prose thead th\s*\{[^}]*border-bottom:\s*2px solid var\(--cuaderno-domain\)/s);
    expect(css).not.toContain("color-mix(in srgb, var(--cuaderno-domain-soft)");
  });
});
