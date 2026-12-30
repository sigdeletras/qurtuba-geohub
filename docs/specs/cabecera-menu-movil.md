# Feature Implementation Spec: Menú móvil más corto con las aplicaciones agrupadas

## Source Feature

- `id`: cabecera-menu-movil
- `area`: publicacion
- `depends_on`: ninguna
- `status`: in_progress (al redactar la especificación, 2026-12-30)
- `source`: `feature_list.json`, Issue #244 (`status: approved-for-implementation`)
- Nivel: L1, en modo autónomo. Sin ADR ni dependencias.

## Goal

En móvil, la cabecera compartida ocupa una fila de 61 px: marca y botón «Menú». El botón despliega la navegación completa, con las tres aplicaciones agrupadas bajo «Aplicaciones». Por encima de 700 px la cabecera no cambia.

## Non-Goals

Exclusiones del Issue:

- Cambios en el contenido de las páginas, el hero o las aplicaciones.
- Librerías de menús o dependencias nuevas.
- Cambios en el Cuaderno más allá de la cabecera.

Tampoco entran la cabecera propia de `ficha.html`, el pie, una cabecera fija ni un estilo visual nuevo para la sección actual.

## Job Story

Cuando abro el sitio en el móvil, quiero que la cabecera ocupe poco y me lleve a cualquier sección en dos toques, para dedicar la pantalla al contenido.

## Users And Permissions

- Visitante anónimo. Sin cuentas ni almacenamiento.

## Por qué un solo botón

Anchos medidos con las fuentes del proyecto en Chrome:

| Elemento | Ancho |
|---|---|
| Marca | 155 px |
| Catálogo + Cuaderno + Origen | 63 + 69 + 47 = 179 px |
| Botón «Menú» | 84 px |

A 320 px hay 288 px útiles. La marca y esos tres enlaces ya suman 334 px, sin separaciones ni «Aplicaciones». Con «Menú» son 239 px y sobran 49.

Por eso se usa la opción que admite el Issue: una fila más el desplegable cerrado. Al abrirlo hay cinco entradas de primer nivel: Proyecto, Aplicaciones, Catálogo, Cuaderno y Origen.

## Comportamiento por ancho

| Ancho | Cabecera |
|---|---|
| Hasta 700 px | Marca y botón «Menú». La navegación aparece debajo al abrirlo |
| De 701 a 1100 px | Como hoy: marca y estado en una fila, los siete enlaces debajo (96 px; 146 px cerca de 701 px, donde los enlaces ocupan dos filas) |
| Desde 1101 px | Como hoy: todo en una fila (82 px) |

## Contrato de marcado

`renderSiteHeader` conserva su firma, los siete enlaces, su orden y `aria-current`:

```html
<header class="site-header">
  <a class="wordmark" href="…">Qurtuba GeoHub</a>
  <button type="button" class="site-menu-toggle" aria-expanded="false" aria-controls="site-nav">Menú</button>
  <nav class="site-nav" id="site-nav" aria-label="Navegación principal">
    <a href="…">Proyecto</a>
    <div class="site-nav-apps" role="group" aria-labelledby="site-nav-apps">
      <span class="site-nav-apps__label" id="site-nav-apps">Aplicaciones</span>
      <!-- Explorador, Gemelo urbano, Vista aérea 3D -->
    </div>
    <!-- Catálogo, Cuaderno, Origen -->
  </nav>
  <span class="project-status">Iniciativa abierta en desarrollo</span>
</header>
```

- El botón va justo antes de `nav`: el CSS depende de esa adyacencia.
- «Aplicaciones» es un rótulo, no un segundo desplegable. Anidarlo exigiría tres interacciones.
- El nombre del botón es siempre «Menú»; el estado lo comunica `aria-expanded`.

## Contrato de comportamiento

Una sola función, en `src/site-chrome.ts`, con delegación en el documento:

```ts
export function activarMenuCabecera(documento: Document): void {
  const raiz = documento.documentElement;
  if (raiz.classList.contains("con-menu")) return;
  raiz.classList.add("con-menu");

  const menuAbierto = () =>
    documento.querySelector<HTMLElement>('.site-menu-toggle[aria-expanded="true"]');

  documento.addEventListener("click", (evento) => {
    if (!(evento.target instanceof Element)) return;
    const boton = evento.target.closest(".site-menu-toggle");
    if (boton) {
      const abierto = boton.getAttribute("aria-expanded") === "true";
      boton.setAttribute("aria-expanded", String(!abierto));
    } else if (evento.target.closest(".site-nav a")) {
      menuAbierto()?.setAttribute("aria-expanded", "false");
    }
  });

  documento.addEventListener("keydown", (evento) => {
    const boton = menuAbierto();
    if (evento.key !== "Escape" || !boton) return;
    const focoDentro = boton.closest(".site-header")?.contains(documento.activeElement);
    boton.setAttribute("aria-expanded", "false");
    if (focoDentro) boton.focus();
  });
}

export function scriptMenuCabecera(): string {
  return `<script>(${activarMenuCabecera.toString()})(document);</script>`;
}
```

- **Delegación:** el catálogo vuelve a pintar toda la página, cabecera incluida, al navegar. Con listeners en el botón habría que reactivarlo cada vez.
- **Páginas de `src`:** `main.ts`, `catalogo-main.ts`, `origen-main.ts` y `como-se-construye-main.ts` llaman a `activarMenuCabecera(document)` antes de pintar.
- **Cuaderno:** `shell()` inserta `scriptMenuCabecera()` al principio de `<body>`, antes de la cabecera, para que no se vea el menú desplegado durante la carga. Node ya retira los tipos al importar el módulo, así que `toString()` devuelve JavaScript.
- **Restricción:** `activarMenuCabecera` no puede usar nada de fuera de su cuerpo (imports, constantes ni otras funciones), porque se serializa. Se indica en un comentario y lo protege un test.
- **Sin JavaScript:** falta la clase `con-menu`, el botón no se muestra y el Cuaderno conserva los siete enlaces a la vista (183 px a 320 px, como hoy). Las demás páginas ya necesitan JavaScript para mostrarse.
- **Cierre:** con el botón, con Escape o al activar un enlace. Este último caso importa en la portada, donde «Proyecto» es un ancla de la misma página.

## Contrato visual

En `src/style.css`, junto a las reglas de `.site-nav` y después de ellas:

```css
.site-menu-toggle,
.site-nav-apps__label {
  display: none;
}

.site-nav-apps {
  display: contents;
}

.site-menu-toggle:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

@media (max-width: 700px) {
  .con-menu .site-header .wordmark {
    min-height: 44px;
  }

  .con-menu .site-menu-toggle {
    display: inline-flex;
    min-height: 44px;
    align-items: center;
    gap: 0.5rem;
    padding: 0 0.75rem;
    border: 1px solid var(--line);
    border-radius: var(--radius-control);
    background: var(--paper);
    color: var(--signal);
    font: inherit;
    font-size: 0.9rem;
    font-weight: 650;
    cursor: pointer;
  }

  .site-menu-toggle::after {
    width: 8px;
    height: 8px;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    content: "";
    transform: translateY(-2px) rotate(45deg);
  }

  .site-menu-toggle[aria-expanded="true"]::after {
    transform: translateY(2px) rotate(225deg);
  }

  .con-menu .site-menu-toggle[aria-expanded="false"] + .site-nav {
    display: none;
  }

  .con-menu .site-nav {
    flex-flow: column nowrap;
    align-items: stretch;
    gap: 0;
  }

  .con-menu .site-nav-apps {
    display: flex;
    flex-direction: column;
    padding-left: 0.75rem;
    border-left: 2px solid var(--line);
  }

  .con-menu .site-nav-apps__label {
    display: block;
    padding-top: 0.5rem;
    color: var(--muted);
    font-size: 0.8rem;
    font-weight: 600;
  }
}
```

- El alto sale de reglas que ya existen: 8 + 44 + 8 px más el filete de 1 px.
- El menú abierto empuja el contenido; no se superpone. Así no hace falta `z-index` ni cerrar al pulsar fuera, y no tapa el índice de capítulos.
- `aria-expanded` es el único estado: el CSS lo lee y no hay una clase paralela.
- Sin animación. Colores, radios y foco son tokens existentes.

## Acceptance Scenarios

Los números son los de las condiciones del Issue.

### 1. Una fila y 80 px como máximo (medida en navegador)

- Given 390 y 320 px de ancho, when se carga cada página con cabecera compartida, then la marca y «Menú» comparten fila, no se ve ningún enlace de navegación y `.site-header` mide 80 px o menos (61 previstos).
- Given esos anchos, con el menú cerrado y abierto, when se mide la página, then la cabecera no provoca desbordamiento horizontal.

### 2. Secciones en dos interacciones (Vitest y manual)

Una interacción es una activación: un toque, Intro o Espacio. Desplazar el foco con el tabulador no cuenta.

- Given el menú cerrado, when se activa «Menú», then `aria-expanded` pasa a `true` y los siete enlaces (las seis secciones y «Proyecto») están en `#site-nav`, sin otro botón intermedio (Vitest).
- Given el menú abierto en móvil, when se toca un enlace, o se llega a él con el tabulador y se pulsa Intro, then se abre su página (manual).
- Given el menú abierto, when se miden los enlaces y el botón, then tienen al menos 44 px de alto (medida en navegador).
- Given el grupo «Aplicaciones», when se leen sus enlaces, then son exactamente los tres de `getAplicacionesDisponibles()`, en orden (Vitest).

### 3. Desplegable accesible (Vitest y manual)

- Given la cabecera, when se lee el botón, then es un `button` con `type="button"`, nombre «Menú», `aria-expanded="false"` y un `aria-controls` que apunta al `id` de `nav` (Vitest).
- Given el menú abierto y el foco en un enlace, when se pulsa Escape, then se cierra y el foco vuelve al botón (Vitest).
- Given el menú abierto y el foco fuera de la cabecera, when se pulsa Escape, then se cierra y el foco no se mueve (Vitest).
- Given el menú abierto, when se activa el botón o un enlace de la navegación, then se cierra (Vitest).
- Given dos llamadas a `activarMenuCabecera`, when se pulsa el botón una vez, then cambia de estado una sola vez (Vitest).
- Given una cabecera pintada de nuevo después de activar el menú, when se pulsa su botón, then funciona (Vitest).
- Given el foco de teclado en el botón y en cada enlace, when se mira, then hay un contorno visible (manual).

### 4. Escritorio sin cambios (Vitest y medida en navegador)

- Given `renderSiteHeader`, when se ejecutan sin modificar sus tests actuales, then pasan: siete enlaces en orden, los nombres del registro y `aria-current` solo en la sección actual (Vitest).
- Given 1100 y 1280 px, when se carga la página, then se ven los siete enlaces, y no se ven ni el botón ni el rótulo «Aplicaciones» (medida en navegador).
- Given 701, 1100 y 1280 px, when se compara la cabecera con `master`, then su alto es el mismo: 146, 96 y 82 px (medida en navegador).

### 5. Cuaderno (Vitest y `grep`)

- Given `scripts/cuaderno.test.ts`, when se ejecuta, then sus aserciones actuales pasan sin modificarse.
- Given el índice, un artículo y una etiqueta generados, when se leen, then cada uno contiene una sola vez el script del menú, situado antes de la cabecera.
- Given el script de una de esas páginas, when se ejecuta aislado sobre un documento con la cabecera, then el botón abre el menú y Escape lo cierra. Esto demuestra que no depende de nada externo.
- Given `src/site-chrome.ts`, when se buscan sus imports, then no está `viewer-apps`.
- Given una página del Cuaderno sin JavaScript a 320 px, when se carga, then se ven los siete enlaces y no se ve el botón (manual).

### 6. Gates

- Given la rama terminada, when se ejecutan `npm run check`, `npm run build` y `./init.sh`, then los tres acaban en verde.

## Repository Research

### Files Inspected

- `src/site-chrome.ts` y su test, los cuatro `*-main.ts` citados, `docs/development/autonomous-mode.md`.
- Parciales: `src/style.css`, `src/app.ts`, `src/catalogo.ts`, `src/origen.ts`, `src/como-se-construye.ts`, `src/ficha.ts`, `src/chapter-index.ts`, sus tests, `scripts/cuaderno.mjs` y su test, `public/cuaderno.css`, `DESIGN.md`, `PROGRESS.md`.

### Hallazgos

- Un prototipo fuera del repositorio, en Chrome headless, midió 61 px a 320, 390 y 700 px, sin desbordamiento, con enlaces de 44 px. El cierre con Escape y al activar «Proyecto» funcionó con eventos simulados y con el script serializado por Node. No sustituye la comprobación sobre la implementación.
- La cabecera actual mide 183 px a 320 px y 135 px a 390 px, como dice el Issue.
- Los tests existentes consultan los enlaces con `.site-nav a`, que admite el grupo intermedio. Por lectura, no debería romperse ninguno; no se han ejecutado contra el prototipo.
- `chapterIndexScript()` ya usa un script en línea en el Cuaderno, pero duplica a mano `src/chapter-index.ts`. Aquí se evita esa duplicación.
- No hay comando E2E. Vitest (jsdom) cubre semántica y comportamiento; el navegador, la maquetación.

## Expected File Changes

- `src/site-chrome.ts` — modificar; marcado, `activarMenuCabecera` y `scriptMenuCabecera`.
- `src/style.css` — modificar; añadir las reglas del contrato.
- `src/main.ts`, `src/catalogo-main.ts`, `src/origen-main.ts`, `src/como-se-construye-main.ts` — modificar; una llamada en cada uno.
- `scripts/cuaderno.mjs` — modificar; solo el import y `shell()`.
- `src/site-chrome.test.ts`, `scripts/cuaderno.test.ts` — modificar; añadir tests.
- `DESIGN.md` — modificar.
- `feature_list.json`, `PROGRESS.md` — modificar al cerrar, según el procedimiento.

## Durable Documentation Impact

- `DESIGN.md`, «Cuaderno y Origen»: el punto sobre objetivos táctiles describe también el menú hasta 700 px.
- `CONTEXT.md`, `README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `CONSTRAINTS.md`, ADR: no necesarios; no cambian vocabulario, límites, reglas ni arquitectura.

## Implementation Tasks

- [ ] Ejecutar `./init.sh` para confirmar la base.
- [ ] Añadir los tests nuevos y comprobar que fallan.
- [ ] Cambiar el marcado y añadir las dos funciones en `src/site-chrome.ts`.
- [ ] Llamar a `activarMenuCabecera(document)` en los cuatro `*-main.ts` e insertar el script en `shell()`.
- [ ] Añadir el CSS.
- [ ] Medir la cabecera en navegador a 320, 390, 700, 701, 1100 y 1280 px.
- [ ] Actualizar `DESIGN.md`, ejecutar los gates y registrar la evidencia.
- [ ] Copiar en la PR la comprobación manual y las decisiones PA.

## Verification Plan

- `npm run check`: lint, formato, tipos y tests en verde.
- `npm run build`: compila y genera el Cuaderno sin errores.
- `./init.sh`: completo en verde. No arranca servidores.

### Comprobación manual (mantenedor, se describe en la PR)

1. Ejecutar `npm run build`, `SITE_URL=http://localhost:4173/ node scripts/cuaderno.mjs` (sin este paso el Cuaderno se ve sin estilos en local) y `npm run preview`, y abrir `http://localhost:4173/`.
2. A 390 y 320 px, abrir la portada, `catalogo.html`, la ficha de un conjunto del catálogo, `origen.html`, `como-se-construye.html`, `cuaderno/` y un artículo. En cada una, `document.querySelector(".site-header").offsetHeight` debe ser 80 o menos, y «Menú» debe abrir y cerrar.
3. Con emulación táctil, llegar a las tres aplicaciones, Catálogo, Cuaderno y Origen con dos toques.
4. Solo con teclado: tabulador hasta «Menú», Intro, tabulador por los enlaces con foco visible, y Escape. El foco vuelve a «Menú».
5. En la portada, abrir el menú y tocar «Proyecto»: se cierra y el capítulo queda a la vista.
6. A 1100 y 1280 px, comprobar que la cabecera se ve igual que antes, con los siete enlaces.
7. Desactivar JavaScript y abrir `cuaderno/` a 320 px: se ven los siete enlaces.

## Riesgos

- **Página sin activar.** Si falta la llamada en un `*-main.ts`, esa página muestra los siete enlaces, sin fallo funcional ni test que avise. Lo cubre el paso 2.
- **Función serializada.** Una referencia externa rompería el menú solo en el Cuaderno. Lo cubre el test del escenario 5.
- **Orden del CSS.** El bloque de 700 px de más abajo en `style.css` también define `.site-nav`. Las reglas con `.con-menu` ganan por especificidad; no debe quitarse ese prefijo.

## Decisiones tomadas sin consultar

- **PA-1. «Menú» como único botón.** El Issue no fija el rótulo visible. «Aplicaciones» no cabe junto a las demás entradas, y como nombre del botón sería engañoso, porque también contiene Catálogo, Cuaderno y Origen. Queda como rótulo del grupo.
- **PA-2. Móvil es hasta 700 px**, un corte que ya existe en la hoja. De 701 a 1100 px no cambia nada: el Issue solo pide móvil y escritorio.
- **PA-3. Sin JavaScript se ven los siete enlaces** en el Cuaderno. La cabecera supera entonces los 80 px, pero no se pierde la navegación.
- **PA-4. El menú empuja el contenido** en lugar de superponerse, y no se cierra al pulsar fuera.
- **PA-5. Escape cierra el menú esté donde esté el foco**, pero solo lo devuelve al botón si estaba en la cabecera.
- **PA-6. «Proyecto» sigue en el menú**, para conservar las mismas siete entradas en todos los anchos.

## Paradas

Hay que parar si la cabecera no cabe en 80 px a 320 px con objetivos de 44 px, si hace falta una dependencia o si el cambio obliga a tocar el contenido de una página, `ficha.ts` o el Cuaderno fuera de `shell()`.

## Evidence To Capture

- Resultado de `npm run check` (con el número de tests), `npm run build` y `./init.sh`.
- Alto de la cabecera a 320, 390, 700, 701, 1100 y 1280 px, y alto mínimo de los enlaces con el menú abierto. Lo que no se pueda medir se declara pendiente en la PR.
- Estado de la comprobación manual del mantenedor.

## Validator Checklist

- [ ] Las seis condiciones del Issue tienen evidencia, o su comprobación manual está descrita en la PR.
- [ ] Los tests existentes de cabecera y Cuaderno no se han modificado, solo ampliado.
- [ ] La lógica del menú existe una sola vez y el Cuaderno la serializa.
- [ ] `site-chrome.ts` no importa `viewer-apps.ts`.
- [ ] Por encima de 700 px la cabecera no cambia; `ficha.html` tampoco.
- [ ] Sin dependencias ni colores nuevos.
- [ ] `DESIGN.md`, `feature_list.json` y `PROGRESS.md` actualizados.
- [ ] PA-1 a PA-6 declaradas en la PR.
