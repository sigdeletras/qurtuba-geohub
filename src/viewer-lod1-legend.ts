export type Lod1Use =
  | "residential"
  | "retail"
  | "office"
  | "public_services"
  | "industrial"
  | "agriculture"
  | "unknown";

export type RgbaColor = [number, number, number, number];

export type Lod1LegendItem = {
  label: string;
  color: string;
};

export const SELECTED_FILL: RgbaColor = [0, 229, 255, 245];

export const LOD1_USE_COLORS: Record<Lod1Use, RgbaColor> = {
  residential: [92, 130, 108, 200],
  retail: [198, 118, 58, 210],
  office: [82, 106, 166, 210],
  public_services: [150, 94, 154, 210],
  industrial: [118, 118, 112, 215],
  agriculture: [146, 144, 74, 210],
  unknown: [172, 162, 150, 195],
};

export const LOD1_USE_LABELS: Record<Lod1Use, string> = {
  residential: "Residencial",
  retail: "Comercio",
  office: "Oficinas",
  public_services: "Servicios públicos",
  industrial: "Industrial",
  agriculture: "Agrícola",
  unknown: "Sin uso declarado",
};

export const LOD1_USE_LEGEND: Array<{ use: Lod1Use; label: string }> = [
  { use: "residential", label: LOD1_USE_LABELS.residential },
  { use: "retail", label: LOD1_USE_LABELS.retail },
  { use: "office", label: LOD1_USE_LABELS.office },
  { use: "public_services", label: LOD1_USE_LABELS.public_services },
  { use: "industrial", label: LOD1_USE_LABELS.industrial },
  { use: "agriculture", label: LOD1_USE_LABELS.agriculture },
  { use: "unknown", label: LOD1_USE_LABELS.unknown },
];

export const DWELLING_ZERO_COLOR: RgbaColor = [72, 102, 128, 210];

export const DWELLING_NO_DATA_COLOR: RgbaColor = [130, 130, 130, 195];

export const DWELLING_COLORS: RgbaColor[] = [
  [255, 237, 160, 220],
  [254, 217, 118, 220],
  [254, 178, 76, 220],
  [253, 141, 60, 220],
  [240, 59, 32, 220],
  [189, 0, 38, 225],
  [128, 0, 38, 230],
];

export const CONSTRUCTION_NO_DATA_COLOR: RgbaColor = [130, 130, 130, 195];

/** Rampa secuencial fría (BuPu) para la fecha de construcción, distinta de viviendas. */
export const CONSTRUCTION_COLORS: RgbaColor[] = [
  [237, 248, 251, 215],
  [191, 211, 230, 220],
  [158, 188, 218, 220],
  [140, 150, 198, 225],
  [140, 107, 177, 230],
  [136, 65, 157, 235],
  [110, 1, 107, 240],
];

export function isLod1Use(value: unknown): value is Lod1Use {
  return typeof value === "string" && value in LOD1_USE_COLORS;
}

export function lod1UseColor(use: string): RgbaColor {
  return isLod1Use(use) ? LOD1_USE_COLORS[use] : LOD1_USE_COLORS.unknown;
}

export function lod1UseLabel(use: string): string {
  return isLod1Use(use) ? LOD1_USE_LABELS[use] : LOD1_USE_LABELS.unknown;
}

export function rgbaCss(color: RgbaColor): string {
  const [red, green, blue, alpha] = color;
  return `rgba(${red}, ${green}, ${blue}, ${alpha / 255})`;
}

export function lod1UseLegendItems(): Lod1LegendItem[] {
  return LOD1_USE_LEGEND.map(({ use, label }) => ({
    label,
    color: rgbaCss(LOD1_USE_COLORS[use]),
  }));
}
