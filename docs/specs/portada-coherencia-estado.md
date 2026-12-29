# Feature Implementation Spec: Coherencia de la portada con el estado actual del proyecto

## Source Feature

- `id`: portada-coherencia-estado
- `area`: publicacion
- `depends_on`: ninguna
- `status`: not_started (al redactar la especificación, 2026-12-28)
- `source`: `feature_list.json`, Issue #235 (modo autónomo; alcance aprobado con `status: approved-for-implementation`)
- Nivel: L1. Se apoya en ADR 0010 (identidad visual) y ADR 0012 (tres aplicaciones); no los modifica.

## Goal

La portada declara el estado real del catálogo, de las tres aplicaciones y de lo que falta, con tres estados únicos y una leyenda, sin contradicciones ni referencias a un visor único. La cabecera compartida da acceso directo a las tres aplicaciones. Los estados se definen una sola vez en `src/app.ts`.

## Non-Goals

- Cambiar el párrafo `hero-copy` o los dos botones del hero. El `h1` quedó fuera de alcance en el Issue, pero el mantenedor lo cambió el 2026-12-28, tras la validación independiente, a «Comprender Córdoba a través de sus (geo)datos.»; es el único cambio en el hero, además de su línea de estado.
- Capturas, imágenes, galería, cifras o contadores (a mano o generados).
- Prerenderizado, `og:*`, `canonical` o contenido sin JavaScript. `index.html` no cambia, salvo el `<title>`, que el mantenedor pasó a «Qurtuba GeoHub — Comprender Córdoba a través de sus (geo)datos» (#239).
- Reordenar capítulos, mover «Capacidades», quitar el índice de capítulos o reducir «IA en Qurtuba» y «Principios».
- Cambios en Cuaderno, Origen o «Cómo se construye» más allá de la cabecera compartida; cambios en `ficha.html` (tiene cabecera propia).
- Cambios en las aplicaciones, `src/viewer-apps.ts`, el catálogo o sus datos. No se mencionan funciones no integradas en la portada, según el Issue.
- Menú desplegable u otro patrón nuevo de navegación; enlace nuevo en la tarjeta «Datos».
- Auditoría de contraste o accesibilidad, más allá de no empeorar lo existente.
- Dependencias, ADR, workflows, hooks o reglas de verificación.

## Enmiendas del mantenedor posteriores a la validación (2026-12-28)

El mantenedor pidió tres cambios después de la validación independiente (veredicto `accept` sobre el alcance anterior). Prevalecen sobre el texto original de esta especificación y del Issue #235:

1. Titular del hero: «Comprender Córdoba a través de sus (geo)datos.»
2. Se elimina la línea de estado del hero («Disponible: aplicaciones, catálogo y Cuaderno»). La clave `catalogo` deja de existir en `ESTADO_ELEMENTOS` porque nada la consume. La disponibilidad del catálogo se declara en la tarjeta del ámbito «Datos». Sustituye a la condición 1 del Issue («la línea de estado del hero menciona el catálogo como disponible»).
3. Primera frase del párrafo de «El proyecto»: «Qurtuba GeoHub reúne información geoespacial sobre la ciudad de Córdoba (España) para facilitar su consulta, comparación y reutilización.» La segunda frase pasa a «El proyecto conecta datos abiertos publicados por entidades públicas, representación cartográfica, análisis territorial y experimentación tecnológica.» El resto del párrafo no cambia.

Estas enmiendas no han pasado por la validación independiente.

## Job Story

Cuando llego a la portada, quiero ver qué puedo usar hoy y qué falta, y abrir la aplicación que necesito desde el menú, para no encontrar como pendiente algo que ya está publicado.

## Users And Permissions

- Visitante anónimo: lee y navega. Sin cuentas ni almacenamiento.

## Contrato de contenido

### Estados y leyenda

| Etiqueta antigua | Etiqueta nueva |
|---|---|
| Disponible | Disponible |
| En evolución | En desarrollo |
| En preparación | En desarrollo |
| Propuesto | Planificado |

La lista de pendientes no tiene hoy estado por elemento, así que esta tabla no la resuelve; ver PA-1.

Leyenda, una sola vez, en `#plataforma`, entre la introducción y `.scope-grid`, como `<dl class="status-legend">`:

- **Disponible**: publicado y utilizable ahora.
- **En desarrollo**: en construcción; una parte puede estar ya publicada.
- **Planificado**: previsto, todavía no disponible.

### Constante única

En `src/app.ts`, exportada para el test:

```ts
export const SIGNIFICADO_ESTADOS = {
  Disponible: "publicado y utilizable ahora.",
  "En desarrollo": "en construcción; una parte puede estar ya publicada.",
  Planificado: "previsto, todavía no disponible.",
} as const;

type Estado = keyof typeof SIGNIFICADO_ESTADOS;

export const ESTADO_ELEMENTOS = {
  explorar: "Disponible",
  cuaderno: "Disponible",
  datos: "En desarrollo",
  laboratorio: "En desarrollo",
  buscador: "En desarrollo",
  analizar: "Planificado",
  observatorio: "Planificado",
  iot: "Planificado",
} as const satisfies Record<string, Estado>;
```

| Consumidor | Claves |
|---|---|
| Ámbitos | `datos`, `explorar`, `analizar`, `laboratorio`, `cuaderno` (el `id` del ámbito es la clave) |
| Tarjetas de «Capacidades actuales» | `buscador`, `cuaderno` |
| Lista de pendientes | `observatorio`, `iot`, `analizar` |
| Leyenda | `SIGNIFICADO_ESTADOS` |

`AMBITOS` pierde el campo `estado`. Ningún consumidor escribe una etiqueta a mano. Las `.app-card` siguen mostrando «Disponible» porque `getAplicacionesDisponibles()` ya filtra por el estado del registro; `viewer-apps.ts` no cambia. La clase de color «available» se aplica solo a `Disponible`, como hoy.

### Textos finales

| Pieza | Texto |
|---|---|
| Línea de estado del hero | Eliminada (enmienda del mantenedor) |
| «El proyecto», primer párrafo, primera frase | `Qurtuba GeoHub reúne información geoespacial sobre la ciudad de Córdoba (España) para facilitar su consulta, comparación y reutilización.` (enmienda del mantenedor; la segunda frase añade «publicados por entidades públicas» tras «datos abiertos»; el resto del párrafo no cambia) |
| Ámbito Datos | `Catálogo de datos abiertos, ya disponible, con la fuente, la procedencia y la licencia de cada conjunto; y observatorio, con estadísticas y calidad de los datos, todavía pendiente.` |
| Enlace del ámbito Laboratorio (`#laboratorio`) | `Ver IA en Qurtuba` |
| «El proyecto», segundo párrafo | `Un gemelo digital urbano requiere datos de calidad, metadatos de procedencia, […]` (el resto no cambia) |
| Introducción de «Capacidades actuales» | `Aquí encuentras las capacidades que ya puedes usar, las aplicaciones publicadas y lo que todavía falta.` |
| Enlace de «Buscador y geolocalizador» (`./visor.html`) | `Probar en el Explorador` |
| Nota «Áreas demostrativas» | `El Explorador trabaja con el ámbito municipal. El Gemelo urbano cubre los tres ámbitos LOD1 vigentes: Distrito Noroeste, Santa Cruz y Pol. Ind. Las Quemadas. La Vista aérea 3D se limita a la zona cubierta por la malla PNOA del IGN. La delimitación de las áreas demostrativas sigue pendiente.` |
| Título de la lista de pendientes | `Todavía pendiente` |
| Lista de pendientes | `Observatorio de datos abiertos.` · `Información IoT y otras capas temáticas.` · `Indicadores y análisis territorial.` Cada elemento muestra su estado en un `<span class="pending-status">` |

- El hero ya no tiene línea de estado (enmienda del mantenedor); `.hero-status` sigue existiendo para Origen y «Cómo se construye».
- «Un flujo editorial en evolución» (tarjeta del capítulo Cuaderno) es prosa, no una etiqueta de estado, y no cambia. Tampoco cambian el pie ni «Iniciativa abierta en desarrollo».
- La tarjeta del ámbito Explorar y la introducción de «Cada aplicación, para una tarea» no cambian.

### Cabecera compartida

Orden, con `${base}` delante de cada ruta:

| # | Texto | Destino | `aria-current="page"` |
|---|---|---|---|
| 1 | Proyecto | `projectHref` | no |
| 2 | Explorador | `visor.html` | no |
| 3 | Gemelo urbano | `gemelo.html` | no |
| 4 | Vista aérea 3D | `vista-aerea-3d.html` | no |
| 5 | Catálogo | `catalogo.html` | en catálogo |
| 6 | Cuaderno | `cuaderno/` | en Cuaderno, artículos y etiquetas |
| 7 | Origen | `origen.html` | en origen |

La usan la portada, `catalogo.ts`, `origen.ts`, `como-se-construye.ts` y `scripts/cuaderno.mjs`. La portada y «Cómo se construye» siguen sin `aria-current` en el menú. Las aplicaciones usan otra cabecera, así que `SiteSection` no crece.

| Ancho | Comportamiento |
|---|---|
| 1280 px | Marca, menú e indicador de estado en una fila |
| 768 px | Marca e indicador arriba; menú debajo, a todo el ancho y en una fila |
| 320 px | Marca arriba, indicador oculto (como hoy); menú debajo, en varias filas |

En todos: sin desbordamiento horizontal, las siete entradas visibles y con al menos 44 px de alto.

### Maquetación de tarjetas

- `.app-card`, por encima de 700 px: columna 1 con etiqueta, título y texto apilados y alineados a la izquierda; columna 2 con las acciones. Áreas `"meta actions" "title actions" "copy actions"`, columnas `minmax(0, 1fr) auto`. `.app-card__head` pasa a fila con `flex-wrap`, de modo que «Aplicación» y «Disponible» quedan en la misma línea sobre el título. A 700 px o menos se mantiene el apilado actual.
- `.capability-card:first-child` da hoy a la tarjeta combinada un formato destacado con el rótulo decorativo «2D / 3D». Al eliminarla, el buscador lo heredaría. Se retiran esas reglas y las dos tarjetas restantes comparten el formato normal.

## Acceptance Scenarios

Los números son los de las condiciones del Issue. «app» es `src/app.test.ts`; «chrome» es `src/site-chrome.test.ts` (nuevo).

1. **Catálogo disponible** (Vitest, app). Given la portada renderizada, when se busca `.hero-status`, then no existe (enmienda del mantenedor); el texto de la portada no contiene «Catálogo en preparación» y la tarjeta Datos no contiene «En preparación».
2. **Vocabulario único** (Vitest, app). Given la portada, when se leen `.scope-status`, `.card-status`, `.pending-status` y los `dt` de la leyenda, then todos pertenecen a {Disponible, En desarrollo, Planificado}; el texto no contiene «Propuesto», «En evolución» ni «En preparación» (distinguiendo mayúsculas); hay exactamente una `.status-legend`, dentro de `#plataforma`, con los tres estados.
3. **Una sola fuente** (Vitest, app). Given `ESTADO_ELEMENTOS`, when se compara con lo renderizado, then cada ámbito, tarjeta y pendiente muestra el valor de su clave, y Analizar tiene el mismo estado en su ámbito y en la lista de pendientes.
4. **Pendientes** (Vitest, app). Given `.pending-note`, when se lee, then contiene «Observatorio de datos abiertos» y no contiene «IA en producción» ni «Catálogo y observatorio».
5. **Laboratorio** (Vitest, app). Given la tarjeta Laboratorio, when se lee su enlace, then el `href` es `#laboratorio` y el texto contiene «IA en Qurtuba».
6. **Sin «el visor»** (Vitest, app). Given el texto de la portada en minúsculas, when se busca, then no aparecen «el visor», «visor único» ni «probar en el visor».
7. **Sin tarjeta combinada** (Vitest, app). Given `#capacidades`, when se leen los títulos de `.capability-card`, then son «Buscador y geolocalizador» y «Cuaderno editorial»; hay una `.app-card` por cada elemento de `getAplicacionesDisponibles()`, con su nombre y su entrada.
8. **Cabecera** (Vitest, chrome, y `scripts/cuaderno.test.ts`). Given `renderSiteHeader` con base `./` y `/qurtuba-geohub/`, when se leen los enlaces, then los siete textos y destinos coinciden, en orden, con la tabla; los tres nombres y entradas de aplicación coinciden con `viewer-apps.ts`; `aria-current` aparece solo en la sección indicada. Los tests actuales de `aria-current` (catálogo, origen, Cuaderno) siguen en verde y el del Cuaderno comprueba además `gemelo.html` y `vista-aerea-3d.html` con `basePath`.
9. **Frases corregidas** (Vitest, app). Given la portada, when se leen `#proyecto` y la introducción de `#capacidades`, then contienen «Un gemelo digital urbano requiere» y «Aquí encuentras las capacidades que ya puedes usar».
10. **Hero intacto** (Vitest, app). Given el hero, when se lee, then son literales el `h1` («Comprender Córdoba a través de sus (geo)datos.», titular fijado por el mantenedor el 2026-12-28), el texto completo normalizado de `.hero-copy` y los dos botones: «Explorar Córdoba» → `./visor.html` y «Cómo se organiza» → `#plataforma`.
11. **Áreas demostrativas** (Vitest, app). Given `.areas-note`, when se lee, then contiene «Santa Cruz», «Las Quemadas», «Vista aérea 3D» y «sigue pendiente», y no contiene «barrios concretos».
12. **Anchos** (manual). Given la portada en `http://localhost:5173/` (`npm run dev`), when el mantenedor la abre a 320, 768 y 1280 px con las herramientas del navegador, then la cabecera se comporta como en su tabla, `document.documentElement.scrollWidth` no supera `clientWidth`, y etiqueta y título de cada tarjeta de aplicación comparten borde izquierdo.
13. **Enlaces** (manual). Given la portada con la consola abierta, when se pulsa cada enlace de la cabecera y «Abrir …» de cada tarjeta, then se abren el Explorador, el Gemelo urbano, la Vista aérea 3D y el catálogo sin errores de consola propios (un fallo de un servicio externo no cuenta). El Cuaderno solo existe tras compilar: `SITE_URL=http://localhost:4173/ npm run build`, `npm run preview` y abrir `http://localhost:4173/cuaderno/` y un artículo. Después hay que repetir `npm run build` sin `SITE_URL`.

## Repository Research

### Files Inspected

- `src/app.ts`, `src/app.test.ts` — textos, estados y tests que los fijan.
- `src/site-chrome.ts`, `src/footer.ts` (solo reexporta el pie) — cabecera y pie compartidos; no existe test propio.
- `src/catalogo.ts`, `src/origen.ts`, `src/como-se-construye.ts`, `src/ficha.ts` y las aserciones de cabecera de sus tests.
- `src/viewer-apps.ts` — registro de aplicaciones. `public/data/lod1/ambitos.json` — nombres de los tres ámbitos.
- `src/style.css` — reglas de cabecera, tarjetas, estados y notas.
- `scripts/cuaderno.mjs`, `scripts/cuaderno.test.ts`, `index.html`, `package.json`, `init.sh`.
- `AGENTS.md`, `CONTEXT.md`, `DESIGN.md`, `README.md`, ADR 0010 y 0012, `change-planning.md`, `autonomous-mode.md`; `PROGRESS.md` solo en parte.

### Hallazgos

- `scripts/cuaderno.mjs` importa `src/site-chrome.ts` directamente con Node. Importar así `viewer-apps.ts` falla con `ERR_MODULE_NOT_FOUND` (sus imports no llevan extensión). Por eso los nombres de la cabecera se escriben en `site-chrome.ts` y un test los contrasta con el registro. Vitest no detectaría el error; `npm run build` sí.
- Medición en Chrome headless de una maqueta con siete entradas y el CSS actual: no hay desbordamiento entre 320 y 1280 px, pero entre 701 y 1024 px la marca y el indicador se parten en dos líneas. Con el menú en fila propia hasta 1100 px, la marca y el menú quedan en una línea cada uno. A 320 px el menú ocupa tres filas y la cabecera unos 195 px.
- `DESIGN.md` exige que los estados coincidan con la implementación y con `feature_list.json`.

## Technical Approach

Cambio de contenido y CSS sobre el patrón actual (plantillas de texto y tests jsdom), con los tokens existentes y sin colores nuevos. El menú pasa a fila propia con una media query de hasta 1100 px para `.site-header` y `.site-nav`; la regla de 700 px conserva lo demás, incluido ocultar el indicador. Esa media query también alcanza a la cabecera de `ficha.html`, que usa `.site-header`: debe seguir viéndose igual.

## Expected File Changes

- `src/app.ts` — modificar; constante, textos, leyenda, pendientes y retirada de la tarjeta combinada.
- `src/site-chrome.ts` — modificar; siete entradas.
- `src/style.css` — modificar; cabecera, `.app-card`, `.capability-card:first-child` (también en sus media queries), `.status-legend` y `.pending-status`.
- `src/app.test.ts` — modificar; sustituir los textos antiguos y añadir los escenarios.
- `src/site-chrome.test.ts` — crear.
- `scripts/cuaderno.test.ts` — modificar; dos aserciones de cabecera.
- `README.md`, `DESIGN.md` — modificar; ver el apartado de documentación.
- `feature_list.json`, `PROGRESS.md` — modificar al cerrar, según el procedimiento.

## Visual Design Impact

- UI: sí. Fuente: `DESIGN.md`. No hace falta un artefacto de diseño nuevo.
- Afecta al hero (titular y eliminación de la línea de estado), «El proyecto» (primer párrafo), Modelo (leyenda), Capacidades (tarjetas y notas) y la cabecera de todas las páginas que la comparten.
- El estado se transmite siempre con texto, no solo con color. El foco visible y los 44 px táctiles se conservan.

## Durable Documentation Impact

- `ARCHITECTURE.md`, `CONSTRAINTS.md`: no necesarios; no cambian límites ni reglas.
- `AGENTS.md`, `CONTEXT.md`, ADR: no necesarios; no cambian procedimiento, vocabulario ni decisiones.
- `README.md`: actualizar solo la columna «Estado actual» de la tabla de ámbitos, que repite las etiquetas retiradas.
- `DESIGN.md`: actualizar solo la descripción de la cabecera (portada, y Cuaderno y Origen) y nombrar los tres estados.

## Implementation Tasks

- [ ] Ejecutar `./init.sh` para confirmar la base.
- [ ] Añadir las constantes y hacer que ámbitos, tarjetas, pendientes y leyenda las consuman.
- [ ] Aplicar los textos finales y retirar la tarjeta combinada.
- [ ] Actualizar la cabecera compartida.
- [ ] Ajustar el CSS y comprobar 320, 768 y 1280 px, más `ficha.html`.
- [ ] Actualizar los tests existentes, crear `src/site-chrome.test.ts` y ampliar el del Cuaderno.
- [ ] Actualizar `README.md` y `DESIGN.md`.
- [ ] Ejecutar los gates, registrar la evidencia y describir en la PR las comprobaciones 12 y 13.

## Verification Plan

- `npm run check`: lint, formato, tipos y tests en verde.
- `npm run build`: compila y genera el Cuaderno con la cabecera nueva; es la única prueba del import directo desde Node.
- `./init.sh`: completo en verde. No arranca servidores.
- Comprobaciones manuales 12 y 13. No hay comando E2E en el repositorio; Vitest cubre el contenido y el navegador, la maquetación.

## Riesgos

- **Tests con textos antiguos.** `src/app.test.ts` fija «Tres aplicaciones disponibles», «Catálogo en preparación», los estados antiguos, tres `.capability-card` y dos pendientes retirados. Se sustituyen por los nuevos valores, sin eliminar cobertura.
- **Cabecera en móvil.** Tres filas a 320 px restan altura al hero. Es aceptable según el Issue (sin desbordamiento y entradas alcanzables).
- **Anchos intermedios.** El ajuste depende de las fuentes cargadas; hay que medirlo en la página real y no solo en la maqueta.
- **Desfase futuro.** Los nombres de los ámbitos LOD1 siguen escritos a mano en la nota y habrá que revisarlos si se añade un ámbito.

## Preguntas abiertas

- **PA-1. Estados que el Issue no nombra uno a uno.** El Issue solo fija «Datos: En desarrollo» y el catálogo como disponible. Los demás valores de `ESTADO_ELEMENTOS` son una propuesta derivada, pendiente de confirmar:
  - Laboratorio y Buscador: «En desarrollo», por la tabla de equivalencias. `buscador-geolocalizador-transversal` está `in_progress`.
  - Analizar: «Planificado», por la misma tabla («Propuesto»). Prevalece sobre su aparición en la lista «Todavía en preparación».
  - Observatorio e IoT: «Planificado», por la regla de `DESIGN.md`: `observatorio-catalogo`, `seleccionar-feed-iot`, `instantaneas-iot` e `indicador-iot-visor` están `not_started`. La alternativa es «En desarrollo», si se aplica la equivalencia de «En preparación».

  Quien coordina decide si esta derivación basta para seguir y confirmarla en la revisión de la PR, o si es una parada. Cambiar un valor afecta a una línea de la constante.

  **Resolución (coordinador de la factoría, 2026-12-28):** no es una parada. El Issue fija la equivalencia de etiquetas («En evolución» y «En preparación» pasan a «En desarrollo»; «Propuesto», a «Planificado») y `DESIGN.md` exige que los estados coincidan con `feature_list.json`; con ambas reglas, la derivación de arriba queda determinada y es la opción que no sobrestima lo publicado. Se implementa tal cual y se declara en «Decisiones tomadas sin consultarte» de la PR para que el mantenedor la confirme o la cambie (una línea de `ESTADO_ELEMENTOS`).

## Paradas

No se ha encontrado ninguna parada segura; PA-1 lo sería si la derivación no se considera suficiente. El alcance no exige ADR, dependencias ni tocar 3D, CRS, mediciones o datos, y las 13 condiciones son verificables. Hay que parar si durante la implementación:

- la cabecera no cabe a 320 px sin un patrón de navegación nuevo;
- algún texto obliga a cambiar `viewer-apps.ts`, una aplicación, el catálogo o sus datos.

## Evidence To Capture

- Resultado de `npm run check`, `npm run build` y `./init.sh`.
- Medidas o capturas a 320, 768 y 1280 px de cabecera y tarjetas.
- Resultado de la apertura de enlaces y de la consola.

## Validator Checklist

- [ ] Los 13 escenarios se cumplen y tienen evidencia.
- [ ] No quedan etiquetas de estado escritas a mano fuera de la constante, salvo la de `.app-card`, que depende del registro.
- [ ] Hero intacto salvo el titular y la ausencia de la línea de estado (enmiendas del mantenedor); seis capítulos en el mismo orden.
- [ ] Sin cifras de edificios, recursos o conjuntos, ni menciones a funciones excluidas.
- [ ] `ficha.html`, Origen, Cuaderno y «Cómo se construye» solo cambian por la cabecera compartida.
- [ ] `README.md`, `DESIGN.md`, `feature_list.json` y `PROGRESS.md` actualizados.
- [ ] PA-1 resuelta por el coordinador según su resolución y declarada en la PR para confirmación del mantenedor.
