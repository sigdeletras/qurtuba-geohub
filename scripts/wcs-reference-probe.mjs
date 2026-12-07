// Temporary probe of official WCS elevation values in ETRS89 / UTM zone 30N.
const samples = [
  {
    id: "p1",
    x: 343583.3524246244,
    y: 4194729.376503862,
    meshZ: 127.37468302898559,
  },
  {
    id: "p2",
    x: 343461.93822156277,
    y: 4194718.265674612,
    meshZ: 134.41235504735087,
  },
  {
    id: "p3",
    x: 343689.23404682707,
    y: 4194793.405846189,
    meshZ: 130.26660895445238,
  },
  {
    id: "p4",
    x: 343573.08091515873,
    y: 4194578.059412501,
    meshZ: 140.3998020421177,
  },
  {
    id: "p5",
    x: 343673.90169677,
    y: 4194619.625494973,
    meshZ: 132.10691532764312,
  },
];

const references = [
  {
    name: "MDT05",
    baseUrl: "https://servicios.idee.es/wcs-inspire/mdt",
    coverage: "Elevacion25830_5",
  },
  {
    name: "MDS05",
    baseUrl: "https://wcs-mds.idee.es/mds",
    coverage: "mds05",
  },
];

for (const sample of samples) {
  for (const reference of references) {
    const delta = 2.5;
    const params = new URLSearchParams({
      service: "WCS",
      request: "GetCoverage",
      version: "1.0.0",
      coverage: reference.coverage,
      bbox: [
        sample.x - delta,
        sample.y - delta,
        sample.x + delta,
        sample.y + delta,
      ].join(","),
      crs: "EPSG:25830",
      format: "ArcGrid",
      width: "1",
      height: "1",
      interpolationMethod: "bilinear",
    });

    try {
      const response = await fetch(
        `${reference.baseUrl}?${params}`,
        { signal: AbortSignal.timeout(20000) },
      );
      const body = await response.text();
      console.log(
        "ELEVATION_REFERENCE",
        JSON.stringify({
          point: sample.id,
          reference: reference.name,
          status: response.status,
          contentType: response.headers.get("content-type"),
          x: sample.x,
          y: sample.y,
          meshZ: sample.meshZ,
          body: body.slice(0, 1000),
        }),
      );
    } catch (error) {
      console.log(
        "ELEVATION_REFERENCE_ERROR",
        sample.id,
        reference.name,
        error instanceof Error ? error.message : String(error),
      );
    }
  }
}
