import { describe, expect, it, vi } from "vitest";
import {
  CATASTRO_SEARCH_URL,
  cadastralLookupUrl,
  cadastralPropertyUrl,
  normalizeCadastralReference,
  parcelCadastralReference,
  parseCadastralLookup,
  resolveCadastralInfo,
} from "./catastro";

const URBAN_XML = `<?xml version="1.0" encoding="utf-8"?>
<consulta_dnp xmlns="http://www.catastro.meh.es/">
  <control><cudnp>1</cudnp><cucons>10</cucons><cucul>0</cucul></control>
  <bico>
    <bi>
      <idbi>
        <cn>UR</cn>
        <rc>
          <pc1>1356301</pc1>
          <pc2>UG4915N</pc2>
          <car>0001</car>
          <cc1>O</cc1>
          <cc2>P</cc2>
        </rc>
      </idbi>
      <dt>
        <loine><cp>14</cp><cm>21</cm></loine>
        <cmc>900</cmc>
        <ldt>CL RAMON TOLEDANO CUENCA 201</ldt>
      </dt>
    </bi>
  </bico>
</consulta_dnp>`;

const RURAL_XML = `<?xml version="1.0" encoding="utf-8"?>
<consulta_dnp xmlns="http://www.catastro.meh.es/">
  <control><cudnp>1</cudnp></control>
  <bico>
    <bi>
      <idbi>
        <rc>
          <pc1>14900A1</pc1>
          <pc2>0600035</pc2>
          <car>0000</car>
          <cc1>M</cc1>
          <cc2>W</cc2>
        </rc>
      </idbi>
      <dt>
        <loine><cp>14</cp><cm>21</cm></loine>
        <cmc>900</cmc>
      </dt>
    </bi>
  </bico>
</consulta_dnp>`;

const ERROR_XML = `<?xml version="1.0" encoding="utf-8"?>
<consulta_dnp>
  <control><cuerr>1</cuerr></control>
  <lerr><err><cod>12</cod><des>LA PROVINCIA NO EXISTE</des></err></lerr>
</consulta_dnp>`;

function fakeResponse(xml: string, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => xml,
  } as Response;
}

describe("normalizeCadastralReference", () => {
  it("removes separators and normalizes case", () => {
    expect(normalizeCadastralReference(" 1356301-ug4915n ")).toBe("1356301UG4915N");
    expect(normalizeCadastralReference(null)).toBe("");
  });

  it("extracts the 14-character parcel reference", () => {
    expect(parcelCadastralReference("1356301UG4915N0001OP")).toBe("1356301UG4915N");
    expect(parcelCadastralReference("1356301UG4915N")).toBe("1356301UG4915N");
    expect(parcelCadastralReference("no-es-una-referencia")).toBe("");
  });
});

describe("cadastralLookupUrl", () => {
  it("sends the province and municipality names required by the service", () => {
    const url = new URL(cadastralLookupUrl("1356301UG4915N", "Córdoba", "Córdoba"));

    expect(url.searchParams.get("Provincia")).toBe("Córdoba");
    expect(url.searchParams.get("Municipio")).toBe("Córdoba");
    expect(url.searchParams.get("RC")).toBe("1356301UG4915N");
  });
});

describe("parseCadastralLookup", () => {
  it("builds the full 20-character reference and the urban data", () => {
    expect(parseCadastralLookup(URBAN_XML)).toEqual({
      reference: "1356301UG4915N",
      fullReference: "1356301UG4915N0001OP",
      provinceCode: "14",
      municipalityCode: "900",
      urban: true,
      address: "CL RAMON TOLEDANO CUENCA 201",
    });
  });

  it("classifies references without cn as rural", () => {
    expect(parseCadastralLookup(RURAL_XML)).toMatchObject({
      reference: "14900A10600035",
      fullReference: "14900A106000350000MW",
      provinceCode: "14",
      municipalityCode: "900",
      urban: false,
    });
  });

  it("rejects error responses and incomplete references", () => {
    expect(parseCadastralLookup(ERROR_XML)).toBeNull();
    expect(parseCadastralLookup("")).toBeNull();
    expect(
      parseCadastralLookup("<consulta_dnp><pc1>123</pc1></consulta_dnp>"),
    ).toBeNull();
  });
});

describe("cadastralPropertyUrl", () => {
  it("uses the identifiers required by the property page", () => {
    const lookup = parseCadastralLookup(URBAN_XML);
    expect(lookup).not.toBeNull();
    if (!lookup) return;

    const url = new URL(cadastralPropertyUrl(lookup));
    expect(url.pathname).toContain("OVCConCiud.aspx");
    expect(url.searchParams.get("UrbRus")).toBe("U");
    expect(url.searchParams.get("RefC")).toBe("1356301UG4915N0001OP");
    expect(url.searchParams.get("RCCompleta")).toBe("1356301UG4915N");
    expect(url.searchParams.get("del")).toBe("14");
    expect(url.searchParams.get("mun")).toBe("900");
  });

  it("marks rural properties with UrbRus=R", () => {
    const lookup = parseCadastralLookup(RURAL_XML);
    expect(lookup).not.toBeNull();
    if (!lookup) return;

    const url = new URL(cadastralPropertyUrl(lookup));
    expect(url.searchParams.get("UrbRus")).toBe("R");
  });
});

describe("resolveCadastralInfo", () => {
  it("resolves a property URL from the public Catastro lookup", async () => {
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse(URBAN_XML));

    const info = await resolveCadastralInfo("1356301UG4915N", {
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(info.exact).toBe(true);
    expect(info.lookup?.fullReference).toBe("1356301UG4915N0001OP");
    const url = new URL(info.url);
    expect(url.searchParams.get("RefC")).toBe("1356301UG4915N0001OP");
    expect(url.searchParams.get("RCCompleta")).toBe("1356301UG4915N");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the Sede search page when the lookup fails", async () => {
    const failing = vi.fn().mockResolvedValue(fakeResponse("", 500));
    const info = await resolveCadastralInfo("1356301UG4915N", {
      fetchImpl: failing as unknown as typeof fetch,
    });

    expect(info.exact).toBe(false);
    expect(info.url).toBe(CATASTRO_SEARCH_URL);
  });

  it("falls back without calling the service for invalid references", async () => {
    const fetchMock = vi.fn();
    const info = await resolveCadastralInfo("sin referencia", {
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(info.exact).toBe(false);
    expect(info.url).toBe(CATASTRO_SEARCH_URL);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
