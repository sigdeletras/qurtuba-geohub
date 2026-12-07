import { describe, expect, it } from "vitest";
import { createPnoa3DLayer } from "./viewer-3d";

describe("createPnoa3DLayer", () => {
  it("enables 3D picking and registers a diagnostic click handler", () => {
    const status = document.createElement("p");
    const layer = createPnoa3DLayer(status, () => true);

    expect(layer.props.pickable).toBe("3d");
    expect(layer.props.onClick).toBeTypeOf("function");
  });
});
