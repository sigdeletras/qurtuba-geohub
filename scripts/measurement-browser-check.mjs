// Temporary browser integration probe for the 2D measurement UI.
import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));

await page.goto("http://127.0.0.1:4173/visor.html", {
  waitUntil: "domcontentloaded",
});
await page.waitForSelector("#cordoba-map canvas", { timeout: 30000 });
await page.waitForTimeout(5000);

const widget = page.locator("#measurement-widget");
const panel = page.locator("#measurement-panel");
const result = page.locator("#measurement-result");
if (!(await widget.isVisible())) throw new Error("2D measurement widget is not visible");

await page.locator("#measurement-toggle").click();
if (!(await panel.isVisible())) throw new Error("Measurement panel did not open");

const mapBounds = await page.locator("#cordoba-map").boundingBox();
if (!mapBounds) throw new Error("Map container has no bounds");
const clickMap = async (x, y) => {
  await page.mouse.click(
    mapBounds.x + mapBounds.width * x,
    mapBounds.y + mapBounds.height * y,
  );
  await page.waitForTimeout(250);
};

await page.locator('[data-measure-mode="distance"]').click();
await clickMap(0.45, 0.5);
await clickMap(0.55, 0.5);
if (!(await result.textContent()).includes("Distancia:")) {
  throw new Error(`Two-point distance failed: ${await result.textContent()}`);
}

await page.locator('[data-measure-mode="line"]').click();
await clickMap(0.45, 0.5);
await clickMap(0.55, 0.5);
await clickMap(0.55, 0.4);
await page.locator('[data-measure-action="undo"]').click();
if (!(await result.textContent()).includes("2 vértices restantes")) {
  throw new Error("Undo did not remove the last polyline vertex");
}
await page.locator('[data-measure-action="finish"]').click();
if (!(await result.textContent()).includes("Longitud:")) {
  throw new Error("Polyline length calculation failed");
}

await page.locator('[data-measure-mode="polygon"]').click();
await clickMap(0.45, 0.55);
await clickMap(0.55, 0.55);
await clickMap(0.5, 0.42);
await page.locator('[data-measure-action="finish"]').click();
if (!(await result.textContent()).includes("Superficie:")) {
  throw new Error(`Polygon area calculation failed: ${await result.textContent()}`);
}

await page.locator('[data-measure-mode="coordinate"]').click();
await clickMap(0.5, 0.5);
if (!(await result.textContent()).includes("Longitud:")) {
  throw new Error("Coordinate query failed");
}
await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
await page.locator('[data-measure-action="copy"]').click();
await page.waitForTimeout(250);
if (!(await result.textContent()).includes("copiadas")) {
  throw new Error("Coordinate copy failed");
}

await page.locator('[data-view="3d"]').click();
if (await widget.isVisible()) throw new Error("2D tools remained visible in 3D mode");
await page.locator('[data-view="2d"]').click();
if (!(await widget.isVisible())) throw new Error("2D tools did not return in 2D mode");

const mobile = await browser.newPage({ viewport: { width: 375, height: 812 } });
await mobile.goto("http://127.0.0.1:4173/visor.html", {
  waitUntil: "domcontentloaded",
});
await mobile.waitForSelector("#cordoba-map canvas", { timeout: 30000 });
await mobile.waitForTimeout(3000);
const mobileWidget = await mobile.locator("#measurement-widget").boundingBox();
await mobile.locator("#measurement-toggle").click();
const mobilePanel = await mobile.locator("#measurement-panel").boundingBox();
const mobileMetrics = await mobile.evaluate(() => ({
  width: window.innerWidth,
  scrollWidth: document.documentElement.scrollWidth,
}));
if (!mobileWidget || mobileWidget.x < 0 || mobileWidget.x + mobileWidget.width > 375) {
  throw new Error(`Measurement toggle overflows mobile viewport: ${JSON.stringify(mobileWidget)}`);
}
if (!mobilePanel || mobilePanel.x < 0 || mobilePanel.x + mobilePanel.width > 375) {
  throw new Error(`Expanded measurement panel overflows mobile viewport: ${JSON.stringify(mobilePanel)}`);
}
if (mobileMetrics.scrollWidth > mobileMetrics.width) {
  throw new Error(`Horizontal overflow on mobile: ${JSON.stringify(mobileMetrics)}`);
}
if (errors.length) throw new Error(`Browser errors: ${errors.join(" | ")}`);

console.log(
  "MEASUREMENT_BROWSER_RESULT",
  JSON.stringify({
    distance: "passed",
    polylineLength: "passed",
    undo: "passed",
    polygonArea: "passed",
    coordinateCopy: "passed",
    viewContext: "passed",
    mobile: { widget: mobileWidget, panel: mobilePanel, metrics: mobileMetrics },
  }),
);
await browser.close();
