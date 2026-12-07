// Temporary DescribeCoverage probe for official MDT/MDS WCS references.
const requests = [
  {
    name: "MDT05",
    url: "https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=DescribeCoverage&coverageId=Elevacion25830_5",
  },
  {
    name: "MDS05",
    url: "https://wcs-mds.idee.es/mds?service=WCS&version=2.0.1&request=DescribeCoverage&coverageId=mds05",
  },
];

for (const request of requests) {
  try {
    const response = await fetch(request.url, {
      signal: AbortSignal.timeout(20000),
    });
    const body = await response.text();
    console.log(
      "WCS_DESCRIBE_COVERAGE",
      JSON.stringify({
        name: request.name,
        status: response.status,
        contentType: response.headers.get("content-type"),
        description: body.slice(0, 7000),
      }),
    );
  } catch (error) {
    console.log(
      "WCS_DESCRIBE_ERROR",
      request.name,
      error instanceof Error ? error.message : String(error),
    );
  }
}
