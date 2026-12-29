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
 * Reparto por temas de los conjuntos del registro que no se publican tal cual:
 * conjunto del registro → conjuntos publicados con sus recursos, en orden. Si el
 * destino es otro conjunto del registro, los recursos se añaden tras los suyos.
 * `src/catalogo-data.ts` declara las equivalencias para los enlaces antiguos.
 */
export const REPARTO = {
  "movilidad-cartografia": {
    "movilidad-aparcamiento": [
      "zonas-carga-descarga-geojson",
      "paradas-de-taxi",
      "bicicletas",
      "bus",
      "motos",
      "parking",
      "puntos-de-recarga",
      "zonas-pmr",
      "zona-azul",
    ],
    "patrimonio-cultura": [
      "banos-arabes",
      "casas-y-palacios",
      "esculturas",
      "iglesias-fernandinas",
      "monumentos",
      "puertas-y-murallas",
      "museos",
      "teatros",
      "patios-2023",
      "fuentes-y-jardines",
    ],
    "equipamientos-municipales": [
      "colegios",
      "oficinas-de-atencion",
      "dependencias-municipales",
      "cpa-mayores",
      "centros-servicios-sociales",
      "ayuntamiento",
    ],
    "distritos-municipales": ["distritos"],
    ecoparques: ["ecoparques-puntos"],
  },
};

/**
 * Conjuntos que se publican a partir de los del registro, cada uno con su conjunto
 * de origen y sus recursos publicables. Falla si un recurso de un conjunto
 * repartido queda sin asignar, se asigna dos veces o no existe.
 *
 * @param {{id: string, resources: any[]}[]} conjuntos conjuntos del registro
 * @param {Record<string, Record<string, string[]>>} [reparto]
 * @returns {{id: string, origen: any, recursos: any[]}[]}
 */
export function repartirConjuntos(conjuntos, reparto = REPARTO) {
  const registro = new Set(conjuntos.map((c) => c.id));
  const porDestino = new Map();
  const anadidos = new Map();
  for (const [origenId, destinos] of Object.entries(reparto)) {
    const origen = conjuntos.find((c) => c.id === origenId);
    const libres = new Map(
      (origen ? recursosPublicables(origen) : []).map((r) => [r.id, r]),
    );
    const asignados = new Set();
    for (const [destino, ids] of Object.entries(destinos)) {
      const recursos = ids.map((id) => {
        const ref = `${origenId}/${id}`;
        if (asignados.has(id)) throw new Error(`Recurso asignado dos veces: ${ref}`);
        const recurso = libres.get(id);
        if (!recurso) throw new Error(`Recurso asignado que no existe: ${ref}`);
        asignados.add(id);
        return recurso;
      });
      if (registro.has(destino)) {
        anadidos.set(destino, [...(anadidos.get(destino) ?? []), ...recursos]);
      } else {
        porDestino.set(origenId, [
          ...(porDestino.get(origenId) ?? []),
          { id: destino, origen, recursos },
        ]);
      }
    }
    const suelto = [...libres.keys()].find((id) => !asignados.has(id));
    if (suelto) {
      throw new Error(`Recurso sin conjunto asignado: ${origenId}/${suelto}`);
    }
  }
  return conjuntos.flatMap((conjunto) => {
    if (Object.hasOwn(reparto, conjunto.id)) return porDestino.get(conjunto.id) ?? [];
    const recursos = [
      ...recursosPublicables(conjunto),
      ...(anadidos.get(conjunto.id) ?? []),
    ];
    return recursos.length ? [{ id: conjunto.id, origen: conjunto, recursos }] : [];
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
