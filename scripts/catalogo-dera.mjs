// Conserva en el índice del catálogo los datasets publicados por el pipeline de datos
// (DERA, ids `dera-*`, con `qurtuba-extract-territory publish`; CDAU, ids `cdau-*`,
// con `publish-cdau`; ESPAND, ids `espand-*`, con `publish-espand`; OPEN RTA, ids
// `openrta-*`, con `publish-openrta`) y los temas que usan.
// `scripts/catalogo-datos.mjs` regenera solo la parte municipal y no los toca.

export const PREFIJO_DERA = "dera-";
export const PREFIJO_CDAU = "cdau-";
export const PREFIJO_ESPAND = "espand-";
export const PREFIJO_OPENRTA = "openrta-";
export const PREFIJOS_CONSERVADOS = [
  PREFIJO_DERA,
  PREFIJO_CDAU,
  PREFIJO_ESPAND,
  PREFIJO_OPENRTA,
];

/**
 * @param {{temas?: any[], datasets?: any[]} | null | undefined} anterior índice anterior
 * @param {any[]} temas temas municipales regenerados
 * @param {any[]} datasets datasets municipales regenerados
 * @returns {{temas: any[], datasets: any[]}}
 */
export function conservarDera(anterior, temas, datasets) {
  const dera = (anterior?.datasets ?? []).filter((d) =>
    PREFIJOS_CONSERVADOS.some((prefijo) => d.id.startsWith(prefijo)),
  );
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
