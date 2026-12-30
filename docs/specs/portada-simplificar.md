# Feature Implementation Spec: Simplificar la portada y el pie

## Source Feature

- `id`: portada-simplificar
- `area`: publicacion
- `depends_on`: ninguna. Se parte de `master` (`d1c0e17`), sin la PR #251
- `status`: not_started (al redactar la especificación, 2026-12-29)
- `source`: `feature_list.json`, Issue #253 (`status: approved-for-implementation`)
- Nivel: L1. Sin ADR ni dependencias.

## Goal

La portada es más corta y no repite información. Desaparecen la leyenda y los distintivos de estado del capítulo 02, la tarjeta del buscador y el subcapítulo «Estado del proyecto». Los términos técnicos que quedan se explican entre paréntesis, el capítulo 06 pasa a ser un gráfico y la columna «Proyecto» del pie ya no lleva a GitHub.

## Non-Goals

Exclusiones del Issue:

- Imágenes o capturas de las aplicaciones.
- Cambios en la columna «Recursos» del pie.
- Cambios en las aplicaciones, el Cuaderno, el catálogo o sus datos.
- Dependencias o librerías de gráficos.
- ADR o cambios de verificación.
- Reordenar capítulos.

Tampoco entran: glosario, enlaces a definiciones o `aria-label` de la rama `feat/243-jerga-glosario`; cambios en el `h1`, `hero-copy`, los accesos del hero o la cabecera; y explicar términos que el Issue no enumera (LOD1, PNOA, IoT, SIG).

## Job Story

Cuando llego a la portada, quiero ver qué puedo hacer sin leer listas de estados ni textos repetidos, para decidir rápido qué abrir.

## Users And Permissions

- Visitante anónimo: lee y navega. Sin cuentas ni almacenamiento.

## Contrato de contenido

### 1. Capítulo 02, «Modelo»

- Se eliminan `.status-legend` y el distintivo `.scope-status` de las cinco tarjetas. Cada tarjeta conserva número, título, descripción y enlace, si lo tenía.
- La introducción pierde la frase «Los estados indican la situación real de cada ámbito.» y queda así: `Estos ámbitos organizan la plataforma sin exigir que todas las capacidades estén disponibles a la vez.`
- `.scope-card-top` solo separaba número y distintivo. Se elimina, y `.card-number` queda como hijo directo de la tarjeta.

Las descripciones no cambian, salvo el paréntesis de «en planta» (apartado 4).

### 2. Capítulo 04, «Capacidades»

- Se elimina la tarjeta «Buscador y geolocalizador». Quedan dos, en este orden: «Sección editorial» y «Catálogo de datos», cada una con su estado.
- `.capability-grid` pasa de tres a dos columnas para no dejar un hueco.
- La introducción queda así: `Aquí encuentras las capacidades que ya puedes usar y las aplicaciones publicadas.` Hoy termina con «y lo que todavía falta», que dejaría de ser cierto.
- El bloque «Cada aplicación, para una tarea» no cambia.

### 3. «Estado del proyecto»

Se elimina la sección completa (`aria-labelledby="estado-title"`), con «Áreas demostrativas» y «Todavía pendiente». **No se añade ningún texto que la sustituya**, porque la cobertura ya está publicada:

| Dato de la nota | Dónde queda |
|---|---|
| Explorador, ámbito municipal | Ficha del Explorador, «Alcance» |
| Gemelo urbano, Noroeste, Santa Cruz y Las Quemadas | Introducción de «Cada aplicación» en la portada, y ficha |
| Vista aérea 3D, limitada a la malla del IGN | Su tarjeta en la portada («zona de cobertura limitada»), y ficha |
| Delimitación de las áreas demostrativas pendiente | Solo en la documentación del repositorio |

### 4. Términos técnicos

Textos literales de `72d7479`:

| Término | Texto en la portada | Lugar |
|---|---|---|
| Metadatos de procedencia | `metadatos de procedencia (su origen, fecha y licencia)` | Capítulo 01 |
| Interoperabilidad | `interoperabilidad (que distintos sistemas puedan compartirlos)` | Capítulo 01 |
| En planta | `medir en planta (distancias y superficies sobre el mapa)` | Tarjeta «Explorar» |
| GeoJSON | `descargar en GeoJSON (un formato abierto de datos geográficos)` | Tarjeta «Catálogo de datos» |
| CartoCiudad | No aparece: su única mención estaba en la tarjeta del buscador | — |
| CRS | No aparece: su única mención estaba en el principio «Trazabilidad» | — |

Se explica la primera aparición de cada término en el orden de lectura. Las posteriores («mide en planta» en la tarjeta del Explorador, que sale de `src/viewer-apps.ts`, e «Interoperabilidad» en el capítulo 06) no se tocan. No se añade texto nuevo solo para colocar los paréntesis de CartoCiudad o de «sistema de coordenadas» (PA-3).

### 5. Capítulo 06, «Principios»

Se conservan `id="principios"`, `data-chapter="06"`, `chapter--dark`, el antetítulo «Cómo se trabaja», el `h2` «Apertura, interoperabilidad y trazabilidad.» y la entrada del índice. Se eliminan `PRINCIPIOS`, `renderPrincipios` y las cuatro `.principle-card`.

Dentro de `.chapter-grid--principles` quedan dos bloques:

- `div.chapter-summary` con el `h2` y `p.chapter-deck`: `Cuatro criterios para publicar, documentar y validar la información.`
- El gráfico, un SVG en línea: «Dato» en el centro, unido a cuatro recuadros con el nombre de cada criterio. Son los cuatro principios actuales, con dos nombres abreviados: «Apertura y reutilización» pasa a «Apertura» y «Calidad y reproducibilidad», a «Calidad».

```html
<svg class="principles-graphic" viewBox="0 0 360 260" role="img" focusable="false"
  aria-labelledby="principios-grafico-title" aria-describedby="principios-grafico-desc">
  <title id="principios-grafico-title">Criterios en torno al dato</title>
  <desc id="principios-grafico-desc">El dato, en el centro, unido a cuatro criterios: apertura, interoperabilidad, trazabilidad y calidad.</desc>
  <path class="principles-graphic__shape" d="M90 58 150 108M270 58 210 108M90 202 150 152M270 202 210 152"/>
  <circle class="principles-graphic__shape principles-graphic__core" cx="180" cy="130" r="38"/>
  <rect class="principles-graphic__shape" x="2" y="10" width="168" height="48" rx="8"/>
  <rect class="principles-graphic__shape" x="190" y="10" width="168" height="48" rx="8"/>
  <rect class="principles-graphic__shape" x="2" y="202" width="168" height="48" rx="8"/>
  <rect class="principles-graphic__shape" x="190" y="202" width="168" height="48" rx="8"/>
  <text class="principles-graphic__label" x="180" y="136">Dato</text>
  <text class="principles-graphic__label" x="86" y="40">Apertura</text>
  <text class="principles-graphic__label" x="274" y="40">Interoperabilidad</text>
  <text class="principles-graphic__label" x="86" y="232">Trazabilidad</text>
  <text class="principles-graphic__label" x="274" y="232">Calidad</text>
</svg>
```

```css
.principles-graphic { display: block; width: 100%; max-width: 30rem; height: auto; color: var(--green-200); }
.principles-graphic__shape { fill: none; stroke: currentColor; stroke-width: 1.5; }
.principles-graphic__core { stroke-width: 3; }
.principles-graphic__label { fill: currentColor; font-family: var(--font-ui); font-size: 16px; font-weight: 600; text-anchor: middle; }
```

- Color: `--green-200` sobre `--green-900`, contraste calculado de 9,7:1. Sin colores literales en el SVG ni tokens nuevos.
- Tamaño: la rejilla actual ya pasa a una columna hasta 900 px, así que no hacen falta media queries.
- Sin animación, enlaces ni elementos que reciban el foco.

**Medida del texto.** Se cuenta la longitud del `textContent` de `#principios`, con los espacios normalizados (la función `text()` de `app.test.ts`). Incluye `<title>`, `<desc>` y los rótulos del SVG, para que el texto no se traslade al gráfico. Hoy son **675** caracteres; el máximo es 337 y el contrato da unos 310.

### 6. Pie

Se eliminan «Visión» y «Repositorio» de `src/site-chrome.ts`. La columna «Proyecto» queda con «Origen» y «Cómo se construye Qurtuba». «Recursos» sigue igual, también con sus enlaces a GitHub.

`src/site-links.ts` no cambia. `REPOSITORIO_URL` sigue en uso en «Recursos» y en `src/como-se-construye.ts`; `VISION_URL`, en `src/origen.ts`. Solo se retira `VISION_URL` del import de `site-chrome.ts`. La visión del proyecto sigue enlazada desde Origen.

### 7. Código que queda sin uso

| Elemento de `src/app.ts` | Decisión |
|---|---|
| `SIGNIFICADO_ESTADOS`, `renderLeyenda`, `renderPendientes` | Se eliminan |
| `type Estado` | Se escribe como `"Disponible" \| "En desarrollo" \| "Planificado"`: mantiene cerrado el vocabulario de #235 |
| `ESTADO_ELEMENTOS` | Conserva solo `cuaderno` y `catalogo`. Se eliminan `buscador`, `explorar`, `datos`, `laboratorio`, `analizar`, `observatorio` e `iot`, que nadie leería |
| `estadoTarjeta` | Se conserva: la usan las dos tarjetas de «Capacidades» |

CSS que se elimina de `src/style.css`, incluidas sus reglas en media queries: `.status-legend`, `.scope-status`, `.scope-status-available`, `.scope-card-top`, `.capacity-notes`, `.areas-note`, `.pending-note`, `.pending-status` y `.capability-card:nth-child(3)`.

**No se eliminan** `.principle-grid`, `.principle-card`, `.chapter-grid--principles` ni `.chapter-deck`. `scripts/cuaderno.mjs` usa las cuatro, y Origen y «Cómo se construye», las dos últimas. También siguen en uso `.subchapter*`, `.card-status` y `.card-status-available`.

## Acceptance Scenarios

Los números son los de las condiciones del Issue. Los tests van en `src/app.test.ts`, salvo los indicados.

### 1. Sin estados en el capítulo 02 (Vitest)

- Given la portada, when se buscan `.status-legend`, `.scope-status` y `.card-status` dentro de `#plataforma`, then no hay ninguno, y su texto no contiene «Los estados indican».
- Given las cinco tarjetas de ámbito, when se leen, then conservan títulos, orden, número y enlaces.
- Given `#capacidades`, when se leen los estados de `.capability-card` y `.app-card`, then cada tarjeta tiene uno, las dos primeras lo toman de `ESTADO_ELEMENTOS` y todos pertenecen a los tres permitidos.

### 2. Sin tarjeta del buscador (Vitest)

- Given la portada, when se leen las `.capability-card`, then son dos, «Sección editorial» y «Catálogo de datos», y `<main>` no contiene «Buscador y geolocalizador».
- Given el diff, when se revisa, then no hay cambios en `visor.html`, `src/viewer-*.ts` ni en sus tests.

### 3. Sin «Estado del proyecto» (Vitest y `grep`)

- Given la portada, when se busca, then no existen `#estado-title`, `#areas-title`, `#pendiente-title`, `.capacity-notes`, «Estado del proyecto», «Todavía pendiente», «Áreas demostrativas» ni «lo que todavía falta». La búsqueda distingue mayúsculas: la tarjeta «Datos» dice «todavía pendiente» y se conserva.
- Given la portada, when se lee la cobertura, then `.apps-intro` contiene «Noroeste, Santa Cruz y Las Quemadas» y la tarjeta de la Vista aérea 3D, «zona de cobertura limitada».
- Given `src/` y `scripts/`, when se buscan los elementos eliminados del apartado 7, then no quedan fuera de las aserciones de ausencia de los tests.

### 4. Términos explicados y sin glosario (Vitest)

- Given la portada, when se busca `#glosario`, `[href^="#glosario"]`, `.term-link` y «glosario», then no hay nada.
- Given el texto de `<main>`, when se lee, then contiene los cuatro textos de la tabla del apartado 4, y cada uno coincide con la primera aparición de su término.
- Given el texto de `<main>`, when se busca `/\bCRS\b/` y «CartoCiudad», then no aparecen.

### 5. Gráfico del capítulo 06 (Vitest y manual)

- Given `#principios`, when se inspecciona, then hay un único `svg[role="img"]`; `aria-labelledby` y `aria-describedby` apuntan a un `<title>` y un `<desc>` no vacíos dentro del propio SVG, y `<desc>` nombra los cuatro criterios.
- Given el SVG, when se leen sus `<text>`, then son «Dato», «Apertura», «Interoperabilidad», «Trazabilidad» y «Calidad».
- Given `#principios`, when se buscan `.principle-card`, `.principle-grid` y `h3`, then no hay ninguno.
- Given el texto normalizado de `#principios`, when se mide, then su longitud no supera la mitad de 675. El test guarda 675 en una constante con un comentario que explica su origen.
- Given 320, 768 y 1280 px, when el mantenedor sigue la comprobación manual, then todos los rótulos se leen sin cortes ni solapes.

### 6. Pie sin GitHub en «Proyecto» (Vitest)

- Given `renderSiteFooter` con base `./` y `/qurtuba-geohub/` (la del Cuaderno), when se lee la columna «Proyecto» en `src/site-chrome.test.ts`, then sus enlaces son exactamente «Origen» y «Cómo se construye Qurtuba», y ninguno contiene `github.com`.
- Given el mismo pie, when se lee «Recursos», then conserva sus tres enlaces, con textos y destinos actuales.
- Given `scripts/cuaderno.test.ts`, when se ejecuta sin modificarlo, then pasa.

Todas las páginas con pie (portada, catálogo, ficha, Origen, «Cómo se construye» y Cuaderno) usan `renderSiteFooter`; no hay otra copia.

### 7. Restricciones heredadas (Vitest)

- Given la portada, when se cuenta `/Cuaderno/g` en `<main>`, then hay como máximo 4 (test existente). Hoy son 4 y este cambio no quita ni añade ninguna.
- Given el hero, when se ejecutan sus tests actuales sin modificarlos, then pasan: mismo `h1`, `hero-copy` y cuatro enlaces, sin Vista aérea 3D.
- Given los capítulos y el índice, when se ejecuta su test actual sin modificarlo, then siguen siendo seis, con los mismos números, orden y anclas; además, cada `href` del índice apunta a un `id` existente.

### 8. Maquetación y gates

- Given la portada a 320, 768 y 1280 px, when se mide, then `scrollWidth` no supera `clientWidth` (manual).
- Given la rama terminada, when se ejecutan `npm run check`, `npm run build` y `./init.sh`, then los tres acaban en verde.

## Repository Research

### Files Inspected

- `src/app.ts`, `src/app.test.ts`, `src/site-chrome.ts`, `src/site-chrome.test.ts`, `src/site-links.ts`, `src/footer.ts`, `scripts/cuaderno.test.ts`.
- Parciales: `src/style.css`, `src/viewer-apps.ts`, `src/viewer-capabilities.ts`, `src/ficha.ts`, `src/origen.test.ts`, `scripts/cuaderno.mjs`, `DESIGN.md`, `README.md`, `CONTEXT.md`, `docs/project-vision.md`.
- `git diff d1c0e17 origin/feat/243-jerga-glosario -- src/app.ts`.

### Tests actuales que se rompen

Identificados leyendo los tests y buscando sus literales con `grep`; no se han ejecutado contra el cambio. Todos están en `src/app.test.ts`.

| Test | Motivo | Adaptación |
|---|---|---|
| Import de `SIGNIFICADO_ESTADOS` | Deja de existir | Lista literal de los tres estados en el test |
| «explains the five platform scopes with their real state» | `.scope-status` y «Los estados indican…» | Conservar títulos y enlaces; afirmar la ausencia de estados |
| «separates available capabilities from pending work…» | Tres tarjetas, `.areas-note`, `.pending-note` | Dos tarjetas con su estado; ausencia del subcapítulo |
| «presents the data catalogue as the third capability» | Índice `[2]` y frase de GeoJSON | Índice `[1]` y texto con paréntesis |
| «takes the catalogue card status from ESTADO_ELEMENTOS» | Índice `[2]` | Índice `[1]`; se conserva la prueba de cambio de estado |
| «uses a single status vocabulary with one legend» | Leyenda | Conservar el vocabulario cerrado y las etiquetas antiguas prohibidas; exigir cero leyendas |
| «renders every status from the single source» | Estados de ámbitos y pendientes | Comprobar las dos tarjetas de «Capacidades» |
| «describes the demonstration areas by application» | `.areas-note` | Cobertura en `.apps-intro` y en la tarjeta de la Vista aérea 3D |
| «states the principles and the attribution in the footer» | Cuatro `.principle-card` y lista de enlaces | Test del SVG aparte; lista del pie sin las dos URL |

No se rompen los tests del hero, los seis capítulos, los capítulos 03 y 05, las aplicaciones, el recuento de «Cuaderno», `chapter-index`, `origen`, `como-se-construye` ni `cuaderno`.

### Otros hallazgos

- El gráfico se ha probado fuera del repositorio con `src/style.css` y Edge headless, en marcos de 320, 768 y 1280 px: sin desbordamiento en el capítulo, y rótulos de 12,8, 21,3 y 19,1 px. No cargó las fuentes del proyecto, así que no sustituye la comprobación manual.
- El detalle de los cuatro principios sigue en `docs/project-vision.md`, enlazado desde Origen.
- No hay comando E2E. Vitest (jsdom) cubre el contenido y el navegador, la maquetación.

## Expected File Changes

- `src/app.ts` — modificar; apartados 1 a 5 y 7.
- `src/site-chrome.ts` — modificar; dos enlaces y el import.
- `src/style.css` — modificar; retirar lo indicado, `.capability-grid` a dos columnas (una hasta 700 px; sobra su regla de 900 px) y añadir `.principles-graphic*`.
- `src/app.test.ts`, `src/site-chrome.test.ts` — modificar.
- `DESIGN.md`, `CONTEXT.md` — modificar; ver el apartado de documentación.
- `feature_list.json`, `PROGRESS.md` — modificar al cerrar, según el procedimiento.

## Visual Design Impact

- UI: sí. Fuente: `DESIGN.md`. No hace falta un artefacto de diseño nuevo.
- Superficies: capítulos 01, 02, 04 y 06 de la portada, y el pie de todas las páginas que lo usan.

## Durable Documentation Impact

- `DESIGN.md`, «Portada editorial»: punto 5 (ámbitos sin estado), 7 (sin «lo que falta»), 9 (gráfico de cuatro criterios) y 10 (el pie sin enlace directo al repositorio); y la regla de los tres estados, que pasa a aplicarse a «Capacidades» y las aplicaciones, sin leyenda.
- `CONTEXT.md`, «Ámbitos de plataforma»: ya no es cierto que «cada una declara su propio estado de disponibilidad». Propuesta: `la portada no muestra su estado; el estado real de cada feature está en feature_list.json`.
- `README.md`: no necesario. No describe estados, principios de la portada ni el pie.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`, ADR: no necesarios; no cambian límites, reglas ni procedimiento.
- Especificaciones anteriores: no se modifican. Esta prevalece sobre `portada-coherencia-estado` en la leyenda, los estados de los ámbitos y la nota de áreas, y sobre `portada-tarjeta-catalogo` en la posición y el texto de la tarjeta.

## Implementation Tasks

- [ ] Ejecutar `./init.sh` para confirmar la base.
- [ ] Adaptar los tests de la tabla y añadir los de los escenarios 1 a 7; comprobar que fallan.
- [ ] Cambiar los capítulos 01, 02 y 04 en `src/app.ts` y retirar el código sin uso.
- [ ] Sustituir los principios por el SVG.
- [ ] Quitar los dos enlaces del pie en `src/site-chrome.ts`.
- [ ] Ajustar `src/style.css` y confirmar con `grep` en `src/` y `scripts/` que las clases retiradas no se usan.
- [ ] Actualizar `DESIGN.md` y `CONTEXT.md`.
- [ ] Ejecutar los gates y registrar la evidencia en `feature_list.json` y `PROGRESS.md`.
- [ ] Copiar en la PR la comprobación manual y los puntos abiertos.

## Verification Plan

- `npm run check`: lint, formato, tipos y tests en verde.
- `npm run build`: compila y genera el Cuaderno sin errores.
- `./init.sh`: completo en verde. No arranca servidores.

### Comprobación manual (mantenedor, se describe en la PR)

1. Ejecutar `npm run build` y `npm run preview`, y abrir la dirección que muestra (por defecto, `http://localhost:4173/`).
2. En las herramientas de desarrollo, activar el modo de dispositivo y fijar el ancho en 320, 768 y 1280 px.
3. En cada ancho, ejecutar en la consola `document.documentElement.scrollWidth <= document.documentElement.clientWidth`. Debe devolver `true`.
4. Capítulo 02: cinco tarjetas sin distintivos ni huecos extraños arriba. Capítulo 04: dos tarjetas en una fila a 768 y 1280 px, y apiladas a 320 px.
5. Capítulo 06: a 320 y 768 px el gráfico queda debajo del texto; a 1280 px, a su derecha. Los cinco rótulos se leen completos dentro de sus formas.
6. Teclado: recorrer la portada con el tabulador. El foco pasa de «Abrir la sección editorial» (capítulo 05) al pie sin detenerse en el gráfico. Pulsar las seis entradas del índice: cada una lleva a su capítulo.
7. Lector de pantalla (NVDA o Narrador), en el capítulo 06: anuncia un gráfico o imagen llamado «Criterios en torno al dato», con la descripción de los cuatro criterios, y no lee los rótulos sueltos.
8. Pie: en la portada, `catalogo.html`, `ficha.html`, `origen.html`, `como-se-construye.html` y `cuaderno/`, «Proyecto» tiene dos enlaces y «Recursos», tres.

## Riesgos

- **«Analizar» parece disponible.** Sin distintivo, nada en su tarjeta indica que está planificado. Ver PA-2.
- **Recuento sin margen.** Siguen siendo exactamente 4 menciones de «Cuaderno».
- **CSS compartido.** Borrar `.principle-*` rompería el cierre del Cuaderno sin que fallara ningún test.
- **Rama de origen.** `feat/243-jerga-glosario` debe conservarse hasta integrar este Issue.

## Preguntas abiertas

Todas tienen un valor propuesto, ya incorporado al contrato, que se puede cambiar en la revisión.

- **PA-1. Cobertura de las aplicaciones.** Propuesta: no añadir nada; ya está en las tarjetas y las fichas. En la portada deja de decirse que el Explorador trabaja con el ámbito municipal. Alternativa: añadirlo a la introducción de «Cada aplicación».
- **PA-2. Ámbitos sin estado.** Propuesta: no tocar las descripciones, porque el Issue solo pide quitar los distintivos. La introducción sigue avisando de que no todo está disponible a la vez. Alternativa: añadir «, todavía pendiente» al final de la descripción de «Analizar», como ya hace «Datos» con el observatorio.
- **PA-3. CartoCiudad y «sistema de coordenadas».** El Issue pide explicar ambos, pero sus otros cambios eliminan los textos donde estaban. Propuesta: dar la condición 4 por cumplida si no aparecen. Alternativa: mencionarlos en otro texto, lo que añade jerga.
- **PA-4. Vocabulario de estados.** Propuesta: conservar los tres valores en el tipo `Estado`, aunque la portada solo muestre «Disponible». Alternativa: quitar también los estados de «Capacidades», que el Issue pide conservar.
- **PA-5. Gráfico.** Propuesta: «Dato» con cuatro criterios alrededor, sin orden entre ellos. Alternativa: una secuencia de pasos, que daría a entender un proceso que los principios no describen.
- **PA-6. Texto del capítulo 06.** Propuesta: mantener el título y acortar la frase. Salen de la portada las explicaciones de cada principio, incluida «La visualización no sustituye la validación del dato».

## Paradas

Hay que parar si algún cambio obliga a modificar las aplicaciones, el Cuaderno, el catálogo, la columna «Recursos» o `scripts/cuaderno.test.ts`.

## Evidence To Capture

- Resultado de `npm run check` (con el número de tests), `npm run build` y `./init.sh`.
- Longitud del texto de `#principios` antes y después, y menciones de «Cuaderno» en `<main>`.
- Medidas a 320, 768 y 1280 px, si el implementador puede tomarlas; si no, se indica en la PR que quedan pendientes del mantenedor.

## Validator Checklist

- [ ] Las ocho condiciones del Issue se cumplen y tienen evidencia, o su comprobación manual está descrita en la PR.
- [ ] Hero, cabecera, índice, anclas y columna «Recursos» sin cambios.
- [ ] Los estados de «Capacidades» y de las aplicaciones siguen presentes.
- [ ] La medida del capítulo 06 incluye `<title>`, `<desc>` y los rótulos.
- [ ] Sin código ni CSS huérfano de lo retirado; `.principle-*` sigue disponible para el Cuaderno.
- [ ] Los tests adaptados conservan el vocabulario cerrado de estados y la cobertura por aplicación.
- [ ] Nada del glosario de `feat/243-jerga-glosario`, salvo los paréntesis.
- [ ] `DESIGN.md`, `CONTEXT.md`, `feature_list.json` y `PROGRESS.md` actualizados.
- [ ] PA-1 a PA-6 declaradas en la PR.
