// Temporary probe of official WCS metadata for PNOA height-reference assessment.
const services = [
  {
    name: "MDT",
    url: "https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCapabilities",
  },
  {
    name: "MDS",
    url: "https://wcs-mds.idee.es/mds?service=WCS&version=2.0.1&request=GetCapabilities",
  },
];

for (const service of services) {
  try {
    const response = await fetch(service.url, {
      signal: AbortSignal.timeout(20000),
    });
    const body = await response.text();
    const ids = [
      ...body.matchAll(/<(?:[\\w.-]+:)?CoverageId[^>]*>([^<]+)</g),
    ].map((match) => match[1]);
    const names = [
      ...body.matchAll(/<(?:[\\w.-]+:)?name[^>]*>([^<]+)</g),
    ]
      .map((match) => match[1])
      .filter((name) => /elev|mdt|mds/i.test(name))
      .slice(0, 30);
    console.log(
      "WCS_CAPABILITIES",
      JSON.stringify({
        name: service.name,
        status: response.status,
        contentType: response.headers.get("content-type"),
        coverageIds: ids.slice(0, 50),
        matchingNames: names,
        snippet: body.slice(0, 3000),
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
