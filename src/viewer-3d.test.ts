import { describe, expect, it, vi } from "vitest";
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

  it("does not overwrite unrelated status messages on tile load", () => {
    const status = document.createElement("p");
    const layer = createPnoa3DLayer(status, () => true);

    status.textContent = "LOD1 del Distrito Noroeste cargado: 1370 edificios.";
    layer.props.onTileLoad?.({ id: "tile" } as never);
    expect(status.textContent).toBe(
      "LOD1 del Distrito Noroeste cargado: 1370 edificios.",
    );

    status.textContent = "Cargando teselas 3D PNOA…";
    layer.props.onTileLoad?.({ id: "tile" } as never);
    expect(status.textContent).toBe("Teselas 3D PNOA cargadas.");
  });

  it("no cuenta un subtileset JSON como tesela cargada", () => {
    const status = document.createElement("p");
    status.textContent = "Cargando teselas 3D PNOA…";
    const onTileEvent = vi.fn();
    const layer = createPnoa3DLayer(
      status,
      () => true,
      undefined,
      undefined,
      undefined,
      onTileEvent,
    );

    layer.props.onTileLoad?.({ contentUrl: "https://x/COR/tileset.json?v=1" } as never);
    expect(onTileEvent).not.toHaveBeenCalled();
    expect(status.textContent).toBe("Cargando teselas 3D PNOA…");

    layer.props.onTileLoad?.({ contentUrl: "https://x/COR/0/0.b3dm" } as never);
    expect(onTileEvent).toHaveBeenCalledWith(true);
  });

  it("ignores clicks when the PNOA query is not active", () => {
    const status = document.createElement("p");
    const missed = vi.fn();
    const layer = createPnoa3DLayer(
      status,
      () => true,
      () => undefined,
      missed,
      () => false,
    );

    layer.props.onClick?.(
      { picked: false, coordinate: undefined } as never,
      {} as never,
    );

    expect(missed).not.toHaveBeenCalled();
    expect(status.textContent).toBe("");
    expect(layer.props.pickable).toBe("3d");
  });

  it("disables the query and explains why when PNOA is unavailable", () => {
    const root = document.createElement("div");
    root.innerHTML = `
      <div class="viewer-toolbar">
        <div id="pnoa-coordinate-tools-3d" role="group">
          <button id="pnoa-coordinate-toggle" aria-expanded="false" aria-controls="pnoa-coordinate-context"></button>
          <p id="pnoa-coordinate-unavailable" hidden></p>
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
    const onQueryChange = vi.fn();
    const tools = createPnoa3DCoordinateTools(root, { onQueryChange });
    tools.setEnabled(true);
    const toggle = root.querySelector<HTMLButtonElement>("#pnoa-coordinate-toggle");
    const context = root.querySelector<HTMLElement>("#pnoa-coordinate-context");
    const hint = root.querySelector<HTMLElement>("#pnoa-coordinate-unavailable");

    toggle?.click();
    expect(tools.isQueryActive()).toBe(true);
    expect(context?.hidden).toBe(false);
    onQueryChange.mockClear();

    const message =
      "Activa la capa «Teselas 3D PNOA» en el menú Capas para consultar coordenadas en 3D.";
    tools.setAvailable(false, message);

    expect(toggle?.disabled).toBe(true);
    expect(context?.hidden).toBe(true);
    expect(hint?.hidden).toBe(false);
    expect(hint?.textContent).toBe(message);
    expect(tools.isQueryActive()).toBe(false);
    expect(onQueryChange).toHaveBeenCalledWith(false);

    toggle?.click();
    expect(context?.hidden).toBe(true);

    tools.setAvailable(true);
    expect(toggle?.disabled).toBe(false);
    expect(hint?.hidden).toBe(true);
    toggle?.click();
    expect(tools.isQueryActive()).toBe(true);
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
