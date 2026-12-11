import { isCadastralReference } from "./geosearch";

/**
 * Consulta pública de la Sede Electrónica del Catastro.
 *
 * La ficha de un inmueble (`OVCConCiud.aspx`) no acepta la referencia de
 * parcela de 14 posiciones: requiere la referencia completa de 20 posiciones
 * (`RefC`) y los códigos de provincia (`del`) y municipio catastral (`mun`).
 * Esos datos se resuelven con `Consulta_DNPRC`, que también devuelve si el
 * inmueble es urbano o rústico.
 */
export const CATASTRO_SEARCH_URL =
  "https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCBusqueda.aspx";

const CATASTRO_PROPERTY_URL =
  "https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCConCiud.aspx";
const CATASTRO_LOOKUP_URL =
  "https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCallejero.asmx/Consulta_DNPRC";
const DEFAULT_PROVINCE = "Córdoba";
const DEFAULT_MUNICIPALITY = "Córdoba";

export type CadastralLookup = {
  /** Referencia de parcela de 14 posiciones. */
  reference: string;
  /** Referencia completa del inmueble de 20 posiciones. */
  fullReference: string;
  /** Código de provincia catastral (`loine/cp`, por ejemplo `14`). */
  provinceCode: string;
  /** Código de municipio catastral (`cmc`, por ejemplo `900`). */
  municipalityCode: string;
  /** `true` para inmuebles urbanos (`cn=UR`). */
  urban: boolean;
  address?: string;
};

export type CadastralInfo = {
  /** Referencia usada en la consulta, normalizada. */
  reference: string;
  /** URL de la ficha del inmueble o de la búsqueda de la Sede. */
  url: string;
  /** `true` si la URL apunta a una ficha de inmueble resuelta. */
  exact: boolean;
  lookup?: CadastralLookup;
};

export type ResolveCadastralOptions = {
  province?: string;
  municipality?: string;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
};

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

/** URL de consulta `Consulta_DNPRC` a partir de una referencia de parcela. */
export function cadastralLookupUrl(
  reference: string,
  province: string = DEFAULT_PROVINCE,
  municipality: string = DEFAULT_MUNICIPALITY,
): string {
  const url = new URL(CATASTRO_LOOKUP_URL);
  url.searchParams.set("Provincia", province || DEFAULT_PROVINCE);
  url.searchParams.set("Municipio", municipality || DEFAULT_MUNICIPALITY);
  url.searchParams.set("RC", normalizeCadastralReference(reference));
  return url.toString();
}

function decodeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

function xmlTag(xml: string, tag: string): string {
  const match = new RegExp(`<${tag}>([^<]*)</${tag}>`, "i").exec(xml);
  return match?.[1] ? decodeXml(match[1]) : "";
}

/**
 * Extrae los datos de la respuesta XML de `Consulta_DNPRC`.
 *
 * Devuelve `null` si la consulta no es correcta o no contiene una referencia
 * completa verificable. La etiqueta `cn` solo aparece en inmuebles urbanos.
 */
export function parseCadastralLookup(xml: string): CadastralLookup | null {
  if (!xml.trim()) return null;
  if (xmlTag(xml, "cuerr") === "1") return null;

  const pc1 = xmlTag(xml, "pc1");
  const pc2 = xmlTag(xml, "pc2");
  const car = xmlTag(xml, "car");
  const cc1 = xmlTag(xml, "cc1");
  const cc2 = xmlTag(xml, "cc2");
  const reference = `${pc1}${pc2}`;
  const fullReference = `${reference}${car}${cc1}${cc2}`;
  if (!isCadastralReference(reference) || !isCadastralReference(fullReference)) {
    return null;
  }

  const provinceCode = xmlTag(xml, "cp");
  const municipalityCode = xmlTag(xml, "cmc");
  if (!provinceCode || !municipalityCode) return null;

  const address = xmlTag(xml, "ldt");
  return {
    reference,
    fullReference,
    provinceCode,
    municipalityCode,
    urban: xmlTag(xml, "cn").toUpperCase() === "UR",
    ...(address ? { address } : {}),
  };
}

/** URL de la ficha del inmueble en la Sede Electrónica del Catastro. */
export function cadastralPropertyUrl(lookup: CadastralLookup): string {
  const url = new URL(CATASTRO_PROPERTY_URL);
  url.searchParams.set("UrbRus", lookup.urban ? "U" : "R");
  url.searchParams.set("RefC", lookup.fullReference);
  url.searchParams.set("from", "OVCBusqueda");
  url.searchParams.set("pest", "rc");
  url.searchParams.set("RCCompleta", lookup.reference);
  url.searchParams.set("del", lookup.provinceCode);
  url.searchParams.set("mun", lookup.municipalityCode);
  return url.toString();
}

/**
 * Resuelve la URL de la Sede del Catastro para una referencia catastral.
 *
 * Si la consulta pública falla, devuelve la página de búsqueda como
 * alternativa en lugar de ocultar el enlace. El enlace siempre lleva a la
 * Sede; solo cambia entre ficha del inmueble y búsqueda.
 */
export async function resolveCadastralInfo(
  reference: string | null | undefined,
  options: ResolveCadastralOptions = {},
): Promise<CadastralInfo> {
  const normalized = normalizeCadastralReference(reference);
  const parcel = parcelCadastralReference(normalized);
  if (!parcel) {
    return { reference: normalized, url: CATASTRO_SEARCH_URL, exact: false };
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(
      cadastralLookupUrl(parcel, options.province, options.municipality),
      {
        signal: options.signal,
        headers: { Accept: "application/xml, text/xml" },
      },
    );
    if (!response.ok) throw new Error(`Catastro respondió HTTP ${response.status}.`);
    const lookup = parseCadastralLookup(await response.text());
    if (!lookup) throw new Error("El Catastro no devolvió una ficha verificable.");
    return {
      reference: normalized,
      url: cadastralPropertyUrl(lookup),
      exact: true,
      lookup,
    };
  } catch (error) {
    if (options.signal?.aborted) throw error;
    return { reference: normalized, url: CATASTRO_SEARCH_URL, exact: false };
  }
}
