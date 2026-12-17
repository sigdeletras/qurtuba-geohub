import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Catalogo } from "./catalogo-data";
import type { CapaCatalogo, GestorCapasCatalogo } from "./viewer-catalog-layers";
import {
  renderCapas,
  renderCatalogoPaneles,
  renderCatalogoToggles,
  setupPanelesCatalogo,
} from "./viewer-catalog-panels";

const catalogo = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/catalogo/index.json"), "utf8"),
) as Catalogo;
const TAXI = "movilidad-cartografia/paradas-de-taxi";

function montar() {
  const root = document.createElement("div");
  root.innerHTML = renderCatalogoToggles() + renderCatalogoPaneles();
  document.body.append(root);
  let capas: CapaCatalogo[] = [];
  const gestor = {
    capas: () => capas,
    estaCargando: () => false,
    cargar: vi.fn(async (ref: string) => {
      capas = [{ ref, visible: true }, ...capas];
      paneles.refrescar();
      return true;
    }),
    cargarVarias: vi.fn(),
    quitar: vi.fn((ref: string) => {
      capas = capas.filter((c) => c.ref !== ref);
      paneles.refrescar();
    }),
    alternar: vi.fn(),
    mover: vi.fn(),
    encuadrar: vi.fn(),
  } as unknown as GestorCapasCatalogo;
  const onOpen = vi.fn();
  const paneles = setupPanelesCatalogo(root, catalogo, gestor, { onOpen });
  return { root, gestor, paneles, onOpen };
}

describe("panel Catálogo del visor", () => {
  it("abre y cierra con aria-expanded y avisa a otros paneles", () => {
    const { root, onOpen } = montar();
    const toggle = root.querySelector<HTMLButtonElement>("#catalog-toggle")!;
    toggle.click();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(root.querySelector<HTMLElement>("#catalog-panel")!.hidden).toBe(false);
    expect(onOpen).toHaveBeenCalled();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("busca y filtra con recuento anunciado", () => {
    const { root } = montar();
    expect(root.querySelectorAll(".catalog-dataset")).toHaveLength(4);
    const q = root.querySelector<HTMLInputElement>("#catalog-q")!;
    q.value = "taxi";
    q.dispatchEvent(new Event("input", { bubbles: true }));
    expect(root.querySelectorAll(".catalog-dataset")).toHaveLength(1);
    expect(root.querySelector("#catalog-results-count")?.textContent).toBe("1 dataset");
    q.value = "zzz";
    q.dispatchEvent(new Event("input", { bubbles: true }));
    expect(root.querySelector(".catalog-empty")).not.toBeNull();
  });

  it("no repinta la lista si los filtros no cambian (evita perder clics)", () => {
    const { root } = montar();
    const boton = root.querySelector(`[data-catalog-load="${TAXI}"]`);
    root
      .querySelector("#catalog-q")!
      .dispatchEvent(new Event("change", { bubbles: true }));
    expect(root.querySelector(`[data-catalog-load="${TAXI}"]`)).toBe(boton);
  });

  it("carga una capa, abre «Capas cargadas» y muestra contador", async () => {
    const { root, gestor } = montar();
    root.querySelector<HTMLButtonElement>("#catalog-toggle")!.click();
    root.querySelector<HTMLButtonElement>(`[data-catalog-load="${TAXI}"]`)!.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(gestor.cargar).toHaveBeenCalledWith(TAXI);
    expect(root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden).toBe(
      false,
    );
    expect(root.querySelector<HTMLElement>("#catalog-layers-count")!.textContent).toBe(
      "1",
    );
    expect(
      root.querySelector<HTMLButtonElement>(`[data-catalog-load="${TAXI}"]`)!.disabled,
    ).toBe(true);
  });

  it("gestiona capas: acciones, info con simbología, ficha y descarga", async () => {
    const { root, gestor } = montar();
    await gestor.cargar(TAXI);
    root
      .querySelector<HTMLButtonElement>('[data-catalog-action="visibilidad"]')!
      .click();
    expect(gestor.alternar).toHaveBeenCalledWith(TAXI);
    root.querySelector<HTMLButtonElement>('[data-catalog-action="info"]')!.click();
    const info = root.querySelector<HTMLElement>(".catalog-layer-info")!;
    expect(info.hidden).toBe(false);
    expect(info.textContent).toContain("Simbología");
    expect(
      info.querySelector<HTMLAnchorElement>("a[download]")?.getAttribute("href"),
    ).toMatch(/\.geojson$/);
    expect(info.querySelector("a")?.getAttribute("href")).toContain(
      "catalogo.html?dataset=movilidad-cartografia",
    );
    root.querySelector<HTMLButtonElement>('[data-catalog-action="quitar"]')!.click();
    expect(gestor.quitar).toHaveBeenCalledWith(TAXI);
    expect(root.querySelector(".catalog-layer-list")).toBeNull();
  });

  it("mantiene abierto el panel al reordenar aunque se repinte la lista", async () => {
    const { root, gestor, paneles } = montar();
    await gestor.cargar(TAXI);
    paneles.abrirCapas();
    (gestor.mover as ReturnType<typeof vi.fn>).mockImplementation(() =>
      paneles.refrescar(),
    );
    root.querySelector<HTMLButtonElement>('[data-catalog-action="info"]')!.click();
    root
      .querySelector<HTMLButtonElement>('[data-catalog-action="visibilidad"]')!
      .click();
    expect(root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden).toBe(
      false,
    );
    (gestor.alternar as ReturnType<typeof vi.fn>).mockImplementation(() =>
      paneles.refrescar(),
    );
    root
      .querySelector<HTMLButtonElement>('[data-catalog-action="visibilidad"]')!
      .click();
    expect(root.querySelector<HTMLElement>("#catalog-layers-panel")!.hidden).toBe(
      false,
    );
  });

  it("deshabilita subir en la primera y bajar en la última capa", () => {
    const html = renderCapas(catalogo, [
      { ref: TAXI, visible: true },
      { ref: "ecoparques/ecoparques-visualizacion", visible: false },
    ]);
    const cont = document.createElement("div");
    cont.innerHTML = html;
    const filas = cont.querySelectorAll(".catalog-layer");
    expect(
      filas[0]!.querySelector<HTMLButtonElement>('[data-catalog-action="arriba"]')!
        .disabled,
    ).toBe(true);
    expect(
      filas[1]!.querySelector<HTMLButtonElement>('[data-catalog-action="abajo"]')!
        .disabled,
    ).toBe(true);
    expect(
      filas[1]!
        .querySelector('[data-catalog-action="visibilidad"]')!
        .getAttribute("aria-pressed"),
    ).toBe("false");
  });
});
