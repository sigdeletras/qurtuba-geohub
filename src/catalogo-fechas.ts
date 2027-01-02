/**
 * Qué significa `actualizado` en cada fuente (spec `catalogo-ficha-busqueda`).
 * El índice no lo dice: se registra aquí, y un test obliga a cubrir cada conjunto.
 */
import { formatearFecha, type Dataset } from "./catalogo-data";

export type SignificadoFecha = { etiqueta: string; explicacion: string };

const MUNICIPAL: SignificadoFecha = {
  etiqueta: "Ficha municipal modificada",
  explicacion:
    "Última modificación de la ficha en el portal municipal. Los datos pueden ser anteriores.",
};

const DERA: SignificadoFecha = {
  etiqueta: "DERA actualizado",
  explicacion:
    "Última actualización de DERA en conjunto. Algunos recursos usan fuentes anteriores: consulta su descripción.",
};

const POR_CONJUNTO = new Map<string, SignificadoFecha>([
  ...[
    "movilidad-aparcamiento",
    "patrimonio-cultura",
    "equipamientos-municipales",
    "distritos-municipales",
    "zonas-verdes-por-distritos",
    "fuentes-de-agua-para-beber",
    "ecoparques",
    "red-municipal-de-bibliotecas",
    "ecopuntos",
    "contenedores-papeleras",
    "zonas-esparcimiento-canino-zec",
    "camaras-de-trafico",
    "transporte-taxi",
  ].map((id): [string, SignificadoFecha] => [id, MUNICIPAL]),
  [
    "cdau-callejero",
    {
      etiqueta: "Registro más reciente",
      explicacion:
        "Fecha del registro más reciente. La fuente no publica una fecha para el conjunto.",
    },
  ],
  [
    "espand-cordoba",
    {
      etiqueta: "Producto actualizado",
      explicacion: "Última actualización que indica la página del producto.",
    },
  ],
  [
    "openrta-cordoba",
    {
      etiqueta: "Datos actualizados",
      explicacion: "Última actualización de los datos que declara la API de OPEN RTA.",
    },
  ],
]);

export function significadoFecha(datasetId: string): SignificadoFecha | null {
  if (datasetId.startsWith("dera-")) return DERA;
  return POR_CONJUNTO.get(datasetId) ?? null;
}

/** «Etiqueta: dd/mm/aaaa», o el aviso de que no hay fecha. */
export function textoFecha(dataset: Pick<Dataset, "id" | "actualizado">): string {
  if (!dataset.actualizado) return "Fecha no disponible";
  const etiqueta = significadoFecha(dataset.id)?.etiqueta ?? "Actualizado";
  return `${etiqueta}: ${formatearFecha(dataset.actualizado)}`;
}
