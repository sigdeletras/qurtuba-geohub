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
