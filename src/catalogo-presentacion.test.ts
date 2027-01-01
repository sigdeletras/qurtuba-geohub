import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buscarRecurso, type Catalogo } from "./catalogo-data";
import {
  COLORES_DISTINGUIBLES,
  ESTILOS_RECURSO,
  PALETA,
  PRINCIPALES,
  capasDeTema,
  principalesDeTema,
} from "./catalogo-presentacion";

const catalogo = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;

const TIPOS = [
  ["punto", "Point"],
  ["linea", "LineString"],
  ["poligono", "Polygon"],
] as const;

const recursosDe = (indice: Catalogo, tema?: string) =>
  indice.datasets
    .filter((dataset) => !tema || dataset.temas.includes(tema))
    .flatMap((dataset) =>
      dataset.recursos.map((recurso) => ({
        ref: `${dataset.id}/${recurso.id}`,
        recurso,
      })),
    );

const tiene = (geometrias: string[], patron: string): boolean =>
  geometrias.some((geometria) => geometria.includes(patron));

/** Incumplimientos de las reglas de la tabla (spec, apartado 2). */
function incumplimientos(indice: Catalogo): string[] {
  const fallos: string[] = [];
  for (const { ref, recurso } of recursosDe(indice)) {
    const estilo = ESTILOS_RECURSO.get(ref);
    if (!estilo) {
      fallos.push(`sin estilo: ${ref}`);
      continue;
    }
    if (!estilo.color) fallos.push(`color desconocido: ${ref}`);
    if (tiene(recurso.geometria, "Point") && !estilo.forma) {
      fallos.push(`punto sin forma: ${ref}`);
    }
    if (tiene(recurso.geometria, "Polygon") && !estilo.trama) {
      fallos.push(`polígono sin trama: ${ref}`);
    }
    if (
      tiene(recurso.geometria, "Point") &&
      recurso.entidades > 30000 &&
      estilo.forma !== "circulo"
    ) {
      fallos.push(`capa masiva sin círculo: ${ref}`);
    }
  }
  for (const tema of indice.temas) {
    for (const [tipo, patron] of TIPOS) {
      const vistas = new Set<string>();
      const usos = new Map(Object.keys(PALETA).map((color) => [color, 0]));
      let total = 0;
      for (const { ref, recurso } of recursosDe(indice, tema.id)) {
        const estilo = ESTILOS_RECURSO.get(ref);
        if (!estilo || !tiene(recurso.geometria, patron)) continue;
        const variante =
          tipo === "punto" ? estilo.forma : tipo === "poligono" ? estilo.trama : "";
        const clave = `${estilo.colorNombre}/${variante}`;
        if (vistas.has(clave)) {
          fallos.push(`repetida en ${tema.id} (${tipo}): ${ref} ${clave}`);
        }
        vistas.add(clave);
        usos.set(estilo.colorNombre, (usos.get(estilo.colorNombre) ?? 0) + 1);
        total += 1;
      }
      const cuentas = [...usos.values()];
      if (total > 0 && Math.max(...cuentas) - Math.min(...cuentas) > 1) {
        fallos.push(`reparto desigual en ${tema.id} (${tipo})`);
      }
    }
  }
  return fallos;
}

describe("tabla de estilos por recurso", () => {
  it("cubre todos los recursos del índice y cumple las reglas por tema", () => {
    expect(incumplimientos(catalogo)).toEqual([]);
    const refs = recursosDe(catalogo).map(({ ref }) => ref);
    expect([...ESTILOS_RECURSO.keys()].sort()).toEqual([...refs].sort());
  });

  it("señala un recurso nuevo sin estilo", () => {
    const copia = structuredClone(catalogo);
    const dataset = copia.datasets[0]!;
    dataset.recursos.push({ ...dataset.recursos[0]!, id: "recurso-nuevo" });
    expect(incumplimientos(copia)).toContain(`sin estilo: ${dataset.id}/recurso-nuevo`);
  });
});

describe("capas principales por tema", () => {
  it("son las del Issue: existen, son de su tema y no repiten color", () => {
    expect(Object.keys(PRINCIPALES).sort()).toEqual(
      catalogo.temas.map((tema) => tema.id).sort(),
    );
    expect(Object.values(PRINCIPALES).flat()).toHaveLength(63);
    for (const [tema, refs] of Object.entries(PRINCIPALES)) {
      const delTema = new Set(recursosDe(catalogo, tema).map(({ ref }) => ref));
      expect(
        refs.filter((ref) => !delTema.has(ref)),
        tema,
      ).toEqual([]);
      for (const [, patron] of TIPOS) {
        const colores = refs
          .filter((ref) =>
            tiene(buscarRecurso(catalogo, ref)!.recurso.geometria, patron),
          )
          .map((ref) => ESTILOS_RECURSO.get(ref)!.colorNombre);
        expect(new Set(colores).size, tema).toBe(colores.length);
        for (const color of colores) {
          expect(COLORES_DISTINGUIBLES).toContain(color);
        }
      }
    }
  });

  it("coinciden con las marcadas en la tabla", () => {
    const marcadas = [...ESTILOS_RECURSO]
      .filter(([, estilo]) => estilo.principal)
      .map(([ref]) => ref);
    expect(marcadas.sort()).toEqual(Object.values(PRINCIPALES).flat().sort());
  });

  it("ordena el tema en puntos, líneas y polígonos, con las principales primero", () => {
    const capas = capasDeTema(catalogo, "hidrografia")!;
    const grupos = capas.map(({ ref, visible }) => {
      const { geometria } = buscarRecurso(catalogo, ref)!.recurso;
      const grupo = tiene(geometria, "Point")
        ? 0
        : tiene(geometria, "LineString")
          ? 1
          : 2;
      return grupo * 2 + (visible ? 0 : 1);
    });
    expect(grupos).toEqual([...grupos].sort((a, b) => a - b));
    expect(capas.filter((capa) => capa.visible)).toHaveLength(6);
    const mixtas = capasDeTema(catalogo, "movilidad-transporte")!.map((c) => c.ref);
    expect(mixtas.indexOf("movilidad-aparcamiento/bus")).toBeLessThan(
      mixtas.indexOf("dera-transportes-comunicaciones/t09-21-ferrocarril"),
    );
    expect(capasDeTema(catalogo, "no-existe")).toBeNull();
  });

  it("un tema sin lista abre sus 8 primeros recursos", () => {
    const copia = structuredClone(catalogo);
    copia.temas.push({ ...copia.temas[0]!, id: "tema-nuevo" });
    for (const dataset of copia.datasets) {
      if (dataset.id === "dera-servicios") dataset.temas = ["tema-nuevo"];
    }
    const esperadas = recursosDe(copia, "tema-nuevo")
      .slice(0, 8)
      .map(({ ref }) => ref);
    expect(principalesDeTema(copia, "tema-nuevo")).toEqual(esperadas);
    expect(capasDeTema(copia, "tema-nuevo")!.filter((c) => c.visible)).toHaveLength(8);
  });
});
