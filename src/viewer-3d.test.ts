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

  it("opens the 3D coordinate context and closes it with Escape", () => {
    const root = document.createElement("div");
    root.innerHTML = `
      <div class="viewer-toolbar">
        <div id="pnoa-coordinate-tools-3d" role="group" hidden>
          <button id="pnoa-coordinate-toggle" aria-expanded="false" aria-controls="pnoa-coordinate-context"></button>
        </div>
      </div>
      <div id="pnoa-coordinate-context" hidden>
        <div role="group">
          <button data-pnoa-action="copy" disabled></button>
          <button data-pnoa-action="clear"></button>
        </div>
        <p id="pnoa-coordinate-result"></p>
      </div>
    `;
    const tools = createPnoa3DCoordinateTools(root);
    tools.setEnabled(true);
    document.body.append(root);

    const toolsGroup = root.querySelector<HTMLElement>("#pnoa-coordinate-tools-3d");
    const context = root.querySelector<HTMLElement>("#pnoa-coordinate-context");
    const toggle = root.querySelector<HTMLButtonElement>("#pnoa-coordinate-toggle");

    expect(toolsGroup?.hidden).toBe(false);

    toggle?.click();
    expect(context?.hidden).toBe(false);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");

    tools.showCoordinate([-4.7787594493, 37.886644124, 127.374683]);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

    expect(context?.hidden).toBe(true);
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
    root.remove();
  });
});
