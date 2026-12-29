# Feature Implementation Spec: Reducir la jerga de la portada y añadir un glosario breve

## Source Feature

- `id`: portada-jerga-glosario
- `area`: publicacion
- `depends_on`: portada-hero-accesos-ia-resumen (#242, ya en `master`)
- `status`: not_started (al redactar la especificación, 2026-12-29)
- `source`: `feature_list.json`, Issue #243 (`status: approved-for-implementation`)
- Nivel: L1. Sin ADR ni dependencias.

## Goal

Quien lee la portada por primera vez entiende sus términos técnicos sin salir de ella: unos se explican en la propia frase y otros enlazan a un glosario breve de seis entradas, definido en una única constante.

## Non-Goals

Exclusiones del Issue:

- Cambios en las aplicaciones, el Cuaderno o la documentación técnica.
- Dependencias nuevas.
- Reescribir el resto del texto de la portada.

Tampoco entran: cambiar el hero, el índice de capítulos, la cabecera o el pie; tocar los textos de `src/viewer-apps.ts`, que también usan las aplicaciones y las fichas; ventanas emergentes o `tooltips`; y un glosario en otras páginas.

## Job Story

Cuando leo la portada sin conocer el vocabulario de los mapas digitales, quiero saber qué significan las siglas y los términos técnicos, para entender qué ofrece Qurtuba.

## Users And Permissions

- Visitante anónimo: lee y navega. Sin cuentas ni almacenamiento.

## Contrato de contenido

### 1. Lista de términos

Inventario hecho sobre el texto de `<main>` que genera `renderApp`, incluido el que llega de `getAplicacionesDisponibles()`. Criterio de reparto: va al **glosario** lo que necesita una frase para entenderse o se repite; se resuelve **en el texto** lo que cabe en un paréntesis corto.

**Al glosario (6 de un máximo de 8):**

| Clave | Primera aparición en `<main>` | Forma que se busca | Dónde va el enlace |
|---|---|---|---|
| `gemelo-digital` | Hero, `.hero-copy` | `/gemelo digital/i` | `#proyecto .prose`, «gemelo digital urbano» en «Un gemelo digital urbano requiere…» |
| `iot` | Tarjeta del ámbito «Laboratorio» | `/\bIoT\b/` | Ahí mismo |
| `sig` | Tarjeta «Sección editorial» | `/\bSIG\b/` | Ahí mismo |
| `lod1` | Tarjeta de aplicación «Gemelo urbano» | `/\bLOD1\b/` | Ahí mismo |
| `pnoa` | Tarjeta de aplicación «Vista aérea 3D» | `/\bPNOA\b/` | Ahí mismo |
| `malla` | Nota «Áreas demostrativas» | `/\bmalla\b/i` | Ahí mismo |

**En el texto:**

| Término | Lugar | Texto nuevo |
|---|---|---|
| metadatos de procedencia | «Proyecto», segundo párrafo | `metadatos de procedencia (su origen, fecha y licencia)` |
| interoperabilidad | «Proyecto», segundo párrafo | `interoperabilidad (que distintos sistemas puedan compartirlos)` |
| en planta | Tarjeta del ámbito «Explorar» | `medir en planta (distancias y superficies sobre el mapa)` |
| CartoCiudad | Tarjeta «Buscador y geolocalizador» | `CartoCiudad (el servicio público estatal de direcciones)` |
| GeoJSON | Tarjeta «Catálogo de datos» | `GeoJSON (un formato abierto de datos geográficos)` |
| CRS | Principio «Trazabilidad» | Se sustituye por `sistema de coordenadas`; «CRS» desaparece de la portada |

**No cuentan como término técnico:** «geoespacial», «(geo)datos», «IA», «2D», «3D», «trazabilidad» y «geolocalizador», que son de uso común o tienen su explicación en el mismo bloque; y los nombres propios Catastro, IGN, Explorador, Gemelo urbano y Vista aérea 3D. «IGN» se desarrolla en la entrada «PNOA», enlazada justo al lado. **LiDAR no aparece en la portada**, así que no entra (PA-2).

### 2. Primera aparición

La primera aparición de un término es la primera coincidencia de su forma en los nodos de texto de `<main>`, en orden del DOM y sin contar `#glosario`. Cuentan hero, índice, títulos y tarjetas; no cuentan atributos, cabecera ni pie.

- Cada término lleva **un solo** enlace al glosario. Las apariciones siguientes quedan como están.
- Hoy ningún término de la lista aparece por primera vez en el índice o en un título, así que no hace falta enlazar ahí.
- **Excepción, `gemelo-digital`.** Su primera aparición está en el hero y ya es un enlace a un artículo de datos.gob.es que lo explica. Ese enlace cuenta como explicación y el hero no cambia. El enlace al glosario va en el primer párrafo que desarrolla el concepto; la cita destacada que lo precede no lleva enlace.

### 3. Definiciones literales

Una constante exportada en `src/app.ts`, junto a `SIGNIFICADO_ESTADOS`, en este orden (alfabético):

| Clave | `termino` | `definicion` |
|---|---|---|
| `gemelo-digital` | `Gemelo digital urbano` | `Representación digital de una ciudad que reúne su forma, sus datos y sus cambios en el tiempo para poder consultarla y analizarla. En Qurtuba es un objetivo a largo plazo, no algo terminado.` |
| `iot` | `IoT` | `Internet de las cosas: sensores y otros aparatos conectados que envían sus mediciones por internet. En Qurtuba está previsto, todavía no disponible.` |
| `lod1` | `LOD1` | `Nivel de detalle 1. Cada edificio se dibuja como un volumen simple, con la forma de su planta y una sola altura, sin tejados ni detalles de fachada.` |
| `malla` | `Malla` | `Superficie en 3D formada por muchos triángulos unidos, con fotografías aéreas encima. La que usa la Vista aérea 3D solo abarca una parte de Córdoba.` |
| `pnoa` | `PNOA` | `Plan Nacional de Ortofotografía Aérea, coordinado por el Instituto Geográfico Nacional (IGN). De él proceden la fotografía aérea que sirve de mapa de fondo en el Explorador y el modelo de la Vista aérea 3D.` |
| `sig` | `SIG` | `Sistemas de información geográfica: programas para guardar, consultar, analizar y mostrar en un mapa datos que tienen una ubicación.` |

Respaldo en el repositorio: `CONTEXT.md` («Gemelo digital» como horizonte evolutivo), `ESTADO_ELEMENTOS.iot` («Planificado»), `LOD1_HEIGHT_HELP` («un volumen por edificio») y `src/viewer-apps.ts` (cobertura limitada de la malla, PNOA como mapa base por defecto).

### 4. Sección `#glosario`

Es el último subcapítulo de `#capacidades`, después de «Lo que todavía no está disponible.»:

- `section.subchapter.glossary`, `id="glosario"`, `aria-labelledby="glosario-title"`.
- `.subchapter-head` con el antetítulo `Términos técnicos` y el `h3#glosario-title` `Glosario breve.`
- `dl.glossary-list` con un `div` por entrada y, dentro, `dt` con `id="glosario-<clave>"` y `dd`. Es el mismo patrón que `.status-legend`.

No es un capítulo: el índice, la numeración y los seis `data-chapter` no cambian. Al leerlo, el índice sigue marcando «Capacidades».

### 5. Enlaces

- **Enlace directo al glosario:** párrafo nuevo en `#proyecto .prose`, antes de `.origin-reference`: `Algunos términos técnicos de esta página enlazan a un glosario breve.` El enlace es `glosario breve` (`a.text-link` → `#glosario`).
- **Enlace de cada término:** `<a class="text-link term-link" href="#glosario-<clave>" aria-label="<texto visible>: definición en el glosario"><texto visible></a>`. El texto visible es el que ya había, por lo que la frase no cambia. El subrayado de puntos lo distingue de los enlaces que salen de la portada.

## Acceptance Scenarios

Los números son los de las condiciones del Issue. Los tests van en `src/app.test.ts`.

### 1. Fuente única (Vitest)

- Given `GLOSARIO`, when se cuentan sus claves, then hay entre 1 y 8.
- Given la portada, when se leen los `dt` y `dd` de `#glosario`, then coinciden, en orden, con `termino` y `definicion` de la constante; no hay `id` ni términos repetidos, y cada definición aparece una sola vez en el texto de la página.
- Given una definición cambiada temporalmente en la constante, when se vuelve a renderizar, then el `dd` muestra el valor nuevo (mismo método que «takes the catalogue card status from ESTADO_ELEMENTOS»).

### 2. Enlace y primera aparición (Vitest)

- Given la portada, when se busca `a[href="#glosario"]` en `<main>`, then hay uno, en `#proyecto`, y su destino existe.
- Given las formas de búsqueda, declaradas en el test como `Record<keyof typeof GLOSARIO, RegExp>`, when se localiza la primera aparición de cada término, then está dentro de un enlace a `#glosario-<clave>`. Para `gemelo-digital`, está dentro del enlace del hero a datos.gob.es, y `#proyecto .prose` contiene el enlace al glosario.
- Given cada clave, when se cuentan los enlaces a `#glosario-<clave>`, then hay uno, y apunta a un `dt` existente.
- Given los cinco términos explicados en el texto, when se localiza su primera aparición en `<main>`, then va seguida del paréntesis literal del contrato. `/\bCRS\b/` no aparece.

El tipo `Record` obliga a añadir la forma de búsqueda de cualquier término futuro del glosario.

### 3. Sin capacidades inexistentes (Vitest y revisión)

- Given `ESTADO_ELEMENTOS.iot`, when se lee la definición de `iot`, then contiene `SIGNIFICADO_ESTADOS[ESTADO_ELEMENTOS.iot]`. Si el estado cambia, el test falla y obliga a revisar el texto.
- Given todas las definiciones, when se busca «LiDAR», «observatorio», «tiempo real» o «simula», then no aparecen.
- Given la tabla de definiciones, when el mantenedor la revisa en la PR, then confirma que ninguna promete algo no publicado.

### 4. Accesibilidad (Vitest y manual)

- Given `#glosario`, when se inspecciona, then es una `section` cuyo `aria-labelledby` apunta a un `h3` existente, y contiene un único `dl` en el que cada `div` tiene un `dt` y un `dd`.
- Given cada `.term-link`, when se lee su `aria-label`, then empieza por su texto visible.
- Given un navegador, when se siguen los pasos de «Comprobación manual», then los enlaces se alcanzan y activan con el teclado, el foco es visible y el lector de pantalla anuncia la lista.

### 5. Gates (comandos)

- Given la rama terminada, when se ejecutan `npm run check`, `npm run build` y `./init.sh`, then los tres acaban en verde.

## Repository Research

### Files Inspected

- `src/app.ts`, `src/app.test.ts`, `src/chapter-index.ts`, `src/site-chrome.ts`, `src/main.ts`.
- `src/viewer-apps.ts`, `src/viewer-capabilities.ts` y `src/style.css` (parciales).
- `AGENTS.md`, `DESIGN.md` y `CONTEXT.md` (partes relacionadas), `README.md` (búsqueda) y las especificaciones `portada-hero-accesos-ia-resumen` y `portada-tarjeta-catalogo`.

### Tests actuales que se rompen

Identificados leyendo los tests y buscando sus literales con `grep`; no se han ejecutado contra el cambio.

| Test de `src/app.test.ts` | Motivo | Ajuste |
|---|---|---|
| «presents the published applications with canonical links and sheets» | Toma el primer `a` de cada tarjeta, que en «Gemelo urbano» y «Vista aérea 3D» pasa a ser el del glosario | Buscar en `.app-card-actions a` |
| «presents the data catalogue as the third capability» | Fija el párrafo completo, con «GeoJSON.» | Añadir el paréntesis al literal |

Siguen valiendo sin tocarlos los tests del hero, los seis capítulos y su índice, las tarjetas de ámbito, los estados, la leyenda (`.status-legend` es única), la nota de áreas, los pendientes, los capítulos 03 y 05, el pie y el máximo de cuatro «Cuaderno». Ese recuento ya está en 4: **ningún texto nuevo puede contener «Cuaderno»**. Tampoco «el visor», que prohíbe otro test. `renderApp` solo se prueba en este archivo.

### Otros hallazgos

- El verde de `.text-link` sobre el fondo burdeos claro de `.scope-card-lab` da 4,49:1, por debajo de 4,5:1. El enlace de «IoT» necesita `--domain-ink` (9,32:1), como ya hace `.card-link` en esa tarjeta. En `.apps` el verde da 4,95:1.
- El índice de capítulos es sticky (58 px) y taparía el destino de los enlaces. `.chapter` usa `scroll-margin-top: 76px`.
- `prefers-reduced-motion` ya desactiva el desplazamiento suave.
- No hay comando E2E. Vitest (jsdom) cubre el contenido y el navegador, la maquetación.

## Technical Approach

- `GLOSARIO` se declara con `as const`. `enlaceTermino(clave, texto?)` genera el enlace y `renderGlosario()` la sección. No hace falta un módulo nuevo: solo lo usa la portada.
- En las tarjetas de aplicación, el texto se compone como hoy y se sustituye la primera «LOD1» y la primera «PNOA» por su enlace. `src/viewer-apps.ts` no cambia.
- El resto de enlaces se escriben en su sitio con `enlaceTermino`.

## Expected File Changes

- `src/app.ts` — modificar; constante, función de enlace, sección y textos del contrato.
- `src/style.css` — modificar:
  - `.term-link`: `text-decoration-style: dotted`.
  - `.scope-card-lab .text-link`: `--domain-ink`, junto a la regla de `.card-link`.
  - `.glossary-list`: una fila por entrada, término y definición en las columnas de `.subchapter-head`, apiladas a 900 px o menos, y separadas con `--line`.
  - `#glosario` y `.glossary-list dt`: `scroll-margin-top: 76px`.
- `src/app.test.ts` — modificar; dos tests de la tabla y escenarios 1 a 4.
- `DESIGN.md` — modificar; ver el apartado de documentación.
- `feature_list.json`, `PROGRESS.md` — modificar al cerrar, según el procedimiento.

## Visual Design Impact

- UI: sí. Fuente: `DESIGN.md`. Sin tokens nuevos ni artefacto de diseño nuevo.
- Superficies: párrafo nuevo en «Proyecto», seis enlaces dentro de textos existentes y el subcapítulo final de «Capacidades».
- Una sola columna de entradas, para que el término enlazado quede arriba y se reconozca al llegar.

## Durable Documentation Impact

- `DESIGN.md`: en «Portada editorial», añadir el glosario al punto 04 y una regla: máximo ocho entradas, definidas en `src/app.ts`, y cada término enlazado una vez.
- `CONTEXT.md`: no necesario; es el vocabulario del dominio y sus definiciones no cambian.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`, `README.md`, ADR: no necesarios.
- Especificaciones anteriores: no se modifican. Esta prevalece sobre `portada-tarjeta-catalogo` en el texto de esa tarjeta.

## Implementation Tasks

- [ ] Ejecutar `./init.sh` para confirmar la base.
- [ ] Ajustar los dos tests de la tabla y añadir los de los escenarios 1 a 4; comprobar que fallan.
- [ ] Añadir `GLOSARIO`, `enlaceTermino` y `renderGlosario` en `src/app.ts`.
- [ ] Colocar los enlaces, el párrafo de «Proyecto» y las explicaciones en el texto.
- [ ] Ajustar `src/style.css`.
- [ ] Actualizar `DESIGN.md`.
- [ ] Ejecutar los gates y registrar la evidencia en `feature_list.json` y `PROGRESS.md`.
- [ ] Copiar en la PR la tabla de definiciones, la comprobación manual y los puntos abiertos.

## Verification Plan

- `npm run check`: lint, formato, tipos y tests en verde.
- `npm run build`: compila sin errores.
- `./init.sh`: completo en verde. No arranca servidores.

### Comprobación manual (mantenedor, se describe en la PR)

1. Ejecutar `npm run build` y `npm run preview`, y abrir la dirección que muestra (por defecto, `http://localhost:4173/`).
2. En las herramientas de desarrollo, activar el modo de dispositivo y fijar el ancho en 320, 768 y 1280 px.
3. En cada ancho, ejecutar en la consola `document.documentElement.scrollWidth <= document.documentElement.clientWidth`. Debe devolver `true`.
4. Mirar el glosario: a 320 y 768 px, cada definición está debajo de su término; a 1280 px, a su lado. Ningún texto se corta.
5. Pulsar «glosario breve» en «Proyecto» y los seis términos con subrayado de puntos: cada uno lleva a su entrada, visible por debajo del índice fijo. El botón Atrás devuelve al punto de lectura.
6. Repetir con el tabulador e Intro: el foco se ve siempre, también en «IoT» sobre el fondo burdeos claro. Tras saltar a una entrada, el tabulador sigue desde ahí, no desde el principio.
7. Con un lector de pantalla (NVDA o Narrador), saltar por encabezados hasta «Glosario breve»: anuncia una lista con seis términos y lee cada uno con su definición. Los enlaces se anuncian como «IoT: definición en el glosario».
8. Leer las seis definiciones y confirmar que ninguna promete algo no publicado.

## Riesgos

- **Más texto entre paréntesis.** El segundo párrafo de «Proyecto» suma dos en la misma frase. Si resulta pesado, se retira antes el de «interoperabilidad», que ya tiene tarjeta en «Principios».
- **Orden de los bloques.** Si la portada se reordena, la primera aparición puede cambiar; el test lo detecta.

## Preguntas abiertas

Todas tienen un valor propuesto, ya incorporado al contrato, que se puede cambiar en la revisión.

- **PA-1. Lista de términos.** Propuesta: los doce del contrato, seis en el glosario y seis en el texto. Alternativa: pasar GeoJSON e interoperabilidad al glosario, que llegaría al máximo de ocho.
- **PA-2. LiDAR.** El Issue lo cita como ejemplo, pero la portada no lo menciona. Propuesta: dejarlo fuera, porque definirlo introduciría una palabra nueva y sugeriría una capacidad que no existe. Alternativa: añadirlo con «todavía no disponible», aunque ningún texto enlazaría a él.
- **PA-3. «Gemelo digital urbano» en el hero.** Propuesta: aceptar como explicación el enlace actual a datos.gob.es y enlazar al glosario desde «Proyecto». Alternativa: que el hero enlace al glosario y la referencia externa pase a la definición; obliga a cambiar el test que fija ese enlace.
- **PA-4. Ubicación.** Propuesta: final de «Capacidades», donde se concentran LOD1, PNOA y malla. Alternativa: capítulo 07 propio, que cambia el índice, su rejilla de seis columnas, sus tests y el cierre oscuro de `DESIGN.md`.
- **PA-5. Enlace directo al glosario.** Propuesta: un párrafo en «Proyecto». Alternativa: el pie, pero es común a todo el sitio.

## Paradas

Hay que parar si cumplir algún criterio obliga a tocar `src/viewer-apps.ts`, las aplicaciones, el Cuaderno, la cabecera o el pie, o a superar las cuatro menciones de «Cuaderno».

## Evidence To Capture

- Resultado de `npm run check` (con el número de tests), `npm run build` y `./init.sh`.
- Medidas a 320, 768 y 1280 px y prueba de teclado, si el implementador puede tomarlas. Si no, se indica en la PR que quedan pendientes del mantenedor, igual que el lector de pantalla.

## Validator Checklist

- [ ] Los cinco criterios del Issue se cumplen y tienen evidencia, o su comprobación manual está descrita en la PR.
- [ ] Las definiciones coinciden con el contrato y solo están escritas en `GLOSARIO`.
- [ ] Un enlace por término, en su primera aparición; la única excepción es `gemelo-digital`.
- [ ] El texto visible solo cambia donde indica el contrato.
- [ ] Hero, índice, numeración, cabecera, pie y `src/viewer-apps.ts` sin cambios.
- [ ] «Cuaderno» sigue apareciendo como máximo cuatro veces en `<main>`.
- [ ] Los dos tests ajustados conservan el resto de sus aserciones.
- [ ] `DESIGN.md`, `feature_list.json` y `PROGRESS.md` actualizados.
- [ ] PA-1 a PA-5 declaradas en la PR.
