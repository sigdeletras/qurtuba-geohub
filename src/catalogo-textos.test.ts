import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizar, type Catalogo } from "./catalogo-data";
import {
  TEXTOS_CONJUNTO,
  TEXTOS_RECURSO,
  textoConjunto,
  textoRecurso,
} from "./catalogo-textos";

const catalogo = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;

const recursosMunicipales = catalogo.datasets
  .filter((d) => !/^(dera|cdau|espand|openrta)-/.test(d.id))
  .flatMap((d) => d.recursos.map((r) => ({ clave: `${d.id}/${r.id}`, ...r })));

const palabras = (frase: string) => frase.split(/\s+/).filter(Boolean);

describe("textos del catálogo", () => {
  it("cubre los 29 conjuntos y no sobra ninguno", () => {
    expect([...TEXTOS_CONJUNTO.keys()].sort()).toEqual(
      catalogo.datasets.map((d) => d.id).sort(),
    );
    expect(TEXTOS_CONJUNTO.size).toBe(29);
  });

  it("cubre los 36 recursos municipales y no sobra ninguno", () => {
    expect([...TEXTOS_RECURSO.keys()].sort()).toEqual(
      recursosMunicipales.map((r) => r.clave).sort(),
    );
    expect(TEXTOS_RECURSO.size).toBe(36);
  });

  it("no supera 25 palabras por frase", () => {
    const textos = [
      ...[...TEXTOS_CONJUNTO.values()].flatMap((t) => [
        t.texto,
        `Puede servir para ${t.uso}.`,
      ]),
      ...TEXTOS_RECURSO.values(),
    ];
    for (const texto of textos) {
      for (const frase of texto.split(/(?<=\.)\s+/)) {
        expect(palabras(frase).length, frase).toBeLessThanOrEqual(25);
      }
    }
  });

  it("no repite sin más el nombre y escribe el uso como continuación", () => {
    const simple = (texto: string) => normalizar(texto).replace(/\.$/, "");
    for (const recurso of recursosMunicipales) {
      expect(simple(TEXTOS_RECURSO.get(recurso.clave)!), recurso.clave).not.toBe(
        simple(recurso.nombre),
      );
    }
    for (const dataset of catalogo.datasets) {
      const { texto, uso } = textoConjunto(dataset.id)!;
      expect(simple(texto), dataset.id).not.toBe(simple(dataset.titulo));
      // Infinitivo en minúscula y sin punto: la ficha completa la frase.
      expect(uso, dataset.id).toMatch(/^[a-z]+(ar|er|ir)(las)? .*[^.]$/);
    }
  });

  it("devuelve null sin texto registrado", () => {
    expect(textoConjunto("conjunto-nuevo")).toBeNull();
    expect(textoRecurso("ecoparques", "recurso-nuevo")).toBeNull();
    expect(textoRecurso("dera-servicios", "t12-04-farmacia")).toBeNull();
  });
});
