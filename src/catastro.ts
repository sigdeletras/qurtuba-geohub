import { isCadastralReference } from "./geosearch";

/**
 * Consulta pública de parcela de la Sede Electrónica del Catastro.
 *
 * `OVCListaBienes.aspx` muestra la información de la parcela y la lista de
 * inmuebles que contiene a partir de la referencia de 14 posiciones. No
 * requiere resolver la referencia completa de un inmueble concreto, por lo que
 * se enlaza directamente con la parcela seleccionada.
 */
const CATASTRO_PARCEL_URL =
  "https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCListaBienes.aspx";

/** Página de búsqueda de la Sede, usada como valor neutro del enlace. */
export const CATASTRO_SEARCH_URL =
  "https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCBusqueda.aspx";

/**
 * Parámetros de `OVCListaBienes.aspx` en el orden que usa la Sede. Las claves
 * `RC1`, `RC2` y `RCCompleta` se rellenan con la referencia de parcela; el
 * resto mantiene los valores que espera el formulario.
 */
const PARCEL_URL_PARAMS: ReadonlyArray<readonly [string, string]> = [
  ["RC1", ""],
  ["RC2", ""],
  ["RC3", ""],
  ["RC4", ""],
  ["esBice", ""],
  ["RCBice1", ""],
  ["RCBice2", ""],
  ["DenoBice", ""],
  ["pest", "rc"],
  ["final", ""],
  ["RCCompleta", ""],
  ["from", "OVCBusqueda"],
  ["tipoCarto", "nuevo"],
  ["ZV", "NO"],
  ["ZR", "NO"],
  ["anyoZV", ""],
  ["strFechaVR", ""],
  ["tematicos", ""],
  ["anyotem", ""],
  ["historica", ""],
  ["coordinadas", ""],
  ["antecedentes", ""],
  ["emergencias", ""],
  ["ambiental", ""],
];

/** Normaliza una referencia catastral sin alterar su longitud. */
export function normalizeCadastralReference(value: string | null | undefined): string {
  return (value ?? "").replace(/[\s-]+/g, "").toUpperCase();
}

/** Devuelve la referencia de parcela de 14 posiciones o cadena vacía. */
export function parcelCadastralReference(value: string | null | undefined): string {
  const normalized = normalizeCadastralReference(value);
  if (!isCadastralReference(normalized)) return "";
  return normalized.slice(0, 14);
}

/**
 * URL de la parcela y sus inmuebles en la Sede Electrónica del Catastro.
 *
 * La referencia de 14 posiciones se divide en `RC1` (7 caracteres), `RC2`
 * (7 caracteres) y `RCCompleta`. Si la referencia no es válida se devuelve la
 * búsqueda de la Sede como alternativa.
 */
export function cadastralParcelUrl(reference: string | null | undefined): string {
  const parcel = parcelCadastralReference(reference);
  if (!parcel) return CATASTRO_SEARCH_URL;

  const query = PARCEL_URL_PARAMS.map(([key, value]) => {
    const resolved =
      key === "RC1"
        ? parcel.slice(0, 7)
        : key === "RC2"
          ? parcel.slice(7, 14)
          : key === "RCCompleta"
            ? parcel
            : value;
    return `${key}=${encodeURIComponent(resolved)}`;
  }).join("&");

  return `${CATASTRO_PARCEL_URL}?${query}`;
}
