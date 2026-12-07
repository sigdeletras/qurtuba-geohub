// Temporary WCS 2.0.1 GetCoverage probe using the declared x/y axes.
const samples = [
  {
    name: "MDT05",
    baseUrl: "https://servicios.idee.es/wcs-inspire/mdt",
    coverageId: "Elevacion25830_5",
  },
  {
    name: "MDS05",
    baseUrl: "https://wcs-mds.idee.es/mds",
    coverageId: "mds05",
  },
];

for (const sample of samples) {
  for (const format of ["application/asc", "image/tiff"]) {
    const params = new URLSearchParams({
      service: "WCS",
      version: "2.0.1",
      request: "GetCoverage",
      coverageId: sample.coverageId,
      format,
    });
    params.append("subset", "x(343580,343585)");
    params.append("subset", "y(4194725,4194730)");
    try {
      const response = await fetch(
        `${sample.baseUrl}?${params}`,
        { signal: AbortSignal.timeout(20000) },
      );
      const contentType = response.headers.get("content-type");
      if (contentType?.includes("text") || contentType?.includes("asc")) {
        const body = await response.text();
        console.log(
          "WCS_GETCOVERAGE",
          JSON.stringify({
            sample: sample.name,
            format,
            status: response.status,
            contentType,
            body: body.slice(0, 1500),
          }),
        );
      } else {
        const bytes = new Uint8Array(await response.arrayBuffer());
        console.log(
          "WCS_GETCOVERAGE",
          JSON.stringify({
            sample: sample.name,
            format,
            status: response.status,
            contentType,
            bytes: bytes.length,
            header: Array.from(bytes.slice(0, 24)),
          }),
        );
      }
    } catch (error) {
      console.log(
        "WCS_GETCOVERAGE_ERROR",
        sample.name,
        format,
        error instanceof Error ? error.message : String(error),
      );
    }
  }
}
