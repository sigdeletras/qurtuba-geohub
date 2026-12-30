# Feature Implementation Spec: Capturas de las aplicaciones en la portada

## Source Feature

- `id`: portada-capturas-aplicaciones
- `area`: publicacion
- `depends_on`: ninguna. La simplificación de la portada que el Issue recomendaba integrar antes ya está en `master` (PR #257)
- `status`: not_started (al redactar la especificación, 2026-12-30)
- `source`: `feature_list.json`, Issue #254 (`status: approved-for-implementation`)
- Nivel: L1. Sin ADR, dependencias ni cambios en CI.

## Enmienda del mantenedor (2026-12-30)

Las tarjetas **no llevan pie de foto**: se eliminan el `figcaption`, los campos `fecha` y `fuentes` de `CAPTURAS` y su estilo, y el escenario 7 (pie con fecha y fuentes) queda sustituido por un test de que no hay `figcaption`. Las capturas se mantienen y el mantenedor las actualiza a mano. Las referencias al pie, a la atribución en el pie y a la fecha visible de esta especificación quedan sin efecto. La atribución de las fuentes cartográficas deja de figurar junto a la imagen: la valora el mantenedor (PA-6 y PA-8 quedan abiertos en lo que se refiere a licencias).

## Goal

Cada tarjeta de «Cada aplicación, para una tarea» (capítulo 04) muestra una captura real de su aplicación, con texto alternativo, fuentes visibles, espacio reservado y carga diferida.

## Non-Goals

Exclusiones del Issue:

- Galerías, carruseles, vídeo e imágenes decorativas o de stock.
- Cambios en las aplicaciones. Incluye `src/viewer-apps.ts`, que solo se lee.
- Dependencias de optimización de imágenes en tiempo de ejecución.
- Capturas de datos que no puedan publicarse por licencia.

Tampoco entran: ampliar la imagen al pulsarla, capturas en el hero, en las fichas o en otros capítulos, metadatos para redes sociales, ni regenerar capturas en CI, en el build o en `init.sh`.

## Job Story

Cuando llego a la portada sin conocer el proyecto, quiero ver el aspecto de cada aplicación, para saber cuál abrir sin tener que deducirlo del texto.

## Users And Permissions

- Visitante anónimo: lee y navega. Sin cuentas ni almacenamiento.
- Mantenedor o agente: regenera las capturas en su equipo.

## Contrato de las capturas

### Obtención

Capturas versionadas en `public/media/aplicaciones/`, generadas por `scripts/capturas-portada.mjs`. El script controla el Chrome o Edge ya instalado mediante DevTools Protocol (CDP), con el `WebSocket` nativo de Node. No añade paquetes a `package.json`.

Se prefiere a las capturas manuales porque fija encuadre, tamaño y calidad, y permite repetirlas sin recordar pasos. Si el script no puede usarse, el procedimiento documenta la alternativa manual con los mismos parámetros.

El script:

1. Recibe la dirección de la aplicación servida en local (`--base`, por defecto `http://localhost:4173`, la de `npm run preview`). No arranca servidores.
2. Busca el navegador en `BROWSER_BIN` y, si no está definido, en las rutas habituales de Chrome y Edge. Si no lo encuentra, termina con un mensaje claro.
3. Lee rutas, anchos, calidad y límites de `src/app-capturas.ts`, como `cuaderno.mjs` lee `site-chrome.ts`.
4. Abre cada ruta a 1280 × 800 px, escala 1, y espera a que la red quede en reposo: sin peticiones pendientes durante 6 s, 12 s como mínimo y 90 s como máximo. Ignora las URL `blob:`, porque el worker de MapLibre nunca figura como terminado.
5. Despliega el control de atribución del mapa, que las aplicaciones muestran plegado.
6. Toma la captura en PNG, la reduce en un canvas del propio navegador y la codifica en WebP.
7. Escribe los seis ficheros y muestra sus pesos.

Termina con error, sin sobrescribir ningún fichero, si falla una petición, se agota la espera, aparece `#viewer-service-error` o una imagen supera su límite.

### Formato, tamaños y peso

| Fichero | Tamaño | Límite por imagen |
|---|---|---|
| `<id>-960.webp` | 960 × 600 px | 150.000 bytes |
| `<id>-480.webp` | 480 × 300 px | 45.000 bytes |

WebP con calidad 0,70. Pesos medidos con un prototipo, sobre las vistas propuestas:

| Aplicación | 960 px | 480 px |
|---|---|---|
| Explorador | 100.824 | 31.436 |
| Gemelo urbano | 93.758 | 28.644 |
| Vista aérea 3D | 138.254 | 33.204 |
| **Total** | **332.836** | **93.284** |

El navegador descarga un solo tamaño por tarjeta. Los pesos finales pueden variar: la PR declara los reales.

### Vista de cada aplicación

| Aplicación | Ruta | Qué se ve |
|---|---|---|
| Explorador | `visor.html?cam=-4.7794,37.8845,14.2,0,0&catalogo=patrimonio-cultura/casas-y-palacios` | Centro de Córdoba en 2D sobre ortofoto PNOA, con una capa del catálogo |
| Gemelo urbano | `gemelo.html` | Vista de apertura: edificios LOD1 del Noroeste por uso, con su leyenda |
| Vista aérea 3D | `vista-aerea-3d.html` | Vista de apertura: malla PNOA |

Las dos últimas son las que encuentra el visitante al entrar. El Explorador se abre sin capas; por eso su ruta carga una, y el texto alternativo lo dice.

La malla y la ortofoto son servicios externos del IGN. Solo hacen falta para generar las capturas: la portada sirve ficheros propios y no los consulta.

### Fuente única: `src/app-capturas.ts`

```ts
import type { AplicacionId } from "./viewer-apps";

export type Captura = { ruta: string; alt: string; fecha: string; fuentes: string };
export const CAPTURAS: Partial<Record<AplicacionId, Captura>> = { … };
export function renderCaptura(id: AplicacionId): string { … }
```

- También exporta anchos, calidad y límites, que usan el script y los tests.
- Solo admite `import type`: Node carga el módulo directamente y fallaría con los imports sin extensión de `viewer-apps.ts`.
- `renderCaptura` devuelve una cadena vacía si la aplicación no tiene captura. La tarjeta sigue completa, y el test del escenario 1 obliga a que toda aplicación disponible la tenga.

| Aplicación | `alt` | `fuentes` |
|---|---|---|
| Explorador | `Mapa 2D del centro de Córdoba sobre ortofotografía aérea, con puntos que señalan las casas y palacios del catálogo y la barra de herramientas encima.` | `PNOA · IGN · CC BY 4.0 SCNE. Casas y palacios: Información obtenida del Portal del Ayuntamiento de Córdoba (CC-BY-3.0).` |
| Gemelo urbano | `Vista 3D del distrito Noroeste con los edificios como volúmenes coloreados según su uso y un panel con la leyenda.` | `PNOA · IGN · CC BY 4.0 SCNE. LOD1: Obra derivada de MDT02-cob2 2015-2021 CC-BY 4.0 scne.es · datos INSPIRE de la Dirección General del Catastro, transformados.` |
| Vista aérea 3D | `Modelo fotográfico 3D de Córdoba visto desde el aire, con la trama de calles y tejados del casco urbano.` | `Teselas 3D PNOA · IDEE · CC BY 4.0 scne.es.` |

Si la captura final no coincide con su `alt`, se corrige el `alt`.

## Contrato de marcado

`renderCapacidadesVisor()` inserta la figura entre el `h4` y el párrafo:

```html
<figure class="app-card__shot">
  <img src="./media/aplicaciones/explorador-960.webp"
    srcset="./media/aplicaciones/explorador-480.webp 480w, ./media/aplicaciones/explorador-960.webp 960w"
    sizes="(max-width: 700px) calc(100vw - 5rem), (max-width: 1200px) 33vw, 25rem"
    width="960" height="600" loading="lazy" decoding="async" alt="…" />
  <figcaption>Captura: diciembre de 2026. PNOA · IGN · CC BY 4.0 SCNE. …</figcaption>
</figure>
```

La imagen no es un enlace: «Abrir …» ya cumple esa función, y no se añaden paradas de tabulador.

### Atribución

La cumple el `figcaption`, en texto real y junto a la imagen. La licencia del IGN pide una mención visible, legible y a pie de imagen. El control de atribución también queda dentro de la captura, por si el fichero circula solo, pero reducido a unos 400 px **no es legible** y no basta.

No se usa OpenStreetMap, así que no hay atribución ODbL. Si se cambia el mapa base, el pie debe incluir `© OpenStreetMap contributors · ODbL 1.0`.

## Contrato visual

```css
.app-card {
  grid-template-areas: "shot meta" "shot title" "shot copy" "shot actions";
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  grid-template-rows: auto auto auto 1fr;
}
.app-card__shot { grid-area: shot; margin: 0; }
.app-card__shot img {
  display: block; width: 100%; height: auto; aspect-ratio: 16 / 10;
  border: 1px solid var(--green-200); border-radius: var(--radius-control);
  background: var(--map-bg); color: var(--color-muted); font-size: 0.85rem;
}
.app-card__shot figcaption {
  margin-top: 0.5rem; color: var(--color-muted); font-size: 0.78rem; line-height: 1.5;
}
.app-card-actions { align-self: start; }
/* En el bloque @media (max-width: 700px) existente */
.app-card {
  grid-template-areas: "meta" "title" "shot" "copy" "actions";
  grid-template-columns: 1fr; grid-template-rows: none;
}
```

- Desde 701 px, imagen a la izquierda y texto con enlaces a la derecha. Hasta 700 px, una columna.
- Los enlaces pasan de la derecha a debajo del texto (PA-7).
- Contraste calculado de `--color-muted`: 5,8:1 sobre `--green-50` (pie) y 5,6:1 sobre `--map-bg` (texto alternativo si falla la imagen). Mínimo AA: 4,5:1.
- Sin colores ni tipografías nuevas.

## Acceptance Scenarios

Los números 1 a 6 son los de las condiciones del Issue. Los tests van en `src/app.test.ts`, salvo los indicados.

### 1. Una imagen por aplicación disponible (Vitest)

- Given la portada, when se buscan `img` en `<main>`, then hay tantas como `getAplicacionesDisponibles()`, una por `.app-card`, y cada `src` contiene el `id` de su aplicación.
- Given `CAPTURAS`, when se recorre, then cada `ruta` empieza por la `entrada` de su aplicación.
- Given una aplicación simulada en `en-preparacion` (`vi.mock` de `./viewer-apps`, en `src/app-capturas.test.ts`), when se renderiza la portada, then no aparecen ni su tarjeta ni su captura.

### 2. Atributos (Vitest)

- Given cada `img`, when se leen sus atributos, then tiene `width="960"`, `height="600"`, `loading="lazy"`, `decoding="async"`, `sizes` y un `srcset` con 480w y 960w.
- Given cada `alt`, when se lee, then coincide con `CAPTURAS`, supera 40 caracteres, es distinto de los demás y no empieza por «Imagen» ni «Captura».

### 3. Peso (Vitest y PR)

- Given los ficheros citados en `src` y `srcset`, when se leen de `public/`, then existen, son WebP, miden 960 × 600 o 480 × 300 px y no superan su límite (`src/app-capturas.test.ts`).
- Given la PR, when se revisa, then declara el peso de cada fichero y el total por tamaño.

### 4. Maquetación y tarjeta sin imagen (medida en navegador)

- Given 320, 768 y 1280 px, when se mide la portada, then `scrollWidth` no supera `clientWidth`.
- Given esos anchos, when se cargan las imágenes al desplazarse, then el CLS atribuible a ellas es 0.
- Given las imágenes bloqueadas, when se mira la tarjeta, then conserva su altura, muestra el `alt` y mantiene nombre, estado, descripción y enlaces operativos.

### 5. Procedimiento (revisión)

- Given `docs/development/capturas-portada.md`, when lo sigue alguien sin contexto, then puede regenerar las capturas y sabe cuándo hacerlo.

### 6. Gates

- Given la rama terminada, when se ejecutan `npm run check`, `npm run build` y `./init.sh`, then acaban en verde.

### 7. Atribución y fecha (Vitest)

- Given cada tarjeta, when se lee el `figcaption`, then empieza por «Captura: », y contiene la fecha y las `fuentes` de su aplicación.
- Given Explorador y Gemelo urbano, when se compara su pie, then contiene la atribución de `getBasemap("pnoa")` sin etiquetas HTML.

## Repository Research

### Files Inspected

- `src/app.ts`, `src/app.test.ts`, `src/viewer-apps.ts`, `src/viewer-basemaps.ts`, `DESIGN.md`, ADR 0012, `docs/development/autonomous-mode.md`.
- Parciales: `src/style.css`, `src/viewer.ts`, `src/viewer-share.ts`, `src/viewer-chrome.ts`, `scripts/cuaderno.mjs`, `package.json`, `init.sh`, `.github/workflows/`, `.pre-commit-config.yaml`.

### Tests actuales que se rompen

| Test | Motivo | Adaptación |
|---|---|---|
| «presents the territorial purpose and the main access to the viewer» | Exige cero `img` en toda la portada | Limitar la aserción a `.hero` |

El test que prohíbe imágenes en el capítulo 06 no cambia.

### Comprobado con un prototipo fuera del repositorio

- Chrome y Edge 159 están instalados. La captura por CDP sin paquetes funciona con Chrome headless, incluidas las dos vistas 3D con WebGL por software.
- El WebP del canvas lleva cabecera `VP8X`: ancho y alto menos uno, en 24 bits, desde los bytes 24 y 27.
- En una de las pasadas con espera fija, la ortofoto del Gemelo salió con huecos blancos. Con la espera de red no se repitió, pero la revisión visual sigue siendo necesaria.
- A 960 px de ventana, la barra del Gemelo tapa parte de la atribución. Por eso se captura a 1280 px.
- El marcado y el CSS del contrato, inyectados en la portada con Edge, no desbordan a 320, 700, 701, 768 ni 1280 px, con CLS 0. Con la imagen rota, la tarjeta mide lo mismo (probado a 320 y 1280 px).

Esto no sustituye la comprobación sobre la implementación. No hay comando E2E.

## Expected File Changes

- `src/app-capturas.ts`, `src/app-capturas.test.ts` — crear.
- `scripts/capturas-portada.mjs` — crear.
- `public/media/aplicaciones/*.webp` — crear; seis ficheros.
- `docs/development/capturas-portada.md` — crear.
- `src/app.ts`, `src/style.css`, `src/app.test.ts`, `DESIGN.md` — modificar.
- `feature_list.json`, `PROGRESS.md` — modificar al cerrar, según el procedimiento.

## Durable Documentation Impact

- `docs/development/capturas-portada.md`: requisitos, comandos, revisión visual, actualización de `fecha`, `alt` y `fuentes`, alternativa manual y cuándo regenerar. Se regenera cuando una PR cambia de forma visible la vista capturada, cuando se publica una aplicación o cuando cambia la edición de la malla.
- `DESIGN.md`, «Portada editorial»: el punto 7 describe las capturas y enlaza el procedimiento.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`, `CONTEXT.md`, ADR: no necesarios; no cambian límites, reglas ni vocabulario.

## Implementation Tasks

- [ ] Ejecutar `./init.sh` para confirmar la base.
- [ ] Crear `src/app-capturas.ts` y los tests, adaptar el de la tabla y comprobar que fallan.
- [ ] Escribir el script. Con `npm run build` y `npm run preview` en marcha, generar las capturas y detener el servidor.
- [ ] Revisar las seis imágenes: sin huecos, avisos ni paneles inesperados, y coherentes con su `alt`.
- [ ] Insertar la figura en `src/app.ts` y cambiar el CSS.
- [ ] Escribir el procedimiento y actualizar `DESIGN.md`.
- [ ] Ejecutar los gates, medir en navegador y registrar la evidencia.
- [ ] Copiar en la PR los pesos, la comprobación manual y los puntos abiertos.

## Verification Plan

- `npm run check`, `npm run build` y `./init.sh`.
- `git diff --stat origin/master -- package.json package-lock.json .github src/viewer-apps.ts`: vacío.

### Comprobación manual (mantenedor, se describe en la PR)

1. Ejecutar `npm run build` y `npm run preview`, y abrir la portada en «Capacidades».
2. A 320, 768 y 1280 px, comprobar que `document.documentElement.scrollWidth <= document.documentElement.clientWidth` devuelve `true` y que nada salta al desplazarse.
3. Abrir cada aplicación y confirmar que la captura la representa.
4. Bloquear `*.webp` en las herramientas de desarrollo y recargar: la tarjeta sigue siendo usable.
5. Con lector de pantalla, comprobar que se anuncian el texto alternativo y el pie.
6. Confirmar la licencia de la malla (PA-6).

## Riesgos

- **Capturas desactualizadas.** Ningún test detecta que la interfaz ha cambiado. Lo mitigan la fecha visible y el procedimiento.
- **Servicios externos.** Si el IGN no responde, no se pueden regenerar; las publicadas siguen funcionando.
- **Script sin cobertura en CI.** Lint y tests no lo ejecutan. Se comprueba su resultado, no su código.

## Preguntas abiertas

Todas tienen un valor propuesto, ya incorporado al contrato.

- **PA-1. Obtención.** Propuesta: script local por CDP, sin dependencias. Alternativa: capturas manuales con el mismo procedimiento.
- **PA-2. Formato y peso.** Propuesta: WebP a 0,70, con 150.000 y 45.000 bytes de límite. Alternativa: AVIF, que no se ha probado.
- **PA-3. Tamaños.** Propuesta: 480 y 960 px. Alternativa: añadir 640 px, con tres ficheros más.
- **PA-4. Vistas.** Propuesta: las de la tabla. Alternativa para el Explorador: OpenStreetMap como base, que se distingue mejor de las otras dos y exige atribución ODbL.
- **PA-5. Actualización.** Propuesta: manual, con fecha visible en el pie. Alternativa: fecha solo en el código, con un pie más corto.
- **PA-6. Licencia de la malla PNOA.** El servicio no declara licencia propia, y la aplicación la atribuye sin citarla. Propuesta: `CC BY 4.0 scne.es`, según la [licencia general del IGN](https://www.ign.es/resources/licencia/Condiciones_licenciaUso_IGN.pdf) para sus productos y servicios. Es una deducción que debe confirmar el mantenedor antes del merge.
- **PA-7. Posición de los enlaces.** Propuesta: debajo del texto, para dejar sitio a la imagen. Alternativa: mantenerlos a la derecha, con una imagen más pequeña.
- **PA-8. Contenido del pie.** Propuesta: texto sin enlaces y solo con las fuentes de lo que se ve; la ficha contigua da el detalle. El Gemelo cita además CDAU e IECA en su control de atribución, por datos que esta vista no muestra. Alternativa: copiar la atribución completa con enlaces.

## Paradas

Ninguna impide empezar: no hacen falta dependencias, ADR ni cambios en CI. Hay que parar si:

- El mantenedor no confirma la licencia de la malla (PA-6). Sin esa captura no se cumple la condición 1, porque la Vista aérea 3D está disponible.
- El script necesita un paquete nuevo y tampoco sirven las capturas manuales.
- Una captura correcta no cabe en su límite de peso. El límite no se sube sin aprobación.
- Hay que modificar una aplicación para poder capturarla.

## Evidence To Capture

- Resultado de los gates, con el número de tests.
- Peso de los seis ficheros y total por tamaño.
- `scrollWidth`, `clientWidth` y CLS a 320, 768 y 1280 px, y estado con la imagen bloqueada.
- Fecha, navegador y versión con que se generaron las capturas.

## Validator Checklist

- [ ] Las seis condiciones del Issue tienen evidencia o una comprobación manual descrita en la PR.
- [ ] Cada captura es real, sin retoques, y coincide con su `alt`, su fecha y sus fuentes.
- [ ] Solo se muestran aplicaciones con estado `disponible`.
- [ ] La atribución se lee en el pie, no solo dentro de la imagen.
- [ ] `package.json`, workflows y `src/viewer-apps.ts` no cambian.
- [ ] Solo se ha adaptado el test de la tabla.
- [ ] PA-1 a PA-8 declaradas en la PR, con PA-6 destacada.
