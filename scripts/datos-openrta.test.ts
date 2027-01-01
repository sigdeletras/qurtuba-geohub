// @vitest-environment node
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aplicar,
  entornoGit,
  exportar,
  firmaConfiguracion,
  guardar,
  leerConfig,
  obtener,
  preparar,
  resumen,
  verificar,
} from "./datos-openrta.mjs";

const REF = "refs/heads/datos/openrta";
const COMMIT = "a".repeat(40);
const config = leerConfig();
const hash = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");

let raiz: string;
beforeEach(() => {
  raiz = mkdtempSync(join(tmpdir(), "openrta-test-"));
});
afterEach(() => {
  rmSync(raiz, { recursive: true, force: true });
});

const leer = (ruta: string) => JSON.parse(readFileSync(ruta, "utf8"));
const escribir = (ruta: string, contenido: string) => {
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, contenido);
};

const geojson = (n: number) =>
  `{"features":[\n${Array.from(
    { length: n },
    (_, i) =>
      `{"geometry":{"coordinates":[-4.7,37.8],"type":"Point"},"properties":{"id":${i}},"type":"Feature"}`,
  ).join(",\n")}\n],"type":"FeatureCollection"}\n`;

/** Catálogo sintético con un índice en CRLF y otro dataset que no debe cambiar. */
function catalogo(
  nombre: string,
  recursos: Record<string, number>,
  actualizado = "2030-01-02",
) {
  const carpeta = join(raiz, nombre);
  const dataset = {
    id: "openrta-cordoba",
    titulo: "T",
    descripcion: "D",
    temas: ["turismo"],
    productor: "P",
    ambito: ["Municipio"],
    actualizado,
    licencia: { id: "CC-BY-4.0", nombre: "CC", url: "https://example.org/l" },
    atribucion: "A",
    fuente_url: "https://example.org/f",
    formato: "GeoJSON",
    color: "#235ccd",
    recursos: Object.entries(recursos).map(([id, n]) => {
      const contenido = geojson(n);
      escribir(join(carpeta, "openrta", "openrta-cordoba", `${id}.geojson`), contenido);
      return {
        id,
        nombre: `Categoría ${id}`,
        descripcion: "D",
        formato: "GeoJSON",
        archivo: `data/catalogo/openrta/openrta-cordoba/${id}.geojson`,
        url_origen: "https://example.org/f",
        bytes: Buffer.byteLength(contenido),
        sha256: hash(contenido),
        entidades: n,
        geometria: ["Point"],
        bbox: [-4.7, 37.8, -4.7, 37.8],
        transformaciones: ["Una."],
      };
    }),
  };
  const indice = {
    schema_version: "1.0",
    temas: [{ id: "otro" }, { id: "turismo" }],
    datasets: [{ id: "otro", temas: ["otro"], recursos: [], n: 1.5 }, dataset],
  };
  escribir(
    join(carpeta, "index.json"),
    `${JSON.stringify(indice, null, 2)}\n`.replaceAll("\n", "\r\n"),
  );
  return carpeta;
}

const captura = (lastUpdateData = "2030-01-02T23:30:00.000Z") => {
  const ruta = join(raiz, "captura.json");
  escribir(
    ruta,
    JSON.stringify({
      lastUpdateData,
      consultado: "2030-01-03T04:17:00Z",
      sha256: "b".repeat(64),
    }),
  );
  return ruta;
};

const RECURSOS = { "viviendas-uso-turistico": 3, "campamentos-turismo": 1 };

function datos(nombre = "datos", recursos: Record<string, number> = RECURSOS) {
  const destino = join(raiz, nombre);
  exportar({
    catalogo: catalogo(`${nombre}-origen`, recursos),
    captura: captura(),
    destino,
    commit: COMMIT,
  });
  return destino;
}

const shas = (carpeta: string) =>
  Object.fromEntries(
    readdirSync(carpeta)
      .sort()
      .map((n) => [n.replace(".geojson", ""), hash(readFileSync(join(carpeta, n)))]),
  );

const editar = (ruta: string, cambio: (valor: any) => void) => {
  const valor = leer(ruta);
  cambio(valor);
  writeFileSync(ruta, JSON.stringify(valor));
};

describe("exportar, verificar y aplicar", () => {
  it("hacen la ida y vuelta sin cambiar bytes ni el resto del índice", () => {
    const carpeta = datos();
    expect(readdirSync(carpeta).sort()).toEqual([
      ".gitattributes",
      "README.md",
      "dataset.json",
      "estado.json",
      "recursos",
    ]);
    expect(leer(join(carpeta, "estado.json"))).toMatchObject({
      formato: 1,
      commit: COMMIT,
      firma: firmaConfiguracion(),
    });
    const destino = catalogo("destino", { "casas-rurales": 2 }, "2029-01-01");
    const antes = readFileSync(join(destino, "index.json"), "utf8");
    aplicar({ datos: carpeta, catalogo: destino });

    const origen = join(raiz, "datos-origen");
    expect(readFileSync(join(destino, "index.json"), "utf8")).toBe(
      readFileSync(join(origen, "index.json"), "utf8"),
    );
    expect(antes).toContain("\r\n");
    // Los ficheros de categorías que ya no existen se retiran.
    expect(shas(join(destino, "openrta", "openrta-cordoba"))).toEqual(
      shas(join(origen, "openrta", "openrta-cordoba")),
    );
  });

  it("resume recuentos y avisos sin nombres", () => {
    const informe = join(raiz, "informe.json");
    writeFileSync(informe, JSON.stringify({ avisos: ["Aviso de prueba."] }));
    const texto = resumen({ datos: datos(), informe });
    expect(texto).toContain("| viviendas-uso-turistico | 3 |");
    expect(texto).toContain("| **Total** | **4** |");
    expect(texto).toContain("- Aviso de prueba.");
  });

  const geo = "recursos/campamentos-turismo.geojson";
  const recurso = (d: any) => d.recursos[0];
  it.each<[string, (carpeta: string) => void, RegExp]>([
    [
      "un fichero alterado",
      (c) => writeFileSync(join(c, geo), geojson(2)),
      /bytes|sha256/,
    ],
    ["un fichero que falta", (c) => rmSync(join(c, geo)), /Falta el fichero/],
    [
      "un fichero no declarado",
      (c) => writeFileSync(join(c, "recursos", "otro.geojson"), geojson(1)),
      /no declarado/,
    ],
    [
      "un fichero ajeno",
      (c) => writeFileSync(join(c, "captura.json"), "{}"),
      /no permitido/,
    ],
    ["una carpeta ajena", (c) => mkdirSync(join(c, "otra")), /no permitido/],
    [
      "una ruta con ..",
      (c) =>
        editar(join(c, "dataset.json"), (d) => {
          recurso(d).archivo = "data/catalogo/openrta/openrta-cordoba/../../x.geojson";
        }),
      /archivo/,
    ],
    [
      "una ruta absoluta",
      (c) =>
        editar(join(c, "dataset.json"), (d) => {
          recurso(d).archivo = "/etc/passwd";
        }),
      /archivo/,
    ],
    [
      "un id con ruta",
      (c) =>
        editar(join(c, "dataset.json"), (d) => {
          recurso(d).id = "../x";
        }),
      /id de recurso/,
    ],
    [
      "un recuento distinto",
      (c) =>
        editar(join(c, "dataset.json"), (d) => {
          recurso(d).entidades = 7;
        }),
      /entidades/,
    ],
    [
      "otro dataset",
      (c) =>
        editar(join(c, "dataset.json"), (d) => {
          d.id = "dera-x";
        }),
      /«id»/,
    ],
    [
      "una fecha que no cuadra",
      (c) =>
        editar(join(c, "dataset.json"), (d) => {
          d.actualizado = "2031-01-01";
        }),
      /actualizado/,
    ],
    [
      "un enlace javascript",
      (c) =>
        editar(join(c, "dataset.json"), (d) => {
          d.fuente_url = "javascript:alert(1)";
        }),
      /fuente_url/,
    ],
    [
      "un formato desconocido",
      (c) =>
        editar(join(c, "estado.json"), (e) => {
          e.formato = 2;
        }),
      /formato/,
    ],
    [
      "una fecha con salto de línea",
      (c) =>
        editar(join(c, "estado.json"), (e) => {
          e.lastUpdateData += "\nsha=1";
        }),
      /lastUpdateData/,
    ],
    [
      "otros atributos de Git",
      (c) => writeFileSync(join(c, ".gitattributes"), "* text\n"),
      /gitattributes/,
    ],
  ])("rechaza %s sin tocar el catálogo", (_, alterar, mensaje) => {
    const carpeta = datos();
    alterar(carpeta);
    const destino = catalogo("destino", { "casas-rurales": 2 });
    const antes = readFileSync(join(destino, "index.json"), "utf8");
    expect(() => aplicar({ datos: carpeta, catalogo: destino })).toThrow(mensaje);
    expect(readFileSync(join(destino, "index.json"), "utf8")).toBe(antes);
    expect(readdirSync(join(destino, "openrta", "openrta-cordoba"))).toEqual([
      "casas-rurales.geojson",
    ]);
  });

  it("rechaza un enlace simbólico", () => {
    const carpeta = datos();
    rmSync(join(carpeta, "recursos"), { recursive: true });
    // Una unión de directorios no necesita permisos especiales en Windows.
    symlinkSync(join(raiz, "datos-origen"), join(carpeta, "recursos"), "junction");
    expect(() => verificar(carpeta)).toThrow(/Enlace simbólico/);
  });

  it("admite una categoría retirada de la lista curada solo al actualizar", () => {
    const carpeta = datos();
    const reducida = {
      ...config,
      categorias: config.categorias.filter(
        (c: { id: string }) => c.id !== "campamentos-turismo",
      ),
    };
    expect(() => verificar(carpeta, { config: reducida })).toThrow(/categoría/);
    expect(() =>
      verificar(carpeta, { config: reducida, tolerarRetiradas: true }),
    ).not.toThrow();
  });
});

// Cada prueba lanza muchos procesos de Git, lentos con la máquina cargada.
describe("la rama de datos en un remoto local", { timeout: 60_000 }, () => {
  const git = (cwd: string, ...args: string[]) =>
    execFileSync("git", args, {
      cwd,
      env: entornoGit(),
      stdio: ["ignore", "pipe", "pipe"],
    })
      .toString()
      .trim();

  let remoto: string;
  let repo: string;
  let n = 0;
  beforeEach(() => {
    remoto = join(raiz, "remoto.git");
    repo = join(raiz, "repo");
    git(raiz, "init", "--quiet", "--bare", remoto);
    git(raiz, "init", "--quiet", repo);
    git(repo, "remote", "add", "origin", remoto);
  });

  const punta = () => git(remoto, "rev-parse", REF);
  const commits = () => git(remoto, "rev-list", "--count", REF);
  const ejecutar = (forzar = false, raizCodigo?: string) =>
    preparar({
      repo,
      trabajo: join(raiz, `trabajo-${(n += 1)}`),
      catalogo: catalogo(`public-${n}`, { "casas-rurales": 2 }, "2029-01-01"),
      forzar,
      ...(raizCodigo ? { raiz: raizCodigo } : {}),
    });

  it("no toca el repositorio que fija un hook de Git en el entorno", () => {
    const ajeno = join(raiz, "ajeno");
    git(raiz, "init", "--quiet", ajeno);
    const config = readFileSync(join(ajeno, ".git", "config"), "utf8");
    vi.stubEnv("GIT_DIR", join(ajeno, ".git"));
    vi.stubEnv("GIT_INDEX_FILE", join(ajeno, ".git", "index"));
    try {
      const { commit } = guardar({ datos: datos("hook"), repo, esperado: "" });
      expect(punta()).toBe(commit);
    } finally {
      vi.unstubAllEnvs();
    }
    expect(readFileSync(join(ajeno, ".git", "config"), "utf8")).toBe(config);
    expect(git(ajeno, "count-objects")).toMatch(/^0 objects/);
  });

  it("se crea, se sustituye por un único commit y rechaza un lease obsoleto", () => {
    // Primera ejecución: no hay rama y la referencia es el catálogo de `master`.
    expect(ejecutar()).toEqual({ sha: "", conocida: "" });
    const uno = datos("uno");
    const primero = guardar({ datos: uno, repo, esperado: "" }).commit;
    expect(punta()).toBe(primero);
    expect(commits()).toBe("1");

    // Lo guardado vuelve byte a byte.
    const copia = join(raiz, "copia");
    expect(obtener({ repo, destino: copia }).sha).toBe(primero);
    expect(shas(join(copia, "recursos"))).toEqual(shas(join(uno, "recursos")));
    for (const nombre of ["dataset.json", "estado.json", ".gitattributes"]) {
      expect(readFileSync(join(copia, nombre))).toEqual(
        readFileSync(join(uno, nombre)),
      );
    }

    // Sin cambios: ya se sabe qué fecha no hay que descargar.
    const sinCambios = ejecutar();
    expect(sinCambios).toEqual({
      sha: primero,
      conocida: "2030-01-02T23:30:00.000Z",
    });
    expect(leer(join(raiz, `public-${n}`, "index.json")).datasets[1].actualizado).toBe(
      "2030-01-02",
    );
    expect(ejecutar(true).conocida).toBe("");
    expect(punta()).toBe(primero);

    // Actualización.
    const dos = datos("dos", { "viviendas-uso-turistico": 2 });
    const segundo = guardar({ datos: dos, repo, esperado: primero }).commit;
    expect(punta()).toBe(segundo);
    expect(commits()).toBe("1");

    // Lease obsoleto y expectativa de inexistencia: no cambian la rama.
    for (const esperado of [primero, ""]) {
      expect(() => guardar({ datos: uno, repo, esperado })).toThrow(
        /No se ha podido sustituir/,
      );
    }
    expect(punta()).toBe(segundo);
    expect(git(remoto, "for-each-ref", "--format=%(refname)")).toBe(REF);
  });

  it("regenera si cambia el código o la lista curada", () => {
    guardar({ datos: datos(), repo, esperado: "" });
    const codigo = join(raiz, "codigo");
    for (const ruta of [
      "data-pipeline/sources/openrta/catalogo.json",
      "data-pipeline/src/qurtuba_geohub_data/territorial/openrta.py",
    ]) {
      cpSync(ruta, join(codigo, ruta));
    }
    expect(ejecutar(false, codigo).conocida).not.toBe("");
    writeFileSync(
      join(codigo, "data-pipeline/src/qurtuba_geohub_data/territorial/openrta.py"),
      "# cambio\n",
    );
    expect(ejecutar(false, codigo).conocida).toBe("");
  });

  it("no confunde un remoto inaccesible con una rama inexistente", () => {
    git(repo, "remote", "set-url", "origin", join(raiz, "no-existe"));
    expect(() => obtener({ repo, destino: join(raiz, "x") })).toThrow(
      /No se puede consultar/,
    );
  });

  it("rechaza un enlace simbólico guardado en la rama", () => {
    guardar({ datos: datos(), repo, esperado: "" });
    const blob = execFileSync("git", ["hash-object", "-w", "--stdin"], {
      env: entornoGit(),
      cwd: repo,
      input: "/etc/passwd",
    })
      .toString()
      .trim();
    const arbol = execFileSync("git", ["mktree"], {
      env: entornoGit(),
      cwd: repo,
      input: `120000 blob ${blob}\tdataset.json\n`,
    })
      .toString()
      .trim();
    const commit = execFileSync("git", ["commit-tree", arbol, "-m", "x"], {
      cwd: repo,
      env: {
        ...entornoGit(),
        GIT_AUTHOR_NAME: "t",
        GIT_AUTHOR_EMAIL: "t@example.org",
        GIT_COMMITTER_NAME: "t",
        GIT_COMMITTER_EMAIL: "t@example.org",
      },
    })
      .toString()
      .trim();
    git(repo, "push", "--quiet", "--force", "origin", `${commit}:${REF}`);
    const destino = join(raiz, "copia");
    expect(() => obtener({ repo, destino })).toThrow(/no permitida/);
    expect(existsSync(join(destino, "dataset.json"))).toBe(false);
  });
});
