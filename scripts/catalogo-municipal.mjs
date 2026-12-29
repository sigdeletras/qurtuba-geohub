// Funciones puras de la parte municipal del catálogo que usa `catalogo-datos.mjs`
// (separadas para poder probarlas sin ejecutar las descargas).

/**
 * Recursos de un conjunto del registro que se publican. Los que declaran una
 * exclusión (`license.exclusion`) se omiten; cualquier otro recurso que no sea una
 * copia local redistribuible detiene la publicación.
 *
 * @param {{resources: any[]}} dataset conjunto del registro de fuentes
 * @returns {any[]}
 */
export function recursosPublicables(dataset) {
  return dataset.resources.filter((r) => {
    if (r.license?.exclusion) return false;
    if (r.integration_mode !== "local_copy" || !r.permissions.redistribute) {
      throw new Error(`Recurso no redistribuible: ${r.id}`);
    }
    return true;
  });
}

/**
 * @param {string} nombre nombre del recurso en el CKAN
 * @param {string} [curado] nombre fijado a mano, que se usa tal cual
 */
export function nombreRecurso(nombre, curado) {
  if (curado) return curado;
  const limpio = nombre
    .replace(/\s*\(VISUALIZACIÓN\)/i, "")
    .replace(/^Localización\s+/i, "")
    .trim();
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

/**
 * Falla si algún conjunto usa un tema que no está en el índice.
 *
 * @param {{id: string, temas: string[]}[]} datasets
 * @param {{id: string}[]} temas
 */
export function comprobarTemas(datasets, temas) {
  const existentes = new Set(temas.map((t) => t.id));
  for (const dataset of datasets) {
    const ausente = dataset.temas.find((t) => !existentes.has(t));
    if (ausente) throw new Error(`Tema inexistente en ${dataset.id}: ${ausente}`);
  }
}
