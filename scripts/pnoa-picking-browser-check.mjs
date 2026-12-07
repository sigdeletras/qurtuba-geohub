import { chromium } from "playwright";

const tilesetUrl = "https://servicios3d.idee.es/pnoa-ma/json/tileset.json";
const tilesetResponse = await fetch(tilesetUrl);
if (!tilesetResponse.ok) {
  throw new Error(`PNOA tileset HTTP ${tilesetResponse.status}`);
}
const tileset = await tilesetResponse.json();
console.log(
  "PNOA_TILESET",
  JSON.stringify({
    status: tilesetResponse.status,
    contentType: tilesetResponse.headers.get("content-type"),
    asset: tileset.asset,
    geometricError: tileset.geometricError,
    rootBoundingVolume: tileset.root?.boundingVolume,
    rootTransform: tileset.root?.transform,
    rootContent: tileset.root?.content,
    firstChildContent: tileset.root?.children?.[0]?.content,
  }),
);

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const picks = [];
const errors = [];

page.on("pageerror", (error) => errors.push(error.message));
page.on("console", async (message) => {
  if (message.type() === "error") errors.push(message.text());
  if (message.text().includes("Diagnóstico de picking PNOA 3D")) {
    const args = await Promise.all(
      message.args().map((argument) =>
        argument.jsonValue().catch(() => null),
      ),
    );
    picks.push(args[1] ?? null);
    console.log("PNOA_PICK", JSON.stringify(args[1] ?? null));
  }
});

await page.goto("http://127.0.0.1:4173/visor.html", {
  waitUntil: "domcontentloaded",
});
await page.waitForSelector("#cordoba-map canvas", { timeout: 30000 });
await page.waitForTimeout(3000);
await page.locator('[data-view="3d"]').click();
await page.waitForTimeout(25000);

const mapBounds = await page.locator("#cordoba-map").boundingBox();
if (!mapBounds) throw new Error("MapLibre map container has no bounds");

const positions = [
  [0.5, 0.5],
  [0.42, 0.48],
  [0.58, 0.48],
  [0.46, 0.58],
  [0.54, 0.58],
];
for (const [xRatio, yRatio] of positions) {
  await page.mouse.click(
    mapBounds.x + mapBounds.width * xRatio,
    mapBounds.y + mapBounds.height * yRatio,
  );
  await page.waitForTimeout(1200);
}

console.log(
  "PNOA_BROWSER_RESULT",
  JSON.stringify({
    picks: picks.length,
    pickedCoordinates: picks.map((pick) => pick?.coordinate ?? null),
    errors: errors.slice(0, 20),
    status: await page.locator("#viewer-status").textContent(),
  }),
);
await page.screenshot({ path: "/tmp/qurtuba-pnoa-picking.png", fullPage: true });
await browser.close();

if (picks.length === 0) {
  process.exitCode = 2;
}
