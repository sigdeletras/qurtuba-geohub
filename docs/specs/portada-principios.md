# Feature Implementation Spec: Rediseñar el capítulo 06 «Principios»

## Source Feature

- `id`: portada-principios
- `area`: publicacion
- `depends_on`: `portada-simplificar` (`accepted`; PR #257, merge `98429fd`)
- `status`: not_started (al redactar la especificación, 2026-12-30)
- `source`: `feature_list.json`, Issue #259 (`status: approved-for-implementation`)
- Nivel: L1. Sin ADR ni dependencias.

## Goal

El capítulo 06 de la portada explica los principios del proyecto en un apartado editorial: titular, introducción, cuatro principios numerados con icono y un cierre sobre los límites de la información. Sustituye el gráfico SVG de #253.

## Non-Goals

Exclusiones del Issue:

- Nuevos principios, o descripciones de tecnologías o herramientas.
- Cambios en otros capítulos, la cabecera, la navegación o el pie. No hace falta ningún ajuste de integración.
- Dependencias, fotografías o ilustraciones genéricas.
- Cambios en la identidad visual o en el CSS `.principle-*`, que sigue en uso en `scripts/cuaderno.mjs`.

Tampoco entran animaciones, enlaces dentro del capítulo ni cambios en `docs/project-vision.md`.

## Job Story

Cuando llego al final de la portada, quiero entender con qué criterios se tratan los datos y qué límites tienen, para decidir cuánto puedo confiar en ellos sin ser especialista en SIG.

## Users And Permissions

- Visitante anónimo: lee. Sin cuentas ni almacenamiento.

## Contrato de contenido

Textos literales del Issue. No se corrigen ni se resumen.

> Nota (2027-01-01, #334): el mantenedor aprobó una versión impersonal. Los textos vigentes están en `src/app.ts`; los titulares y párrafos de esta tabla quedan como registro de la entrega original (#259).

| Elemento | Texto |
|---|---|
| Etiqueta | `Principios` en el HTML; `.eyebrow` la muestra como «PRINCIPIOS». Sin número: el mantenedor retiró la etiqueta numerada tras la PR #261 |
| Índice | `Principios`, con su número `06`. Ya es así y no cambia |
| `h2` | `Datos abiertos, conocimiento compartido.` |
| Introducción, párrafo 1 | `Qurtuba GeoHub se construye sobre una idea: la información geográfica pública puede ayudarnos a comprender mejor el territorio cuando es accesible, está documentada y podemos conocer cómo se ha obtenido.` |
| Introducción, párrafo 2 | `Trabajamos con tecnologías abiertas y métodos reproducibles, haciendo visibles tanto las posibilidades como los límites de los datos.` |
| `01`, `h3` | `Apertura y reutilización.` |
| `01`, texto | `Utilizamos información geográfica pública y favorecemos su consulta y reutilización, respetando las licencias y condiciones de cada fuente.` |
| `02`, `h3` | `Transparencia y trazabilidad.` |
| `02`, texto | `Documentamos la procedencia de los datos, sus características y los procesos aplicados para transformarlos o generar nuevos resultados.` |
| `03`, `h3` | `Interoperabilidad.` |
| `03`, texto | `Apostamos por estándares, formatos y tecnologías que facilitan compartir, conectar y utilizar la información en diferentes herramientas.` |
| `04`, `h3` | `Calidad y reproducibilidad.` |
| `04`, texto | `Aplicamos métodos documentados y verificables, y diferenciamos la información original de las estimaciones y los resultados derivados.` |
| Cierre, `h3` | `Conocer también los límites de la información.` |
| Cierre, texto | `Los datos públicos no siempre están completos, actualizados o disponibles con el detalle necesario. Por eso, hacemos visibles sus limitaciones y explicamos qué se puede —y qué no se puede— concluir a partir de ellos.` |

## Contrato de marcado

```html
<section class="chapter chapter--dark principles" data-chapter="06" id="principios" aria-labelledby="principios-title">
  <header class="chapter-head">
    <p class="eyebrow">Principios</p>
  </header>
  <div class="chapter-grid chapter-grid--intro">
    <h2 id="principios-title">…</h2>
    <div class="chapter-summary">
      <p class="chapter-deck">…</p>
      <p class="chapter-deck">…</p>
    </div>
  </div>
  <ol class="principles-list" role="list">
    <li class="principles-item">
      <span class="principles-item__number">01</span>
      <svg class="principles-item__icon" …>…</svg>
      <h3>…</h3>
      <p>…</p>
    </li>
    <!-- 02, 03 y 04 -->
  </ol>
  <div class="principles-closing">
    <h3>…</h3>
    <p>…</p>
  </div>
</section>
```

- Los cuatro principios salen de una constante `PRINCIPIOS` (`numero`, `titulo`, `texto`, `icono`) y de una función `renderPrincipios()`, como `AMBITOS` y `renderAmbitos()`.
- `role="list"` conserva la semántica de lista en Safari cuando se aplica `list-style: none`.
- El número es texto real, no un pseudoelemento: se lee antes del título, igual que `.card-number` en el capítulo 02.
- El cierre es un `div` con `h3`. No es `aside`, porque concluye el capítulo, ni `blockquote`, porque no es una cita. Tampoco es una región con nombre: el encabezado ya permite llegar a él.
- Jerarquía: un `h2` y cinco `h3` (cuatro principios y el cierre).

### Iconos

Todos comparten estos atributos, los mismos que `.cat-icon` en `src/catalogo.ts`:

```html
<svg class="principles-item__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
```

| Principio | Figura | Contenido |
|---|---|---|
| 01 | Candado abierto | `<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.7-1.5M12 15v2"/>` |
| 02 | Recorrido entre dos puntos | `<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h8.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H17"/>` |
| 03 | Intercambio en dos sentidos | `<path d="M4 8h16M16 4l4 4-4 4M20 16H4M8 12l-4 4 4 4"/>` |
| 04 | Lista de comprobación | `<path d="M3 6l2 2 3.5-4M3 13l2 2 3.5-4M12 6h9M12 13h9M3 20h18"/>` |

El 04 evita sellos, escudos y medallas: sugerirían una garantía de calidad que el proyecto no puede acreditar.

## Contrato visual

- **Fondo:** se conserva `chapter--dark`. Ya marca el cierre de la portada en `DESIGN.md` y da el tono oscuro al índice.
- **Introducción:** `chapter-grid--intro`, como los capítulos 02 a 05. Pasa a una columna hasta 900 px.
- **Principios:** dos columnas desde 701 px y una hasta 700 px, un corte que ya existe en la hoja. Se leen 01–02 y 03–04 por filas. Los separa un filete superior, sin fondo, sombra ni borde completo.
- **Numeración:** Montserrat, de 56 a 88 px. Es mayor que el `h2` (28,8 a 54,4 px), pero en `--green-400`, para que el titular en blanco siga dominando.
- **Iconos:** 32 px, arriba a la derecha de cada principio, en `--green-200`.
- **Cierre:** filete vertical de 2 px y sangría, el gesto de `.pull-quote` en el capítulo 01, frente a los filetes horizontales de los principios. Título de 24 a 32 px y texto en blanco. Sin número, icono ni fondo.

Contrastes calculados sobre `--green-900`:

| Elemento | Color | Contraste | Mínimo AA |
|---|---|---|---|
| `h2`, `h3` y texto del cierre | `--paper` | 12,7:1 | 4,5:1 |
| Etiqueta, introducción y texto de los principios | `--green-200` | 9,7:1 | 4,5:1 |
| Iconos | `--green-200` | 9,7:1 | 3:1 |
| Numeración y filete del cierre | `--green-400` | 6,3:1 | 3:1 |
| Filetes de los principios (30 % de blanco) | — | 2,5:1 | No aplica: decorativos |

### CSS

En `src/style.css`, en el lugar de `.principles-graphic*`:

```css
.principles-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(2rem, 4vw, 3rem);
  margin: clamp(2rem, 5vw, 3.5rem) 0 0;
  padding: 0;
  list-style: none;
}

.principles-item {
  display: grid;
  grid-template-columns: 1fr auto;
  align-content: start;
  align-items: start;
  padding-top: 1rem;
  border-top: 1px solid rgb(255 255 255 / 30%);
}

.principles-item__number {
  color: var(--green-400);
  font-family: var(--font-display);
  font-size: clamp(3.5rem, 7vw, 5.5rem);
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  letter-spacing: -0.07em;
  line-height: 1;
}

.principles-item__icon {
  width: 32px;
  height: 32px;
  color: var(--green-200);
}

.principles-item h3,
.principles-item p {
  grid-column: 1 / -1;
}

.principles-item h3 {
  margin: 1rem 0 0;
  color: var(--paper);
  font-family: var(--font-display);
  font-size: 1.25rem;
  letter-spacing: -0.03em;
}

.principles-item p {
  max-width: 52ch;
  margin: 0.6rem 0 0;
  color: var(--green-200);
  font-size: 1.02rem;
  line-height: 1.65;
}

.principles-closing {
  margin-top: clamp(2.5rem, 6vw, 4rem);
  padding-left: clamp(1.25rem, 3vw, 2rem);
  border-left: 2px solid var(--green-400);
}

.principles-closing h3 {
  max-width: 20ch;
  margin: 0;
  color: var(--paper);
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 620;
  letter-spacing: -0.045em;
  line-height: 1.1;
}

.principles-closing p {
  max-width: 62ch;
  margin: 1rem 0 0;
  color: var(--paper);
  font-size: 1.02rem;
  line-height: 1.7;
}
```

En el bloque `@media (max-width: 700px)` existente se añade `.principles-list { grid-template-columns: 1fr; }`.

**Se elimina** `.principles-graphic`, `.principles-graphic__shape`, `.principles-graphic__core` y `.principles-graphic__label`.

**Se conserva** sin cambios:

- `.principle-grid` y `.principle-card`: las usa el cierre del Cuaderno. No se reutilizan aquí porque van a cuatro columnas; pasarlas a dos cambiaría el Cuaderno.
- `.chapter-grid--principles`: la portada deja de usarla, pero siguen haciéndolo el Cuaderno, Origen y «Cómo se construye Qurtuba».

## Acceptance Scenarios

Los números son los de las condiciones del Issue. Los tests van en `src/app.test.ts` y comparan el texto con la función `text()`, que normaliza espacios.

### 1. Etiqueta, índice y titular (Vitest)

- Given `#principios`, when se leen `.eyebrow` y `h2`, then son «Principios» y «Datos abiertos, conocimiento compartido.».
- Given el índice, when se lee la entrada `#principios`, then su número es «06» y su texto sin el número, «Principios».
- Given el navegador, when se mira la etiqueta, then se ve «PRINCIPIOS» (manual).

### 2. Introducción (Vitest)

- Given `#principios`, when se leen los `.chapter-deck`, then son exactamente los dos párrafos del contrato, en orden.

### 3. Cuatro principios (Vitest)

- Given `ol.principles-list`, when se leen sus hijos, then son exactamente cuatro `li`, y sus tríos de número, `h3` y párrafo coinciden con la tabla del contrato, en orden.

### 4. Iconos, sin el gráfico anterior (Vitest, `grep` y diff)

- Given cada principio, when se buscan sus `svg`, then hay uno, con `aria-hidden="true"` y `focusable="false"`, sin `role`, `<title>` ni `<text>`, y los cuatro dibujos son distintos entre sí.
- Given `#principios`, when se buscan `svg[role="img"]`, `.principles-graphic` y «Criterios en torno al dato», then no hay nada.
- Given `src/`, when se busca `principles-graphic`, then solo aparece en la aserción de ausencia del test.
- Given el diff, when se revisa, then `package.json` y `package-lock.json` no cambian.

### 5. Bloque de cierre (Vitest y revisión visual)

- Given `.principles-closing`, when se leen su `h3` y su `p`, then coinciden con el contrato; está fuera de la lista y es el último elemento del capítulo.
- Given el capítulo en el navegador, when lo revisa el mantenedor, then el cierre se distingue de los principios y se lee como conclusión.

### 6. Columnas (medida en navegador)

- Given un ancho de 701 px o más, when se miden los principios, then 01 y 02 comparten fila, y 03 y 04 la siguiente.
- Given un ancho de 700 px o menos, when se miden, then los cuatro comparten borde izquierdo y van uno debajo de otro.

### 7. Sin tarjetas ni fotografías (revisión del CSS y Vitest)

- Given las reglas `.principles-*`, when se revisan, then no declaran `background`, `box-shadow` ni `border-radius`; los colores son tokens, salvo el filete `rgb(255 255 255 / 30%)`, que ya usa `.principle-card`; y la tipografía es `--font-display` o la heredada.
- Given `#principios`, when se buscan `img` y `picture`, then no hay ninguno.

### 8. Contraste y jerarquía (medido y Vitest)

- Given los colores calculados por el navegador, when se mide el contraste, then el texto y los iconos cumplen los mínimos de la tabla.
- Given `#principios`, when se leen los encabezados en orden, then hay un `h2` seguido de cinco `h3`, sin otros niveles.

### 9. Sin desbordamiento (medida en navegador)

- Given 320, 768 y 1280 px, when se mide la portada, then `scrollWidth` no supera `clientWidth`, y en el capítulo no hay cortes ni solapes.

### 10. Ancla e índice (Vitest y manual)

- Given la portada, when se ejecuta sin modificarlo el test de los seis capítulos, then pasa: `#principios` sigue siendo el sexto, con `data-chapter="06"` y `principios-title`.
- Given el índice, when se activa «Principios», then se llega al capítulo, la entrada recibe `aria-current="location"` y la franja toma el tono oscuro.

### 11. Resto de la portada (Vitest y diff)

- Given `src/app.test.ts`, when se revisa el diff, then de los tests existentes solo cambian los dos de la tabla «Tests actuales que se rompen».
- Given `<main>`, when se cuenta «Cuaderno», then hay como máximo cuatro (test existente, sin modificar). El capítulo nuevo no añade ninguna.
- Given el diff, when se revisa, then no cambian `src/site-chrome.ts`, `src/chapter-index.ts`, `scripts/cuaderno.mjs` ni las reglas `.principle-*`.

### 12. Gates

- Given la rama terminada, when se ejecutan `npm run check`, `npm run build` y `./init.sh`, then los tres acaban en verde.

## Repository Research

### Files Inspected

- `src/app.ts`, `src/app.test.ts`, `src/chapter-index.ts`, `docs/specs/portada-simplificar.md`, `DESIGN.md`.
- Parciales: `src/style.css`, `src/catalogo.ts`, `src/origen.ts`, `src/como-se-construye.ts`, `scripts/cuaderno.mjs`, `docs/design/brand-brief.md`, `docs/project-vision.md`, `PROGRESS.md`.

### Tests actuales que se rompen

Comprobado con un prototipo del contrato fuera del repositorio: de los 48 tests de portada, índice, Origen, «Cómo se construye» y Cuaderno, fallan dos, ambos en `src/app.test.ts`.

| Test | Motivo | Adaptación |
|---|---|---|
| «replaces the principle cards with an accessible graphic» | Fija la etiqueta, el titular y la frase antiguos, el SVG y la ausencia de `h3` | Sustituir por los tests de los escenarios 1 a 5, 7 y 8. Conservar las aserciones de `data-chapter="06"` y `chapter--dark` |
| «halves the text of the principles chapter» | El capítulo pasa de unos 310 caracteres a 1.362, por encima del límite de 337 | Eliminar, con la constante `LONGITUD_PRINCIPIOS_ANTES` y su comentario. El Issue revierte ese recorte; los textos literales ya fijan el contenido |

### Otros hallazgos

- El prototipo, con las fuentes del proyecto en Edge headless, no desborda a 320, 700, 701, 768, 900 ni 1280 px, y cambia de una a dos columnas entre 700 y 701. No sustituye la comprobación sobre la implementación.
- Ningún otro capítulo lleva el número en el antetítulo. `DESIGN.md` lo prohíbe («sin prefijo numeral duplicado»). Ver PA-1.
- No hay comando E2E. Vitest (jsdom) cubre contenido y semántica; el navegador, la maquetación.

### Regla editorial «sin repetir contenido de otros apartados»

Ninguna frase se repite literalmente en otro capítulo, pero hay coincidencias de tema. Se declaran sin tocar los textos del Issue:

| Texto del capítulo 06 | Coincide con |
|---|---|
| Introducción y principio 01: información pública, consulta y reutilización | Capítulo 01: «facilitar su consulta, comparación y reutilización» |
| Principio 02: procedencia | Capítulo 01, «metadatos de procedencia»; capítulo 04, tarjeta del catálogo |
| Principio 03: compartir y conectar información | Capítulo 01, paréntesis de «interoperabilidad» |
| Limitaciones de los datos | Se repite dentro del propio capítulo: introducción, principio 04 y cierre |

## Expected File Changes

- `src/app.ts` — modificar; `PRINCIPIOS`, `renderPrincipios()` y la sección `#principios`.
- `src/style.css` — modificar; retirar `.principles-graphic*` y añadir `.principles-list`, `.principles-item*` y `.principles-closing`.
- `src/app.test.ts` — modificar; ver la tabla.
- `DESIGN.md` — modificar.
- `feature_list.json`, `PROGRESS.md` — modificar al cerrar, según el procedimiento.

## Visual Design Impact

- UI: sí. Fuente: `DESIGN.md`. Superficie: solo el capítulo 06 de la portada.
- No hace falta un artefacto de diseño nuevo. Sin estados interactivos.

## Durable Documentation Impact

- `DESIGN.md`, «Portada editorial»: el punto 9 describe el nuevo capítulo. La regla «sin prefijo numeral duplicado» se mantiene sin excepción: la etiqueta de Principios es «Principios».
- `CONTEXT.md`, `README.md`, `docs/project-vision.md`: no necesarios. Los principios rectores no cambian; la portada muestra cuatro.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`, ADR: no necesarios; no cambian límites, reglas ni procedimiento.
- `docs/specs/portada-simplificar.md`: no se modifica. Esta especificación prevalece sobre su apartado 5 y su escenario 5.

## Implementation Tasks

- [ ] Ejecutar `./init.sh` para confirmar la base.
- [ ] Adaptar los dos tests de la tabla, añadir los nuevos y comprobar que fallan.
- [ ] Añadir `PRINCIPIOS` y `renderPrincipios()`, y sustituir la sección en `src/app.ts`.
- [ ] Cambiar el CSS y confirmar con `grep` que no queda `.principles-graphic` y que `.principle-*` sigue intacto.
- [ ] Actualizar `DESIGN.md`.
- [ ] Ejecutar los gates y registrar la evidencia en `feature_list.json` y `PROGRESS.md`.
- [ ] Copiar en la PR la comprobación manual y los puntos abiertos.

## Verification Plan

- `npm run check`: lint, formato, tipos y tests en verde.
- `npm run build`: compila y genera el Cuaderno sin errores.
- `./init.sh`: completo en verde. No arranca servidores.

### Comprobación manual (mantenedor, se describe en la PR)

**El cambio no se da por finalizado hasta que el mantenedor lo revise visualmente**, aunque los gates y la validación estén en verde.

1. Ejecutar `npm run build` y `npm run preview`, y abrir la dirección que muestra.
2. En las herramientas de desarrollo, fijar el ancho en 320, 768 y 1280 px. En cada uno, ejecutar `document.documentElement.scrollWidth <= document.documentElement.clientWidth`; debe devolver `true`.
3. Columnas: una a 320 px y dos a 768 y 1280 px. La introducción queda a la derecha del titular solo a 1280 px.
4. Jerarquía: se percibe primero el titular, después los números y luego los títulos de los principios. El capítulo mantiene el ritmo de los demás.
5. Iconos: los cuatro se reconocen, parecen de la misma familia y no compiten con los números.
6. Cierre: se lee como conclusión, no como un quinto principio ni como una tarjeta.
7. Contraste: con el inspector, comprobar la etiqueta, la introducción, un número, un icono, un texto de principio y el cierre frente a la tabla.
8. Ancla: pulsar «Principios» en el índice y abrir la portada con `#principios`. En ambos casos el capítulo queda visible, con la franja del índice en verde oscuro.
9. Teclado: con el tabulador, el foco pasa de «Abrir la sección editorial» (capítulo 05) al pie, sin detenerse en el capítulo 06.
10. Lector de pantalla (NVDA o Narrador): anuncia la región con el titular, una lista de cuatro elementos y, en cada uno, número, título y texto. No anuncia los iconos. Al saltar por encabezados se recorren el `h2` y los cinco `h3`.
11. Cuaderno: el bloque «Criterio editorial» de `cuaderno/` se ve igual que antes.

## Riesgos

- **Nombres parecidos.** `.principles-*` es nuevo y `.principle-*` es del Cuaderno. Borrar o editar el segundo rompería el Cuaderno sin que fallara ningún test.
- **Dos numeraciones.** Conviven «06» en la etiqueta y en la marca de fondo con 01–04 en los principios. Se distinguen por tamaño, color y posición; lo confirma la revisión visual.
- **Recuento sin margen.** «Cuaderno» ya está en el máximo de cuatro menciones.

## Preguntas abiertas

Todas tienen un valor propuesto, ya incorporado al contrato, que se puede cambiar en la revisión.

- **PA-1. Etiqueta con número (resuelto).** El Issue pedía «06 — PRINCIPIOS» con excepción en `DESIGN.md`; el mantenedor retiró la etiqueta numerada tras la PR #261 y queda «Principios», sin excepción. Alternativa: numerar los seis antetítulos, lo que cambia otros capítulos y queda fuera de alcance.
- **PA-2. Mayúsculas.** Propuesta: escribir «Principios» en el HTML y dejar las mayúsculas a `.eyebrow`, como en los demás capítulos. Alternativa: escribirlas en el HTML; se vería igual.
- **PA-3. Punto final en los títulos de los principios.** Propuesta: conservarlo, porque forma parte del texto del Issue y coincide con el del titular y el del cierre. Alternativa: quitarlo, como en las tarjetas de los capítulos 02 y 04.
- **PA-4. Fondo.** Propuesta: mantener el verde profundo. Alternativa: papel, que obligaría a cambiar los colores del contrato y la regla del cierre oscuro de `DESIGN.md`.
- **PA-5. Punto de corte.** Propuesta: 700 px, de modo que una tableta vertical (768 px) ve dos columnas. Alternativa: 900 px, a la vez que la introducción.
- **PA-6. Coincidencias con otros capítulos.** Propuesta: aceptar las de la tabla, porque los textos son literales. Alternativa: que el mantenedor edite los textos en el Issue. Resuelto tras la PR #261: el mantenedor pidió quitar la repetición de «limitaciones»; se retira «Identificamos las limitaciones de los datos» del principio 04 y la introducción dice «los límites de los datos», de modo que «limitaciones» queda solo en el cierre.

## Paradas

Hay que parar si el cambio obliga a modificar otro capítulo, la cabecera, el pie, el índice, `scripts/cuaderno.mjs` o las reglas `.principle-*`, o si algún texto del Issue no se puede usar tal cual.

## Evidence To Capture

- Resultado de `npm run check` (con el número de tests), `npm run build` y `./init.sh`.
- `scrollWidth`, `clientWidth` y número de columnas a 320, 700, 701, 768 y 1280 px, y contrastes medidos. Si el implementador no puede tomarlos, la PR indica que quedan pendientes.
- Menciones de «Cuaderno» en `<main>`.
- Resultado de la revisión visual del mantenedor, o su estado pendiente.

## Validator Checklist

- [ ] Las doce condiciones del Issue se cumplen y tienen evidencia, o su comprobación manual está descrita en la PR.
- [ ] Los textos coinciden carácter a carácter con el Issue, incluidos los guiones largos del cierre.
- [ ] Solo han cambiado los dos tests de la tabla; el resto de tests existentes sigue igual.
- [ ] Sin restos de `.principles-graphic`; `.principle-*` y `.chapter-grid--principles`, intactas.
- [ ] Ningún icono sugiere certificación o garantía.
- [ ] Sin dependencias, colores ni tipografías nuevas.
- [ ] `DESIGN.md`, `feature_list.json` y `PROGRESS.md` actualizados.
- [ ] PA-1 a PA-6 y la revisión visual pendiente, declaradas en la PR.
