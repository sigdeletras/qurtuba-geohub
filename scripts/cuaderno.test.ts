import { describe, expect, it } from "vitest";
import { escapeHtml, parseFrontmatter, validateArticle } from "./cuaderno.mjs";

describe("parseFrontmatter", () => {
  it("reads scalar fields and YAML lists", () => {
    const source = "---\\ntitle: \\"Artículo de prueba\\"\\nslug: \\"articulo-de-prueba\\"\\ndate: \\"2026-12-09\\"\\nupdated: null\\ndescription: \\"Descripción\\"\\nauthor: \\"Autora\\"\\nstatus: published\\ntags:\\n  - datos-abiertos\\n  - cartografia\\nrelated_features: []\\n---\\nTexto del artículo.";
    const parsed = parseFrontmatter(source);
    expect(parsed.metadata.title).toBe("Artículo de prueba");
    expect(parsed.metadata.tags).toEqual(["datos-abiertos", "cartografia"]);
    expect(parsed.metadata.updated).toBeNull();
    expect(parsed.body).toBe("Texto del artículo.");
  });

  it("rejects unknown and duplicate fields", () => {
    expect(() => parseFrontmatter("---\\nunknown: value\\n---\\nTexto")).toThrow("Campo frontmatter no reconocido");
    expect(() => parseFrontmatter("---\\ntitle: Uno\\ntitle: Dos\\n---\\nTexto")).toThrow("Campo frontmatter duplicado");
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
  });
});

describe("escapeHtml", () => {
  it("escapes HTML metacharacters", () => {
    expect(escapeHtml('<script a="b">')).toBe("&lt;script a=&quot;b&quot;&gt;");
  });
});
