import { describe, expect, it } from "vitest";
import {
  CATASTRO_SEARCH_URL,
  cadastralParcelUrl,
  normalizeCadastralReference,
  parcelCadastralReference,
} from "./catastro";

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

describe("cadastralParcelUrl", () => {
  it("matches the parcel page URL expected by the Sede", () => {
    expect(cadastralParcelUrl("2951101UG4925S")).toBe(
      "https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCListaBienes.aspx?RC1=2951101&RC2=UG4925S&RC3=&RC4=&esBice=&RCBice1=&RCBice2=&DenoBice=&pest=rc&final=&RCCompleta=2951101UG4925S&from=OVCBusqueda&tipoCarto=nuevo&ZV=NO&ZR=NO&anyoZV=&strFechaVR=&tematicos=&anyotem=&historica=&coordinadas=&antecedentes=&emergencias=&ambiental=",
    );
  });

  it("builds the parcel list page with RC1, RC2 and the full reference", () => {
    const url = new URL(cadastralParcelUrl("2951101UG4925S"));

    expect(url.pathname).toContain("OVCListaBienes.aspx");
    expect(url.searchParams.get("RC1")).toBe("2951101");
    expect(url.searchParams.get("RC2")).toBe("UG4925S");
    expect(url.searchParams.get("RCCompleta")).toBe("2951101UG4925S");
    expect(url.searchParams.get("pest")).toBe("rc");
    expect(url.searchParams.get("from")).toBe("OVCBusqueda");
    expect(url.searchParams.get("tipoCarto")).toBe("nuevo");
    expect(url.searchParams.get("ZV")).toBe("NO");
    expect(url.searchParams.get("ZR")).toBe("NO");
  });

  it("uses only the 14-character parcel reference when a full reference arrives", () => {
    const url = new URL(cadastralParcelUrl("2951101UG4925S0001AB"));

    expect(url.searchParams.get("RC1")).toBe("2951101");
    expect(url.searchParams.get("RC2")).toBe("UG4925S");
    expect(url.searchParams.get("RCCompleta")).toBe("2951101UG4925S");
  });

  it("falls back to the Sede search page for invalid references", () => {
    expect(cadastralParcelUrl("sin referencia")).toBe(CATASTRO_SEARCH_URL);
    expect(cadastralParcelUrl(null)).toBe(CATASTRO_SEARCH_URL);
  });
});
