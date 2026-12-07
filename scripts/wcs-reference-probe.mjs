import { fromArrayBuffer } from "geotiff";

// Temporary WCS 2.0.1 sample extraction for official MDT/MDS coverages.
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
    coverageId: "Elevacion25830_5",
  },
  {
    name: "MDS05",
    baseUrl: "https://wcs-mds.idee.es/mds",
    coverageId: "mds05",
  },
];

for (const sample of samples) {
  for (const reference of references) {
    const delta = 2.5;
    const params = new URLSearchParams({
      service: "WCS",
      version: "2.0.1",
      request: "GetCoverage",
      coverageId: reference.coverageId,
      format: "image/tiff",
    });
    params.append("subset", `x(${sample.x - delta},${sample.x + delta})`);
    params.append("subset", `y(${sample.y - delta},${sample.y + delta})`);

    try {
      const response = await fetch(
        `${reference.baseUrl}?${params}`,
        { signal: AbortSignal.timeout(20000) },
      );
      const bytes = await response.arrayBuffer();
      if (!response.ok || !response.headers.get("content-type")?.includes("tiff")) {
        console.log(
          "WCS_SAMPLE_ERROR",
          JSON.stringify({
            point: sample.id,
            reference: reference.name,
            status: response.status,
            contentType: response.headers.get("content-type"),
            body: new TextDecoder().decode(bytes).slice(0, 1000),
          }),
        );
        continue;
      }

      const tiff = await fromArrayBuffer(bytes);
      const image = await tiff.getImage();
      const raster = await image.readRasters();
      console.log(
        "WCS_SAMPLE",
        JSON.stringify({
          point: sample.id,
          reference: reference.name,
          meshZ: sample.meshZ,
          width: image.getWidth(),
          height: image.getHeight(),
          bbox: image.getBoundingBox(),
          origin: image.getOrigin(),
          resolution: image.getResolution(),
          values: Array.from(raster[0]).slice(0, 25),
          fileDirectory: image.getFileDirectory(),
        }),
      );
    } catch (error) {
      console.log(
        "WCS_SAMPLE_ERROR",
        sample.id,
        reference.name,
        error instanceof Error ? error.message : String(error),
      );
    }
  }
}
