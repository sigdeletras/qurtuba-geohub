// Temporary probe of official WCS metadata for PNOA height-reference assessment.
const services = [
  {
    name: "MDT-WCS-2.0",
    url: "https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCapabilities",
  },
  {
    name: "MDT-WCS-1.0",
    url: "https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=1.0.0&request=GetCapabilities",
  },
  {
    name: "MDS-WCS-2.0",
    url: "https://wcs-mds.idee.es/mds?service=WCS&version=2.0.1&request=GetCapabilities",
  },
  {
    name: "MDS-WCS-1.0",
    url: "https://wcs-mds.idee.es/mds?service=WCS&version=1.0.0&request=GetCapabilities",
  },
];

for (const service of services) {
  try {
    const response = await fetch(service.url, {
      signal: AbortSignal.timeout(20000),
    });
    const body = await response.text();
    const ids = [...body.matchAll(/CoverageId[^>]*>([^<]+)/gi)].map(
      (match) => match[1],
    );
    const names = [...body.matchAll(/<[^>]*name[^>]*>([^<]+)/gi)]
      .map((match) => match[1])
      .filter((name) => /elev|mdt|mds|superficie/i.test(name))
      .slice(0, 40);
    const coverageSnippets = body
      .split(/(?=<[^>]*CoverageSummary)/i)
      .filter((part) => /CoverageSummary/i.test(part))
      .slice(0, 10)
      .map((part) => part.slice(0, 500));
    console.log(
      "WCS_CAPABILITIES",
      JSON.stringify({
        name: service.name,
        status: response.status,
        contentType: response.headers.get("content-type"),
        coverageIds: ids.slice(0, 50),
        matchingNames: names,
        coverageSnippets,
      }),
    );
  } catch (error) {
    console.log(
      "WCS_ERROR",
      service.name,
      error instanceof Error ? error.message : String(error),
    );
  }
}

const sample = {
  longitude: -4.778759449264251,
  latitude: 37.88664412399723,
  meshZ: 127.37468302898559,
};
const delta = 0.00005;
const params = new URLSearchParams({
  service: "WCS",
  request: "GetCoverage",
  version: "1.0.0",
  coverage: "Elevacion4258_5",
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
    `https://servicios.idee.es/wcs-inspire/mdt?${params}`,
    { signal: AbortSignal.timeout(20000) },
  );
  const body = await response.text();
  console.log(
    "MDT_REFERENCE_SAMPLE",
    JSON.stringify({
      status: response.status,
      contentType: response.headers.get("content-type"),
      sample,
      body: body.slice(0, 2000),
    }),
  );
} catch (error) {
  console.log(
    "MDT_REFERENCE_ERROR",
    error instanceof Error ? error.message : String(error),
  );
}
