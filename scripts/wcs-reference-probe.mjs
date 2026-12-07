// Temporary probe of official WCS metadata and elevation samples.
const samples = [
  {
    id: "p1",
    longitude: -4.778759449264251,
    latitude: 37.88664412399723,
    meshZ: 127.37468302898559,
  },
  {
    id: "p2",
    longitude: -4.780137140117291,
    latitude: 37.8865231619514,
    meshZ: 134.41235504735087,
  },
  {
    id: "p3",
    longitude: -4.777569774884352,
    latitude: 37.88723913169472,
    meshZ: 130.26660895445238,
  },
  {
    id: "p4",
    longitude: -4.778843400998394,
    latitude: 37.88527918587031,
    meshZ: 140.3998020421177,
  },
  {
    id: "p5",
    longitude: -4.777706407789445,
    latitude: 37.885670959680304,
    meshZ: 132.10691532764312,
  },
];

const references = [
  {
    name: "MDT05",
    baseUrl: "https://servicios.idee.es/wcs-inspire/mdt",
    coverage: "Elevacion4258_5",
  },
  {
    name: "MDS05",
    baseUrl: "https://wcs-mds.idee.es/mds",
    coverage: "mds05",
  },
];

for (const sample of samples) {
  for (const reference of references) {
    const delta = 0.00005;
    const params = new URLSearchParams({
      service: "WCS",
      request: "GetCoverage",
      version: "1.0.0",
      coverage: reference.coverage,
      bbox: [
        sample.longitude - delta,
        sample.latitude - delta,
        sample.longitude + delta,
        sample.latitude + delta,
      ].join(","),
      crs: "EPSG:4258",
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
