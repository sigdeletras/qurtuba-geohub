// Genera las capturas de las aplicaciones que ilustran la portada.
// Procedimiento: docs/development/capturas-portada.md
// Uso: node scripts/capturas-portada.mjs [--base http://localhost:4173]
//
// Controla el Chrome o Edge instalado con DevTools Protocol, sin paquetes.
// No arranca servidores: hay que servir antes la compilación (`npm run preview`).
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CAPTURAS,
  CAPTURA_ALTO_MAXIMO,
  CAPTURA_ANCHOS,
  CAPTURA_ANCHO_MAXIMO,
  CAPTURA_CALIDAD,
  CAPTURA_LIMITES,
  CAPTURA_VENTANA,
  rutaImagenCaptura,
} from "../src/app-capturas.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const REPOSO_MS = 6000;
const MINIMO_MS = 12000;
const MAXIMO_MS = 90000;

const NAVEGADORES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/microsoft-edge",
];

function argumento(nombre, porDefecto) {
  const i = process.argv.indexOf(nombre);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : porDefecto;
}

function buscarNavegador() {
  const indicado = process.env.BROWSER_BIN;
  if (indicado && !existsSync(indicado)) {
    throw new Error(`BROWSER_BIN apunta a una ruta inexistente: ${indicado}`);
  }
  const candidatos = [indicado, ...NAVEGADORES].filter(Boolean);
  const ruta = candidatos.find((c) => existsSync(c));
  if (!ruta) {
    throw new Error(
      "No se encuentra Chrome ni Edge. Instálalo o indica su ruta en BROWSER_BIN.",
    );
  }
  return ruta;
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function esperarPuerto(carpeta) {
  const fichero = path.join(carpeta, "DevToolsActivePort");
  for (let i = 0; i < 100; i += 1) {
    if (existsSync(fichero)) {
      const [puerto] = (await readFile(fichero, "utf8")).split(/\r?\n/);
      if (puerto) return Number(puerto);
    }
    await espera(200);
  }
  throw new Error("El navegador no abrió el puerto de depuración.");
}

class Cdp {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pendientes = new Map();
    this.oyentes = [];
    this.abierto = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve);
      this.ws.addEventListener("error", () => reject(new Error("Fallo del WebSocket CDP.")));
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pendientes.has(msg.id)) {
        const { resolve, reject } = this.pendientes.get(msg.id);
        this.pendientes.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message}`));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const oyente of this.oyentes) oyente(msg.method, msg.params);
      }
    });
  }

  enviar(method, params = {}) {
    const id = (this.id += 1);
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pendientes.set(id, { resolve, reject }));
  }

  evaluar(expression) {
    return this.enviar("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    }).then((r) => {
      if (r.exceptionDetails) {
        throw new Error(r.exceptionDetails.exception?.description ?? "Error al evaluar.");
      }
      return r.result.value;
    });
  }

  cerrar() {
    this.ws.close();
  }
}

// Control de atribución de MapLibre: las aplicaciones lo muestran plegado.
const DESPLEGAR_ATRIBUCION = `(() => {
  for (const ctrl of document.querySelectorAll(".maplibregl-ctrl-attrib")) {
    ctrl.classList.remove("maplibregl-compact");
    ctrl.classList.add("maplibregl-compact-show");
    ctrl.setAttribute("open", "");
  }
  return document.querySelectorAll(".maplibregl-ctrl-attrib").length;
})()`;

// Reduce la captura en el propio navegador y la codifica en WebP.
const REDUCIR = (pngBase64, anchos, ancho0, alto0, calidad) => `(async () => {
  const img = new Image();
  img.src = "data:image/png;base64,${pngBase64}";
  await img.decode();
  const salida = {};
  for (const ancho of ${JSON.stringify(anchos)}) {
    const alto = Math.round(ancho * ${alto0} / ${ancho0});
    const canvas = document.createElement("canvas");
    canvas.width = ancho; canvas.height = alto;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, ancho, alto);
    salida[ancho] = canvas.toDataURL("image/webp", ${calidad}).split(",")[1];
  }
  return salida;
})()`;

async function capturar(puerto, base, id, captura) {
  const respuesta = await fetch(`http://127.0.0.1:${puerto}/json/new?about:blank`, { method: "PUT" });
  const objetivo = await respuesta.json();
  const cdp = new Cdp(objetivo.webSocketDebuggerUrl);
  await cdp.abierto;
  const pendientes = new Set();
  const nombres = new Map();
  const problemas = [];
  let ultimaActividad = Date.now();
  cdp.oyentes.push((method, params) => {
    if (method === "Network.requestWillBeSent") {
      if (params.request.url.startsWith("blob:") || params.request.url.startsWith("data:")) return;
      pendientes.add(params.requestId);
      nombres.set(params.requestId, params.request.url);
      ultimaActividad = Date.now();
    } else if (method === "Network.loadingFinished") {
      pendientes.delete(params.requestId);
      ultimaActividad = Date.now();
    } else if (method === "Network.loadingFailed") {
      pendientes.delete(params.requestId);
      ultimaActividad = Date.now();
      if (!params.canceled) {
        problemas.push(`${nombres.get(params.requestId)}: ${params.errorText}`);
      }
    } else if (method === "Network.responseReceived") {
      const { status, url } = params.response;
      if (status >= 400 && !url.startsWith("blob:")) problemas.push(`${url}: HTTP ${status}`);
    }
  });
  await cdp.enviar("Network.enable");
  await cdp.enviar("Page.enable");
  await cdp.enviar("Emulation.setDeviceMetricsOverride", {
    width: CAPTURA_VENTANA.ancho,
    height: CAPTURA_VENTANA.alto,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const url = new URL(captura.ruta, base.endsWith("/") ? base : `${base}/`).href;
  console.log(`${id}: abriendo ${url}`);
  await cdp.enviar("Page.navigate", { url });
  const inicio = Date.now();
  ultimaActividad = inicio;
  for (;;) {
    await espera(500);
    const ahora = Date.now();
    if (ahora - inicio > MAXIMO_MS) throw new Error(`${id}: la red no quedó en reposo en ${MAXIMO_MS / 1000} s.`);
    if (ahora - inicio >= MINIMO_MS && pendientes.size === 0 && ahora - ultimaActividad >= REPOSO_MS) break;
  }
  if (problemas.length) throw new Error(`${id}: peticiones fallidas:\n  ${problemas.join("\n  ")}`);
  const aviso = await cdp.evaluar(
    `(() => { const e = document.querySelector("#viewer-service-error"); return e && !e.hidden ? e.textContent.trim() : ""; })()`,
  );
  if (aviso) throw new Error(`${id}: la aplicación muestra #viewer-service-error: ${aviso}`);
  await cdp.evaluar(DESPLEGAR_ATRIBUCION);
  await espera(1000);
  const { data } = await cdp.enviar("Page.captureScreenshot", { format: "png" });
  const reducidas = await cdp.evaluar(
    REDUCIR(data, CAPTURA_ANCHOS, CAPTURA_VENTANA.ancho, CAPTURA_VENTANA.alto, CAPTURA_CALIDAD),
  );
  cdp.cerrar();
  await fetch(`http://127.0.0.1:${puerto}/json/close/${objetivo.id}`).catch(() => {});
  return reducidas;
}

async function principal() {
  if (CAPTURA_ANCHO_MAXIMO / CAPTURA_ALTO_MAXIMO !== CAPTURA_VENTANA.ancho / CAPTURA_VENTANA.alto) {
    throw new Error("La proporción de la ventana no coincide con la de las imágenes.");
  }
  const base = argumento("--base", "http://localhost:4173");
  const navegador = buscarNavegador();
  const perfil = await mkdtemp(path.join(os.tmpdir(), "capturas-portada-"));
  const proceso = spawn(
    navegador,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${perfil}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--hide-scrollbars",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  const resultados = {};
  try {
    const puerto = await esperarPuerto(perfil);
    const version = await (await fetch(`http://127.0.0.1:${puerto}/json/version`)).json();
    console.log(`Navegador: ${version.Browser}`);
    for (const [id, captura] of Object.entries(CAPTURAS)) {
      resultados[id] = await capturar(puerto, base, id, captura);
    }
  } finally {
    proceso.kill();
    await espera(1000);
    await rm(perfil, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
  }

  const ficheros = [];
  let fallo = false;
  const totales = {};
  for (const [id, anchos] of Object.entries(resultados)) {
    for (const ancho of CAPTURA_ANCHOS) {
      const bytes = Buffer.from(anchos[ancho], "base64");
      const limite = CAPTURA_LIMITES[ancho];
      const excede = bytes.length > limite;
      console.log(`${id}-${ancho}.webp: ${bytes.length} bytes (límite ${limite})${excede ? " EXCEDE" : ""}`);
      if (excede) fallo = true;
      totales[ancho] = (totales[ancho] ?? 0) + bytes.length;
      ficheros.push([path.join(PUBLIC_DIR, rutaImagenCaptura(id, ancho)), bytes]);
    }
  }
  console.log(`Total: ${Object.entries(totales).map(([a, t]) => `${a} px ${t} bytes`).join(" · ")}`);
  if (fallo) throw new Error("Una imagen supera su límite de peso: no se escribe ningún fichero.");
  await mkdir(path.join(PUBLIC_DIR, "media", "aplicaciones"), { recursive: true });
  for (const [ruta, bytes] of ficheros) await writeFile(ruta, bytes);
  console.log(`Escritos ${ficheros.length} ficheros en public/media/aplicaciones/.`);
}

principal().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
