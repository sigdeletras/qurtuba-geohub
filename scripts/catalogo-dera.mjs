// Conserva en el índice del catálogo los datasets DERA (ids con prefijo `dera-`)
// y los temas que usan, publicados por `qurtuba-extract-territory publish`.
// `scripts/catalogo-datos.mjs` regenera solo la parte municipal y no los toca.

export const PREFIJO_DERA = "dera-";

/**
 * @param {{temas?: any[], datasets?: any[]} | null | undefined} anterior índice anterior
 * @param {any[]} temas temas municipales regenerados
 * @param {any[]} datasets datasets municipales regenerados
 * @returns {{temas: any[], datasets: any[]}}
 */
export function conservarDera(anterior, temas, datasets) {
  const dera = (anterior?.datasets ?? []).filter((d) => d.id.startsWith(PREFIJO_DERA));
  const propios = new Set(datasets.map((d) => d.id));
  const choque = dera.find((d) => propios.has(d.id));
  if (choque) throw new Error(`Dataset municipal con prefijo reservado: ${choque.id}`);
  const usados = new Set(dera.flatMap((d) => d.temas));
  const existentes = new Set(temas.map((t) => t.id));
  const conservados = (anterior?.temas ?? []).filter(
    (t) => usados.has(t.id) && !existentes.has(t.id),
  );
  return { temas: [...temas, ...conservados], datasets: [...datasets, ...dera] };
}
