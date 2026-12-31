import { describe, expect, it } from "vitest";
import { desplazamientoPopup } from "./viewer-popup";

const caja = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  right,
  bottom,
});
const LIBRE = caja(60, 150, 314, 560);

describe("desplazamientoPopup", () => {
  it("no mueve el mapa si el popup ya está en la zona libre", () => {
    expect(desplazamientoPopup(caja(62, 160, 300, 300), LIBRE)).toEqual([0, 0]);
  });

  it("lo saca de debajo de la barra lateral y del zoom", () => {
    expect(desplazamientoPopup(caja(10, 20, 250, 200), LIBRE)).toEqual([-50, -130]);
  });

  it("lo separa del borde derecho y de la tabla", () => {
    expect(desplazamientoPopup(caja(90, 400, 330, 600), LIBRE)).toEqual([16, 40]);
  });

  it("si no cabe, prioriza el inicio del popup", () => {
    expect(desplazamientoPopup(caja(70, 160, 400, 300), LIBRE)).toEqual([10, 0]);
  });
});
