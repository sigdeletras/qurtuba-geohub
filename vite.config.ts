import { defineConfig } from "vitest/config";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  contarCatalogo,
  type Catalogo,
  type CifrasCatalogo,
} from "./src/catalogo-data.ts";

const INDICE_CATALOGO = resolve(process.cwd(), "public/data/catalogo/index.json");

export function leerCifrasCatalogo(ruta: string): CifrasCatalogo | null {
  try {
    return contarCatalogo(JSON.parse(readFileSync(ruta, "utf8")) as Catalogo);
  } catch (error) {
    console.warn("Portada sin cifras del catálogo:", error);
    return null;
  }
}

export default defineConfig({
  base: "./",
  define: {
    __CIFRAS_CATALOGO__: JSON.stringify(leerCifrasCatalogo(INDICE_CATALOGO)),
  },
  build: {
    rollupOptions: {
      input: {
        home: resolve(process.cwd(), "index.html"),
        viewer: resolve(process.cwd(), "visor.html"),
        gemelo: resolve(process.cwd(), "gemelo.html"),
        "vista-aerea-3d": resolve(process.cwd(), "vista-aerea-3d.html"),
        ficha: resolve(process.cwd(), "ficha.html"),
        catalog: resolve(process.cwd(), "catalogo.html"),
        origin: resolve(process.cwd(), "origen.html"),
        buildProcess: resolve(process.cwd(), "como-se-construye.html"),
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
  },
});
