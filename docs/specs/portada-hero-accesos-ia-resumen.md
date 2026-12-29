# Feature Implementation Spec: Accesos rápidos en el hero y resumen de IA y Cuaderno en la portada

## Source Feature

- `id`: portada-hero-accesos-ia-resumen
- `area`: publicacion
- `depends_on`: ninguna (#240 y #241, que el Issue recomienda integrar antes, ya están en `master`)
- `status`: not_started (al redactar la especificación, 2026-12-29)
- `source`: `feature_list.json`, Issue #242 (modo autónomo; alcance aprobado con `status: approved-for-implementation`)
- Nivel: L1. Sin ADR ni dependencias.

## Goal

Quien llega a la portada puede abrir desde el hero el Explorador, el Gemelo urbano y el Cuaderno. La IA y el Cuaderno ocupan menos espacio: cada uno queda en un capítulo con un párrafo corto y un enlace. El detalle retirado pasa a «Cómo se construye Qurtuba».

## Non-Goals

Exclusiones del Issue:

- Capturas o imágenes.
- Cambios en las aplicaciones, en el Cuaderno (`cuaderno/`, `scripts/cuaderno.mjs`) o en sus artículos.
- Tocar la cabecera.
- Reordenar otros capítulos de la portada.
- Prerenderizado.

Tampoco entran, porque el Issue no los pide: cambiar el `h1` o `hero-copy`; un acceso a la Vista aérea 3D en el hero; cambios en el pie, los estados, la leyenda o las tarjetas de aplicación; y reescribir los textos que se trasladan.

## Job Story

Cuando llego a la portada por primera vez, quiero ver enseguida qué puedo abrir, para empezar a usarlo sin leer antes cómo se construye el proyecto.

## Users And Permissions

- Visitante anónimo: lee y navega. Sin cuentas ni almacenamiento.

## Contrato de contenido

### 1. Hero

El `h1` y `.hero-copy` no cambian. `div.hero-actions` sigue justo después de `.hero-copy` y contiene cuatro enlaces, en este orden:

| Texto | `href` | Clase | Aspecto |
|---|---|---|---|
| `Explorador` | `./visor.html` | `primary-link` | Botón relleno, el único del hero |
| `Gemelo urbano` | `./gemelo.html` | `outline-link` (nueva) | Botón con borde |
| `Cuaderno` | `./cuaderno/` | `outline-link` | Botón con borde |
| `Cómo se organiza` | `#plataforma` | `secondary-link` | Texto sin borde ni fondo, como hoy |

Qué pasa con los dos botones actuales:

- **«Explorar Córdoba» se sustituye** por «Explorador». Tienen el mismo destino, y conservar ambos dejaría dos enlaces al visor en el mismo bloque.
- **«Cómo se organiza» se conserva** sin cambios. No abre una aplicación, sino que baja a un capítulo, y se distingue por su aspecto.

El resultado son tres accesos y un enlace de lectura, no cuatro CTA equivalentes. Se mantiene la regla de `DESIGN.md` de un único CTA principal al visor.

`.outline-link` tiene las medidas de `.primary-link` (48 px de alto mínimo), borde de 1 px y texto en `--color-accent`, fondo `--color-surface` (el hero lleva una trama detrás) y `--signal-soft` al pasar el puntero. Se añade a la regla de foco que ya comparten `.primary-link` y `.secondary-link`. Sin tokens nuevos.

`.hero-actions` ya es flexible y salta de línea: a 768 y 1280 px los cuatro enlaces caben en una fila; a 320 px ocupan varias. No necesita media queries.

### 2. Capítulo 03 de la portada, «IA en Qurtuba»

Se conservan `id="laboratorio"`, `data-chapter="03"`, `chapter--lab`, el `h2` «IA en Qurtuba» y la entrada del índice. Queda así:

- Antetítulo: `Línea transversal · Laboratorio`.
- Un único párrafo (`p.section-intro`): `La inteligencia artificial forma parte de cómo construimos Qurtuba, con dirección y validación humanas, y abre nuevas posibilidades de experimentación en el ámbito geoespacial. No hay funcionalidades de IA comprometidas ni asistentes conversacionales en producción.`
- Un único enlace (`a.text-link`): `Cómo se construye Qurtuba →` → `./como-se-construye.html`.

Desaparecen de la portada `.lab-primary`, `.lab-note` y `.lab-secondary-grid`.

### 3. Capítulo 05 de la portada, Cuaderno

Se conservan `id="cuaderno"`, `data-chapter="05"`, la clase `notebook`, el antetítulo «Cuaderno», el `h2` «Memoria de método y aprendizaje.» y la entrada del índice. Queda así:

- Un único párrafo (`p.section-intro`): `Es la sección editorial de Qurtuba GeoHub. Recoge metodologías, experiencias profesionales, decisiones técnicas, formación y aplicaciones de la IA a los SIG con contexto y fuentes. Por ahora contiene una pieza de demostración.`
- Un único enlace (`a.primary-link`): `Abrir la sección editorial` → `./cuaderno/`.

Los capítulos 03 y 05 usan la misma estructura: `.chapter-grid--intro` con el `h2` en una columna y, en la otra, un `div.chapter-summary` con el párrafo y el enlace.

### 4. Recuento de «Cuaderno»

**Regla.** Se cuentan las apariciones de `Cuaderno` (con mayúscula) en el `textContent` de `<main>`. El índice de capítulos está dentro de `<main>` y cuenta. La cabecera y el pie no cuentan: `renderApp` los incluye en la página, pero proceden de `src/site-chrome.ts`, son comunes a todo el sitio y el Issue excluye la cabecera. Cada uno aporta una aparición más.

| Lugar en `<main>` | Hoy | Después |
|---|---|---|
| Hero | 0 | 1, «Cuaderno» |
| Índice de capítulos | 1 | 1 |
| Introducción de «Modelo» | 1 | 0: `Estos ámbitos organizan la plataforma sin exigir que…`; el resto del párrafo no cambia |
| Tarjeta del ámbito, `h3` | 1 | 1 |
| Tarjeta del ámbito, enlace | 1 | 0: `Abrir la sección editorial` |
| Antetítulo de «IA en Qurtuba» | 1 | 0 |
| Capacidad, `h3` | 1 | 0: `Sección editorial` |
| Capacidad, enlace | 1 | 0: `Abrir la sección editorial` |
| Capítulo 05, antetítulo | 1 | 1 |
| Capítulo 05, texto y enlace | 3 | 0 |
| **Total** | **11** | **4** |

El párrafo de la tarjeta de capacidad («Publica metodologías…») no cambia. Los tres enlaces a `./cuaderno/` que no son el del hero comparten texto. No se añaden `aria-label` ni `title` con «Cuaderno» para esquivar el recuento.

### 5. «Cómo se construye Qurtuba»

Se añade un apartado `#lineas-ia` como primero del índice, entre la presentación y el ciclo:

- Índice: `01 Líneas de IA`, `02 Ciclo`, `03 Entorno`, `04 Supervisión`. Los `data-chapter` se renumeran igual; las anclas `#ciclo`, `#entorno` y `#supervision` no cambian. `.chapter-index--build` ya define cuatro columnas.
- `section.chapter.chapter--lab`, `data-chapter="01"`, `aria-labelledby="ai-lines-title"`.
- Antetítulo: `Línea transversal · Laboratorio y Cuaderno`. `h2`: `Tres líneas de trabajo con IA.`

Contenido, trasladado literalmente desde la portada:

| Bloque | Contenido |
|---|---|
| `p.section-intro` | «La inteligencia artificial forma parte de cómo construimos Qurtuba y abre nuevas posibilidades…» |
| `.lab-primary__content` | Antetítulo, `h3` «Desarrollo agéntico» y sus tres párrafos. Sin el enlace, que apuntaría a la propia página |
| `aside.lab-note` | «Criterio y supervisión humana.» y su párrafo |
| Dos `.lab-secondary-card` | «IA aplicada a SIG y análisis geográfico» e «IA integrada en la plataforma», completas |
| `aside.lab-note` nuevo, a todo el ancho de `.lab-secondary-grid` | `h3` nuevo `Criterio editorial del Cuaderno.` y dos párrafos literales del capítulo 05: «No publica automáticamente…» y «Una pieza de demostración publicada y un flujo editorial en evolución. El Cuaderno crecerá…» |

Del capítulo 05 solo se pierden dos rótulos de la tarjeta de acceso, «Acceso editorial» y «Leer, entender, reutilizar.».

El apartado va primero porque quien llega desde la portada busca ese contexto y el resto de la página desarrolla la línea principal. Además, el burdeos queda entre dos superficies claras y Supervisión sigue siendo el cierre oscuro. Los estilos `.lab-*` se reutilizan.

## Acceptance Scenarios

Los números son los de las condiciones del Issue. Los tests van en `src/app.test.ts`, salvo los indicados.

### 1. Accesos del hero (Vitest)

- Given la portada, when se leen los enlaces de `.hero-actions`, then texto, `href` y orden son los de la tabla del hero, e incluyen `./visor.html`, `./gemelo.html` y `./cuaderno/`.
- Given la portada, when se leen el `h1` y `.hero-copy`, then coinciden literalmente con los textos actuales (aserciones existentes, sin cambios).

### 2. Sin cuatro CTA equivalentes (Vitest)

- Given el hero, when se cuentan sus enlaces, then hay un `.primary-link`, dos `.outline-link` y un `.secondary-link`, este con `href` `#plataforma`; y un solo enlace a `./visor.html`.

### 3. Resumen de IA y traslado (Vitest)

- Given `#laboratorio`, when se inspecciona, then tiene un único `p:not(.eyebrow)`, con el texto literal del contrato, y un único enlace, a `./como-se-construye.html`.
- Given la portada, when se busca «Desarrollo agéntico», «IA aplicada a SIG», «IA integrada en la plataforma» o «Criterio y supervisión humana», then no aparecen.
- Given `#lineas-ia` en `src/como-se-construye.test.ts`, when se lee, then contiene literalmente cada párrafo y título trasladado, con «Desarrollo agéntico» en `.lab-primary` y las otras dos líneas, en su orden, en `.lab-secondary-card`.
- Given el mismo apartado, when se lee la nota del Cuaderno, then contiene sus dos párrafos literales.

### 4. Menciones al Cuaderno (Vitest)

- Given la portada, when se cuenta `/Cuaderno/g` en el `textContent` de `main`, then hay como máximo 4.
- Given `#cuaderno`, when se inspecciona, then tiene un único `p:not(.eyebrow)`, con el texto del contrato, y un único enlace, a `./cuaderno/`.

### 5. Menú, índice y leyenda (Vitest y manual)

- Given la portada, when se leen los capítulos y su índice, then siguen siendo seis, con los mismos números, anclas y orden, y cada `href` apunta a un `id` existente. La tarjeta «Laboratorio» sigue enlazando a `#laboratorio` con «Ver IA en Qurtuba».
- Given la portada, when se cuenta `.status-legend`, then hay una, dentro de `#plataforma` (test existente).
- Given la cabecera y el pie, when se ejecutan sus tests actuales, then pasan sin modificarlos.
- Given «Cómo se construye», when se lee su índice, then tiene cuatro entradas, `#lineas-ia`, `#ciclo`, `#entorno` y `#supervision`, y cada una apunta a un `id` existente cuyo `data-chapter` coincide con su número.

### 6. Sin desbordamiento y teclado (manual, mantenedor)

- Given la portada y «Cómo se construye» a 320, 768 y 1280 px, when se siguen los pasos de «Comprobación manual», then `scrollWidth` no supera `clientWidth` y los accesos del hero se alcanzan y activan con el teclado, con foco visible.

### 7. Gates (comandos)

- Given la rama terminada, when se ejecutan `npm run check`, `npm run build` y `./init.sh`, then los tres acaban en verde.

## Repository Research

### Files Inspected

- `src/app.ts`, `src/app.test.ts`, `src/como-se-construye.ts`, `src/como-se-construye.test.ts`, `src/como-se-construye-main.ts`, `src/site-chrome.ts`, `src/chapter-index.ts`.
- `src/chapter-index.test.ts` y `src/style.css` (parciales): hero, botones, `.chapter--lab`, `.lab-*`, `.notebook-*`, `.build-*` y media queries.
- `DESIGN.md`, `README.md`, `CONTEXT.md`, `docs/development/autonomous-mode.md` y las especificaciones `ia-en-qurtuba`, `como-se-construye-qurtuba` (parcial), `portada-coherencia-estado` (parcial) y `portada-tarjeta-catalogo`.

### Tests actuales que se rompen

Identificados leyendo los tests y buscando sus literales con `grep`; no se han ejecutado contra el cambio.

| Test | Motivo |
|---|---|
| `app`: «presents the territorial purpose and the main access…» | Texto «Explorar Córdoba» |
| `app`: «keeps the hero copy and actions literal» | Lista de dos acciones |
| `app`: «presents the three AI lines…» | `.lab-primary` y `.lab-secondary-card` salen de la portada; sus aserciones pasan a `como-se-construye.test.ts` |
| `app`: «separates available capabilities…» | Título «Cuaderno editorial» |
| `app`: «explains Cuaderno as an editorial memory…» | «No publica automáticamente» y «diario de commits» pasan a la otra página |
| `como-se-construye`: «focuses the page on agentic development…» | Prohíbe «IA aplicada a SIG» e «IA integrada en la plataforma» y fija tres entradas |
| `como-se-construye`: «links from the footer but not from the main navigation» | Fija tres entradas en el índice |

No se rompen los tests de los seis capítulos, la tarjeta «Laboratorio», la leyenda, los estados, la cabecera ni el pie. El pie no enlaza a `#laboratorio` ni a `#cuaderno`.

### Otros hallazgos

- El Issue #113 decidió que «Cómo se construye» solo tratara ciclo, entorno y supervisión. El Issue #242 pide lo contrario, así que ese test se reescribe; no es una regresión.
- Solo hay un artículo del Cuaderno publicado, de demostración. Por eso los enlaces no prometen «artículos».
- `cuaderno/` no existe con `npm run dev`: lo genera `npm run build`. La comprobación manual usa `npm run preview`.
- No hay comando E2E. Vitest (jsdom) cubre el contenido y el navegador, la maquetación.

## Expected File Changes

- `src/app.ts` — modificar; hero, capítulos 03 y 05, introducción de «Modelo» y textos de dos tarjetas.
- `src/como-se-construye.ts` — modificar; apartado `#lineas-ia`, índice y numeración.
- `src/style.css` — modificar; añadir `.outline-link`, `.chapter-summary` (separación y enlace de 44 px de alto mínimo) y `.lab-secondary-grid > .lab-note { grid-column: 1 / -1; }`; retirar `.notebook-grid`, `.notebook-card` y `.lab-primary__content .text-link`, que quedan sin uso.
- `src/app.test.ts`, `src/como-se-construye.test.ts` — modificar; tests de la tabla y escenarios 1 a 5.
- `DESIGN.md`, `README.md`, `CONTEXT.md` — modificar; ver el apartado de documentación.
- `feature_list.json`, `PROGRESS.md` — modificar al cerrar, según el procedimiento.

## Visual Design Impact

- UI: sí. Fuente: `DESIGN.md`. No hace falta un artefacto de diseño nuevo.
- Superficies: hero y capítulos 02 a 05 de la portada; índice y primer apartado de «Cómo se construye».
- El burdeos aparece ahora también en «Cómo se construye», para el mismo contenido.

## Durable Documentation Impact

- `DESIGN.md`: actualizar «Portada editorial»: accesos del hero (punto 2), resumen de IA (6) y del Cuaderno (8), y la regla del burdeos, que incluye el apartado `#lineas-ia`.
- `README.md`: actualizar «La landing presenta esta jerarquía…»: la detalla «Cómo se construye».
- `CONTEXT.md`: en «Laboratorio», las tres líneas se distinguen en «Cómo se construye Qurtuba», no en el apartado de la portada.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`, ADR: no necesarios; no cambian límites, reglas ni procedimiento.
- Especificaciones anteriores: no se modifican. Esta prevalece sobre `ia-en-qurtuba` y `como-se-construye-qurtuba` en el reparto de contenido, sobre `portada-coherencia-estado` en los botones del hero y sobre `portada-tarjeta-catalogo` en el título de la segunda tarjeta.

## Implementation Tasks

- [ ] Ejecutar `./init.sh` para confirmar la base.
- [ ] Actualizar los tests de la tabla y añadir los de los escenarios 1 a 5; comprobar que fallan.
- [ ] Añadir `#lineas-ia` en `src/como-se-construye.ts` con los textos copiados de `src/app.ts`, y renumerar.
- [ ] Cambiar el hero, los capítulos 03 y 05 y las menciones restantes en `src/app.ts`.
- [ ] Ajustar `src/style.css`; confirmar con `grep` en `src/` y `scripts/` que las clases retiradas no se usan.
- [ ] Actualizar `DESIGN.md`, `README.md` y `CONTEXT.md`.
- [ ] Ejecutar los gates y registrar la evidencia en `feature_list.json` y `PROGRESS.md`.
- [ ] Copiar en la PR la comprobación manual y los puntos abiertos.

## Verification Plan

- `npm run check`: lint, formato, tipos y tests en verde.
- `npm run build`: compila y genera el Cuaderno sin errores.
- `./init.sh`: completo en verde. No arranca servidores.

### Comprobación manual (mantenedor, se describe en la PR)

1. Ejecutar `npm run build` y `npm run preview`, y abrir la dirección que muestra (por defecto, `http://localhost:4173/`).
2. En las herramientas de desarrollo, activar el modo de dispositivo y fijar el ancho en 320, 768 y 1280 px.
3. En cada ancho, en la portada y en `como-se-construye.html`, ejecutar en la consola `document.documentElement.scrollWidth <= document.documentElement.clientWidth`. Debe devolver `true`.
4. Mirar el hero: a 320 px los enlaces ocupan varias filas sin cortarse; a 768 y 1280 px están en una. «Explorador» es el único relleno y «Cómo se organiza» no parece un botón.
5. Mirar los capítulos 03 y 05: un párrafo y un enlace cada uno, sin huecos extraños. En «Cómo se construye», revisar el apartado burdeos y la nota del Cuaderno a todo el ancho.
6. Con el tabulador, desde el enlace «gemelo digital urbano» del hero: el foco pasa por Explorador, Gemelo urbano, Cuaderno y Cómo se organiza, siempre visible. Pulsar Intro en cada uno: abre su destino.
7. Pulsar las seis entradas del índice de la portada y las cuatro de «Cómo se construye»: cada una lleva a su apartado. En la portada, la franja se vuelve burdeos sobre «IA en Qurtuba».

## Riesgos

- **Recuento sin margen.** Quedan exactamente 4 menciones; cualquier texto futuro con «Cuaderno» en la portada romperá el test.
- **«Cómo se construye» crece** y el ciclo de trabajo baja una pantalla. Ver PA-4.

## Preguntas abiertas

Todas tienen un valor propuesto, ya incorporado al contrato, que se puede cambiar en la revisión.

- **PA-1. Botones del hero.** Propuesta: sustituir «Explorar Córdoba» y conservar «Cómo se organiza». Alternativa: retirar también «Cómo se organiza», cuyo destino ya está en el índice, y dejar solo tres enlaces.
- **PA-2. Texto de los accesos.** Propuesta: solo el nombre, igual que en la cabecera. Alternativa: añadir una frase a cada uno, con más altura en móvil.
- **PA-3. Qué cuenta como «texto de la portada».** Propuesta: `<main>`, sin cabecera ni pie. Contando la página completa habría 6. Llegar a 4 obligaría a quitar «Cuaderno» de dos sitios más, entre ellos el nombre del ámbito, el índice o la cabecera y el pie comunes.
- **PA-4. Ubicación del detalle.** El Issue fija la página, no el lugar. Propuesta: primer apartado. Alternativa: tercero, antes de Supervisión, con el burdeos pegado al cierre oscuro.
- **PA-5. Qué mención pierde el nombre.** Propuesta: la tarjeta de capacidad pasa a «Sección editorial» y el capítulo 05 conserva «Cuaderno», para que quien llega desde el índice reconozca dónde está. Alternativa: al revés.
- **PA-6. Vista aérea 3D.** El Issue habla de «tres aplicaciones» y escribe «Cuaderno/Vista aérea», pero su condición 1 pide `cuaderno/`. Propuesta: seguir la condición. La Vista aérea 3D sigue en la cabecera, en «Capacidades» y en el pie.

## Paradas

Hay que parar si cumplir el límite de menciones obliga a tocar la cabecera, el pie o el nombre del ámbito, o si algún cambio afecta a las aplicaciones o al Cuaderno generado.

## Evidence To Capture

- Resultado de `npm run check` (con el número de tests), `npm run build` y `./init.sh`.
- Número de menciones de «Cuaderno» en `<main>` antes y después.
- Medidas a 320, 768 y 1280 px, si el implementador puede tomarlas; si no, se indica en la PR que quedan pendientes del mantenedor.

## Validator Checklist

- [ ] Los siete criterios del Issue se cumplen y tienen evidencia, o su comprobación manual está descrita en la PR.
- [ ] `h1` y `hero-copy` sin cambios; un solo enlace al visor en el hero.
- [ ] Todo el texto retirado del bloque IA está en `#lineas-ia`, literal y con test.
- [ ] El recuento se hace sobre `<main>` y no se esquiva con atributos.
- [ ] Cabecera, pie, estados, orden de capítulos y anclas de la portada sin cambios.
- [ ] Las aserciones retiradas de `app.test.ts` sobre las líneas de IA y el criterio editorial siguen vivas en `como-se-construye.test.ts`.
- [ ] Sin CSS huérfano nuevo.
- [ ] `DESIGN.md`, `README.md`, `CONTEXT.md`, `feature_list.json` y `PROGRESS.md` actualizados.
- [ ] PA-1 a PA-6 declaradas en la PR.
