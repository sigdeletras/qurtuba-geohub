import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  base: "./",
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
