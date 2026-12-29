# Feature Implementation Spec: Tarjeta del Catálogo de datos en «Lo que ya puedes hacer»

## Source Feature

- `id`: portada-tarjeta-catalogo
- `area`: publicacion
- `depends_on`: ninguna
- `status`: not_started (al redactar la especificación, 2026-12-29)
- `source`: `feature_list.json`, Issue #241 (modo autónomo; alcance aprobado con `status: approved-for-implementation`)
- Nivel: L1. Sin ADR ni dependencias.

## Goal

Quien llega a la portada descubre el Catálogo de datos en «Lo que ya puedes hacer»: una tarjeta explica en una frase qué es, muestra su estado y enlaza a `catalogo.html`. El estado sale de `ESTADO_ELEMENTOS`, como en las demás tarjetas.

## Non-Goals

Exclusiones del Issue:

- Cambios en el catálogo (`catalogo.html`, `src/catalogo*.ts`) o en sus datos.
- Contadores o cifras de conjuntos o recursos, escritos a mano o generados.
- Reordenar capítulos.
- Tocar el hero o la cabecera.

Tampoco entran, porque el Issue no los pide: cambios en los textos, estados u orden de las tarjetas existentes; un enlace en la tarjeta del ámbito «Datos»; cambios en las tarjetas de aplicación, la lista de pendientes, la leyenda o el pie; y corregir en `feature_list.json` el estado de otras features del catálogo.

## Job Story

Cuando leo en la portada qué puedo hacer ya, quiero encontrar el catálogo entre las capacidades, para llegar a los datos sin tener que descubrirlo en el menú.

## Users And Permissions

- Visitante anónimo: lee y navega. Sin cuentas ni almacenamiento.

## Contrato de contenido

| Pieza | Valor |
|---|---|
| Posición | Tercera y última `.capability-card` de `.capability-grid`, en `#capacidades`, después de «Cuaderno editorial» |
| Estado | `${estadoTarjeta(ESTADO_ELEMENTOS.catalogo)}` |
| Título (`h3`) | `Catálogo de datos` |
| Texto (`p`) | `Listado de datos abiertos de Córdoba con la procedencia y la licencia de cada conjunto, que puedes filtrar por temática, abrir en el Explorador o descargar en GeoJSON.` |
| Enlace (`a.card-link`) | `Abrir el catálogo` → `./catalogo.html` |

El marcado es el de las otras dos tarjetas: estado, `h3`, `p` y enlace. El texto describe acciones que `src/catalogo.ts` ya ofrece y evita «el visor», que un test prohíbe en la portada.

### Estado

Se añade una clave a `ESTADO_ELEMENTOS`, sin cambiar las demás:

```ts
catalogo: "Disponible",
```

- «Disponible» significa «publicado y utilizable ahora», y el catálogo lo está. La tarjeta «Datos» ya dice «Catálogo de datos abiertos, ya disponible».
- `datos` sigue «En desarrollo»: ese ámbito incluye el observatorio, todavía pendiente. No hay contradicción entre ambas tarjetas.
- La clave `catalogo` se eliminó en `portada-coherencia-estado` porque nada la consumía. Vuelve porque ahora la consume esta tarjeta. La línea de estado del hero no vuelve.

### Maquetación

`.capability-grid` tiene hoy dos columnas y una a 700 px o menos. Con tres tarjetas, la última quedaría sola junto a un hueco. Se ajusta solo la rejilla, como ya hace `.scope-grid`:

| Ancho de ventana | Rejilla |
|---|---|
| Más de 900 px | Tres columnas iguales, `repeat(3, minmax(0, 1fr))` |
| De 701 a 900 px | Dos columnas; la tercera tarjeta ocupa la fila completa (`grid-column: 1 / -1`) |
| 700 px o menos | Una columna, como hoy |

Sin colores, tokens ni formato destacado nuevos: las tres tarjetas comparten `.capability-card`.

## Acceptance Scenarios

Los números son los de las condiciones del Issue. Los tests van en `src/app.test.ts`.

### 1. Tarjeta y enlace (Vitest)

- Given la portada renderizada, when se leen los `h3` de las `.capability-card`, then son, en orden, «Buscador y geolocalizador», «Cuaderno editorial» y «Catálogo de datos».
- Given la tarjeta «Catálogo de datos», when se inspecciona, then está dentro de `#capacidades`, cuyo `h2` es «Lo que ya puedes hacer.»; su `p` coincide con el texto del contrato; y tiene un único enlace, «Abrir el catálogo», con `href` `./catalogo.html`.

### 2. Estado desde `ESTADO_ELEMENTOS` (Vitest)

- Given la portada, when se lee el `.card-status` de la tarjeta, then coincide con `ESTADO_ELEMENTOS.catalogo`, que vale «Disponible», y lleva la clase `card-status-available`.
- Given `ESTADO_ELEMENTOS.catalogo` cambiado temporalmente a «Planificado» en el test, when se vuelve a renderizar, then la tarjeta muestra «Planificado» y pierde `card-status-available`. El valor original se restaura en un `finally`. Comparar solo con la constante no detectaría un literal «Disponible» escrito en la tarjeta; esta prueba sí.

### 3. Sin cifras (Vitest)

- Given el texto completo de la tarjeta, when se busca `/\d/`, then no hay coincidencias. La comparación literal del escenario 1 descarta además cantidades escritas con letra.

### 4. Sin desbordamiento (manual, mantenedor)

- Given la portada a 320, 768 y 1280 px, when se siguen los pasos de «Comprobación manual», then `scrollWidth` no supera `clientWidth` y la rejilla se comporta como en su tabla.

### 5. Gates (comandos)

- Given la rama terminada, when se ejecutan `npm run check`, `npm run build` y `./init.sh`, then los tres acaban en verde.

## Repository Research

### Files Inspected

- `src/app.ts` — `SIGNIFICADO_ESTADOS`, `ESTADO_ELEMENTOS`, `estadoTarjeta()` y el capítulo `#capacidades`.
- `src/app.test.ts` — tests de capacidades, vocabulario y fuente única de estados.
- `src/style.css` — `.capability-grid`, `.capability-card`, `.scope-grid` y media queries de 900 y 700 px.
- `src/catalogo.ts`, `src/catalogo-data.ts` (parcial), `catalogo.html` — qué ofrece el catálogo.
- `feature_list.json`, `DESIGN.md`, `README.md`, `CONTEXT.md`, `PROGRESS.md` (parciales), `docs/development/autonomous-mode.md` y `docs/specs/portada-coherencia-estado.md`.

### Hallazgos

- El único test que se rompe es «separates available capabilities from pending work and undelimited areas»: fija dos `.capability-card`, sus estados y sus títulos.
- Añadir la clave no rompe los demás tests de estados: ninguno enumera las claves de `ESTADO_ELEMENTOS`. «uses a single status vocabulary…» cubre la tarjeta nueva sin cambios.
- `.capability-card` y `.capability-grid` solo se usan en la portada.
- No hay comando E2E en el repositorio. Vitest (jsdom) cubre el contenido y el navegador, la maquetación.

## Expected File Changes

- `src/app.ts` — modificar; clave `catalogo` y tercera tarjeta.
- `src/style.css` — modificar; `.capability-grid` base y regla de la tercera tarjeta en la media query de 900 px.
- `src/app.test.ts` — modificar; test existente a tres tarjetas y pruebas de los escenarios 1 a 3.
- `feature_list.json`, `PROGRESS.md` — modificar al cerrar, según el procedimiento.

## Visual Design Impact

- UI: sí. Fuente: `DESIGN.md`. No hace falta un artefacto de diseño nuevo.
- Afecta solo a la rejilla de `#capacidades`. A más de 900 px, las dos tarjetas actuales se estrechan de media fila a un tercio.
- El estado se transmite con texto, no solo con color. El enlace hereda el foco visible y los 44 px de alto.

## Durable Documentation Impact

- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`, `CONTEXT.md`, ADR: no necesarios; no cambian límites, reglas, procedimiento ni vocabulario.
- `DESIGN.md`, `README.md`: no necesarios; ya describen el capítulo «Capacidades» sin enumerar sus tarjetas y el catálogo como disponible.
- `docs/specs/portada-coherencia-estado.md`: no se modifica. Esta especificación prevalece en la clave `catalogo` y en el número de tarjetas (su escenario 7).

## Implementation Tasks

- [ ] Ejecutar `./init.sh` para confirmar la base.
- [ ] Actualizar el test existente y añadir los de los escenarios 1 a 3; comprobar que fallan.
- [ ] Añadir la clave `catalogo` y la tarjeta en `src/app.ts`.
- [ ] Ajustar `.capability-grid` en `src/style.css`.
- [ ] Ejecutar los gates y registrar la evidencia en `feature_list.json` y `PROGRESS.md`.
- [ ] Copiar la comprobación manual en la PR.

## Verification Plan

- `npm run check`: lint, formato, tipos y tests en verde.
- `npm run build`: compila sin errores.
- `./init.sh`: completo en verde. No arranca servidores.

### Comprobación manual (mantenedor, se describe en la PR)

1. Ejecutar `npm run dev` y abrir `http://localhost:5173/#capacidades`.
2. En las herramientas de desarrollo, activar el modo de dispositivo y fijar el ancho en 320, 768 y 1280 px.
3. En cada ancho, ejecutar en la consola `document.documentElement.scrollWidth <= document.documentElement.clientWidth`. Debe devolver `true`.
4. Comprobar la rejilla: a 320 px, tres tarjetas apiladas; a 768 px, dos arriba y «Catálogo de datos» debajo a todo el ancho; a 1280 px, las tres en una fila. Ningún texto se corta ni se sale de su tarjeta.
5. Pulsar «Abrir el catálogo»: se abre la página del catálogo. Con el tabulador, el enlace muestra el foco.

## Riesgos

- **Estado de las features del catálogo.** `DESIGN.md` pide que los estados coincidan con `feature_list.json`, donde `catalogo-listado`, `catalogo-descarga` y `catalogo-metadatos` siguen `not_started` y `publicar-dataset-estatico`, `in_progress`, aunque la página está publicada. Ver PA-1.
- **Tarjetas más estrechas** justo por encima de 900 px. Conviene mirar también ese ancho al implementar.

## Preguntas abiertas

Ninguna impide implementar; las tres tienen una propuesta que se puede cambiar en la revisión de la PR.

- **PA-1. Estado «Disponible».** El Issue pide usar `ESTADO_ELEMENTOS`, pero no fija el valor. Se propone «Disponible» porque el Issue afirma que el catálogo está publicado y la portada ya lo declara así. El desfase de `feature_list.json` queda fuera de este alcance.
- **PA-2. Posición.** El Issue no la fija. Se propone la última para no mover las tarjetas actuales.
- **PA-3. Rejilla.** El Issue prevé cambios en `style.css`, pero no los detalla. La alternativa es no tocar el CSS y aceptar un hueco junto a la tercera tarjeta por encima de 700 px.

## Paradas

Hay que parar si la tarjeta no cabe a 320 px sin cambiar el formato común de `.capability-card`, o si algún criterio obliga a tocar el catálogo, sus datos, el hero o la cabecera.

## Evidence To Capture

- Resultado de `npm run check` (con el número de tests), `npm run build` y `./init.sh`.
- Medidas a 320, 768 y 1280 px, si el implementador puede tomarlas; si no, se indica en la PR que quedan pendientes del mantenedor.

## Validator Checklist

- [ ] Los cinco criterios del Issue se cumplen y tienen evidencia, o su comprobación manual está descrita en la PR.
- [ ] El estado de la tarjeta no es un literal y la prueba con el valor cambiado lo demuestra.
- [ ] La tarjeta no contiene cifras.
- [ ] Hero, cabecera, orden de capítulos, tarjetas existentes y catálogo sin cambios.
- [ ] El test existente se amplía a tres tarjetas sin perder aserciones.
- [ ] `feature_list.json` y `PROGRESS.md` actualizados.
- [ ] PA-1, PA-2 y PA-3 declaradas en la PR.
