import { describe, expect, it } from "vitest";
import {
  createPnoa3DLayer,
  createPnoa3DCoordinateTools,
  formatPnoaCoordinate,
  parsePnoaCoordinate,
} from "./viewer-3d";

describe("createPnoa3DLayer", () => {
  it("enables 3D picking and registers a diagnostic click handler", () => {
    const status = document.createElement("p");
    const layer = createPnoa3DLayer(status, () => true);

    expect(layer.props.pickable).toBe("3d");
    expect(layer.props.onClick).toBeTypeOf("function");
  });

  it("parses only valid longitude, latitude and optional Z from PNOA", () => {
    expect(parsePnoaCoordinate([-4.7787594493, 37.886644124, 127.374683])).toEqual({
      longitude: -4.7787594493,
      latitude: 37.886644124,
      z: 127.374683,
    });
    expect(parsePnoaCoordinate([-4.7787594493, 37.886644124])).toEqual({
      longitude: -4.7787594493,
      latitude: 37.886644124,
    });
    expect(parsePnoaCoordinate(null)).toBeNull();
    expect(parsePnoaCoordinate([Number.NaN, 37])).toBeNull();
    expect(parsePnoaCoordinate([181, 37])).toBeNull();
  });

  it("formats Z as an unlabeled PNOA return value", () => {
    const formatted = formatPnoaCoordinate({
      longitude: -4.7787594493,
      latitude: 37.886644124,
      z: 127.374683,
    });

    expect(formatted).toContain("Longitud:");
    expect(formatted).toContain("Latitud:");
    expect(formatted).toContain("Z devuelta por PNOA 3D:");
    expect(formatted).not.toContain("cota");
    expect(formatted).not.toContain("altitud");
  });

  it("clears the UI state when the 3D picking callback finds no intersection", () => {
    const status = document.createElement("p");
    let missed = false;
    const layer = createPnoa3DLayer(
      status,
      () => true,
      () => undefined,
      () => {
        missed = true;
      },
    );

    layer.props.onClick?.(
      { picked: false, coordinate: undefined } as never,
      {} as never,
    );

    expect(missed).toBe(true);
    expect(status.textContent).toContain("No se encontró");
  });

  it("closes the 3D coordinate panel with Escape and restores toggle focus", () => {
    const root = document.createElement("div");
    root.innerHTML = `
      <div id="pnoa-coordinate-widget">
        <button id="pnoa-coordinate-toggle" aria-expanded="true" aria-controls="pnoa-coordinate-panel"></button>
        <div id="pnoa-coordinate-panel" role="group">
          <button data-pnoa-action="copy" disabled></button>
          <button data-pnoa-action="clear"></button>
          <p id="pnoa-coordinate-result"></p>
        </div>
      </div>
    `;
    const tools = createPnoa3DCoordinateTools(root);
    tools.showCoordinate([-4.7787594493, 37.886644124, 127.374683]);
    document.body.append(root);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

    const panel = root.querySelector<HTMLElement>("#pnoa-coordinate-panel");
    const toggle = root.querySelector<HTMLButtonElement>("#pnoa-coordinate-toggle");
    expect(panel?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
    root.remove();
  });
});
