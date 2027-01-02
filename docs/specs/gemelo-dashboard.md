# Especificación: el Gemelo urbano como dashboard territorial

## Feature de origen

- id: `gemelo-dashboard`
- Issue: [#268 — Gemelo urbano como dashboard territorial, en escritorio y móvil](https://github.com/sigdeletras/qurtuba-geohub/issues/268)
- area: `gemelo-digital`
- depends_on: [`gemelo-ambito-analisis`, `enriquecimiento-lod1-portales`, `compartir-vista`]
- status: `passing` (entregas A y B implementadas; pendiente de validación independiente)
- nivel: L2 (rediseño transversal de una aplicación; sin cambios de geometría, CRS, datum, datos ni pipeline)
- estado de especificación: aprobada por el mantenedor el 2026-12-30, junto con la composición de la maqueta y las decisiones de la sección «Decisiones del mantenedor»
- absorbe: #211 y #234
- skill: `feature-spec`

Es la unidad 2 de 3 de la evolución del Gemelo urbano. La unidad 1 (`docs/specs/gemelo-ambito-analisis.md`) define qué cuentan las cifras; esta define cómo se presentan. La unidad 3 (#269) convertirá los gráficos en filtros combinables.

**Vigencia:** la entrega A de [gemelo-filtros](gemelo-filtros.md) (#269) sustituye tres puntos de este documento. Las barras se pulsan para filtrar. Con filtros activos, indicadores y gráficos describen los edificios que cumplen, no el ámbito completo. Los colores de construcción siguen las décadas, así que su gráfico hace de leyenda y solo queda aparte la entrada «Sin dato» (criterio 3).

## Objetivo

El visitante elige un ámbito y ve juntos sus indicadores, la distribución del parque edificado y el mapa. Puede cambiar de temática y consultar un edificio sin perder la información del ámbito. En móvil accede a lo mismo sin que el mapa desaparezca.

## No objetivos

- Filtrar edificios desde los gráficos o dibujando una zona (unidad 3). En esta unidad las barras no se pulsan y las cifras describen siempre el ámbito completo.
- Comparar ámbitos, mostrar un total de los tres o añadir variables.
- Incorporar campos del CDAU que el visor no muestra hoy, o cambiar el cruce con el CDAU y DERA.
- Modificar GeoJSON, manifiestos, pipeline, escalas de color o cálculos de la unidad 1, salvo la suma por tramo del criterio 4.
- Rediseñar el Explorador o la Vista aérea 3D.
- Añadir dependencias, servicios o frameworks.

## Job story

Cuando quiero conocer cómo es el parque edificado de una zona, quiero ver a la vez sus cifras y su mapa, para interpretarlas sin abrir y cerrar paneles.

## Referencia visual

Capturas de la maqueta aprobada: [escritorio](../design/screens/gemelo-dashboard-escritorio.png), [escritorio con ficha](../design/screens/gemelo-dashboard-escritorio-ficha.png) y [móvil](../design/screens/gemelo-dashboard-movil.png). Muestran cifras reales, pero no son la aplicación. Si la maqueta y este documento discrepan, manda este documento:

| En la maqueta | En la aplicación |
|---|---|
| La ficha solo muestra datos de Catastro | Muestra además los datos del CDAU y DERA (criterio 5) |
| Botón «Capas» | «Catálogo» y «Cargados», las herramientas actuales |
| Sin leyenda de construcción | Leyenda propia (criterio 3) |
| Sin mapa base ni 3D | Los actuales |
| Filtros desde los gráficos y por zona, en la versión posterior de la maqueta | Unidad 3 (#269) |
| Controles de 32 a 40 px | Área pulsable de 44 × 44 px |

## Composición

Tres composiciones sobre el mismo contenido y el mismo estado:

- **Ancha (más de 1.100 px).** Cabecera con marca, nombre de la aplicación, selector de ámbito y enlaces; franja de cuatro indicadores; mapa con su barra de herramientas y, debajo, el bloque de calidad; a la derecha, columna con los tres gráficos.
- **Media (741 a 1.100 px).** Igual, con los gráficos debajo del mapa en lugar de a la derecha.
- **Estrecha (740 px o menos, o pantalla táctil de 500 px de alto o menos).** Cabecera y selector de ámbito, mapa y un panel inferior con dos vistas, «Resumen» y «Edificio», plegado o ampliado. Si la altura es de 500 px o menos, el panel pasa a un lateral. El móvil apaisado se añadió el 2027-01-01 (#323): con la composición media, el mapa llenaba la pantalla y no dejaba desplazar la página.

En las composiciones ancha y media el mapa mide al menos 420 px de alto. Si no cabe todo, se desplaza la página. En la estrecha la aplicación ocupa la pantalla y solo se desplaza el contenido del panel.

### Preparación para los filtros de la unidad 3

El mantenedor decidió el 2026-12-30 que los gráficos serán filtros combinables: el mapa atenuará los edificios que no cumplan, los indicadores y los demás gráficos se recalcularán y los filtros viajarán en el enlace. También se podrá filtrar dibujando un polígono en el mapa. El alcance está en #269. Aquí solo se evita rehacer la composición:

- entre los indicadores y el mapa cabe una fila de etiquetas de filtro, y en la composición estrecha un aviso sobre el mapa. No se muestran vacíos ni con textos que anuncien la función;
- en esa fila, y junto a los botones del mapa en la composición estrecha, cabe un control más para dibujar la zona. Mediciones sigue siendo una herramienta aparte;
- cada barra es un elemento propio con su categoría identificada, de modo que pueda pasar a ser un botón;
- el cálculo recibe la lista de edificios que resume, separado de la elección del ámbito;
- «Calidad y cobertura» usa siempre el ámbito completo.

No se añaden estado de filtros, parámetros de enlace ni controles inactivos.

## Criterios de aceptación

### 1. Vista inicial en escritorio

Dado `gemelo.html` a 1280 × 720 px, cuando termina la carga, entonces se ven sin desplazarse ni abrir paneles: el nombre del ámbito activo, los cuatro indicadores y el mapa. Los indicadores son edificios, inmuebles residenciales (con «N de M edificios tienen inmuebles residenciales»), altura mediana (con la máxima) y año mediano (con los edificios sin año). Las cifras coinciden con el criterio 2 de la unidad 1. Ya no existen los botones «Edificios» y «Resumen» ni sus paneles flotantes.

### 2. Cambio de temática

Dados los tres gráficos (uso prioritario, inmuebles residenciales y década de construcción), cuando se pulsa «Ver en el mapa» en uno, entonces:

- el mapa se colorea con esa temática y su gráfico usa los colores del mapa; los otros dos pasan a un tono neutro;
- el botón queda pulsado (`aria-pressed`), muestra «En el mapa» y conserva el foco;
- no cambian las cifras, la cámara, el ámbito ni el edificio seleccionado.

En la composición estrecha se ve un solo gráfico cada vez: un selector de tres opciones (Uso, Residenciales y Construcción) cambia a la vez el gráfico y el mapa. Siempre hay una temática activa y solo una. Todas las barras muestran su valor en texto.

### 3. Leyenda

- En uso prioritario e inmuebles residenciales, cada barra tiene el mismo color que su clase en el mapa y el gráfico sirve de leyenda.
- En construcción **no** puede servir: el gráfico agrupa por décadas y el mapa por siete clases con cortes que caen dentro de una década (con los datos actuales, 1955, 1970, 1993 y 2005, entre otros). Con esta temática activa se muestra bajo el gráfico la leyenda del mapa, con sus siete rangos y «Sin dato».
- Los edificios de otros ámbitos siguen atenuados según la unidad 1.

### 4. Selector «Edificios / Inmuebles»

Dado el gráfico de inmuebles residenciales, cuando se elige «Inmuebles», entonces cada tramo muestra la suma de inmuebles de sus edificios en lugar del número de edificios. El valor inicial es «Edificios»; se conserva al cambiar de ámbito o de temática, no altera el mapa y no viaja en el enlace. Valores de referencia:

| Tramo | Noroeste: edificios / inmuebles | Santa Cruz | Las Quemadas |
|---|---|---|---|
| 0 | 83 / 0 | 78 / 0 | 441 / 0 |
| 1 | 651 / 651 | 298 / 298 | 1 / 1 |
| 2 | 41 / 82 | 6 / 12 | 0 / 0 |
| 3 | 22 / 66 | 1 / 3 | 0 / 0 |
| 4 | 35 / 140 | 2 / 8 | 0 / 0 |
| 5–7 | 89 / 528 | 1 / 7 | 0 / 0 |
| 8–20 | 289 / 4.516 | 0 / 0 | 0 / 0 |
| 21–319 | 160 / 9.998 | 0 / 0 | 0 / 0 |
| Total | 1.370 / 15.981 | 386 / 328 | 442 / 1 |

Si el 10 % de los edificios con más inmuebles (redondeado al entero más próximo) reúne al menos el 30 % del total y el ámbito tiene 100 edificios o más con inmuebles, se añade la frase «El 10 % de los edificios con más inmuebles reúne el N % del total». Hoy solo aparece en Noroeste: 137 edificios, 9.454 inmuebles, 59 %.

### 5. Ficha del edificio

Dado un edificio seleccionado, entonces su ficha se abre sobre el mapa sin tapar los indicadores ni los gráficos, y conserva **todos** los datos actuales, incluidos los del CDAU y DERA:

| Parte | Datos | Fuente |
|---|---|---|
| Siempre visible | Dirección o direcciones; información adicional, si existe | CDAU |
| Siempre visible | Referencia catastral con enlace, uso prioritario, año de construcción, altura con su ayuda y su calidad, plantas sobre rasante, inmuebles residenciales | Catastro y altimetría |
| «Más datos», desplegable | Código postal, sección censal | CDAU |
| «Más datos» | Barrio, barrios de sus portales si son varios, distrito | DERA |
| «Más datos» | Ámbito, inmuebles, superficie de huella, superficie construida, imagen de fachada, partes agregadas | Catastro y registro de ámbitos |

- La dirección encabeza la ficha. Cada grupo indica su fuente en texto.
- Se mantienen los estados actuales: cargando direcciones, datos no disponibles y «Sin dirección en el CDAU». Hoy están sin portal 34 edificios de Noroeste, 41 de Santa Cruz y 24 de Las Quemadas. En esos casos la referencia catastral encabeza la ficha.
- La llegada diferida de las direcciones no mueve el foco, no cierra «Más datos» ni reconstruye el resto de la ficha.
- La calidad de la altura se muestra como «baja» o «suficiente», sin explicar la causa mientras no esté documentada.
- Cerrar la ficha limpia la selección y devuelve el foco al mapa o al control que la abrió.

### 6. Llegar a la ficha sin ratón

Dado un resultado del buscador cuya referencia catastral coincide en sus 14 primeros caracteres con un edificio publicado, entonces el resultado ofrece «Ver ficha del edificio». Al activarlo se selecciona el edificio, se abre su ficha y recibe el foco. Si no hay coincidencia, la acción no aparece. No se cambia de ámbito: rige el criterio 5 de la unidad 1.

### 7. Calidad y cobertura

Dado un ámbito activo, entonces un bloque titulado «Calidad y cobertura de los datos» muestra, sin desplegar nada: edificios publicados y excluidos por falta de altimetría; edificios con altura de calidad «baja», en número y porcentaje; edificios sin año y sin uso; delimitación del ámbito; «No es una estadística oficial» y un enlace a la ficha de la aplicación. En la composición estrecha está dentro de «Resumen», tras los gráficos.

### 8. Herramientas del mapa

La barra reúne buscador, mapa base, Catálogo, Cargados, Mediciones, Compartir y 2D/3D, sin perder ninguna función. Sus paneles se abren sobre el mapa, uno cada vez, y no tapan los indicadores. En la composición estrecha quedan a la vista Buscar, Herramientas (agrupa el resto) y Centrar en el ámbito. La atribución del mapa es siempre visible.

### 9. Panel en pantallas estrechas

- El panel empieza plegado, con los cuatro indicadores a la vista. Esto sustituye al Resumen cerrado que fija el criterio 1 de la unidad 1 para ese ancho.
- Seleccionar un edificio muestra «Edificio» y amplía el panel; el mapa se desplaza lo necesario para que el edificio quede visible.
- «Resumen» y «Edificio» no se ven a la vez. Plegar o cambiar de vista no borra la selección, el ámbito ni la temática.
- Abrir una herramienta pliega el panel, y ampliar el panel cierra la herramienta.
- Con el panel ampliado, el mapa conserva al menos el 40 % de la altura de la pantalla a 375 × 667 y 420 × 667 px. Con altura de 500 px o menos, el panel lateral deja al menos el 40 % de la anchura.
- Todo se maneja con botones, sin gestos de arrastre.

### 10. Cambio de composición

Dado un edificio seleccionado y una temática activa, cuando la ventana cruza 740 o 1.100 px, o se gira el dispositivo, entonces se conservan ámbito, selección, temática, selector «Edificios / Inmuebles» y cámara, no se duplican elementos ni identificadores y el foco no se pierde.

### 11. Tablas

Cada gráfico tiene «Ver datos en tabla» con categoría, edificios y porcentaje. La de inmuebles residenciales incluye además los inmuebles por tramo. Cero y «sin dato» se distinguen.

### 12. Carga y errores

- Mientras carga el LOD1, los indicadores y gráficos muestran un estado de carga, nunca ceros.
- Si falla por completo, un mensaje visible en el lugar de los indicadores lo explica y permite reintentar; el mapa base y las herramientas siguen disponibles.
- La carga parcial se comporta como en el criterio 10 de la unidad 1.

### 13. Accesibilidad y consola

El orden de tabulación sigue el orden visual: ámbito, indicadores, herramientas, mapa, ficha, calidad y gráficos. Hay un `h1` («Gemelo urbano») y un encabezado por bloque. Todos los controles tienen foco visible y área pulsable de 44 × 44 px. Escape cierra primero la herramienta abierta y después la ficha. Los cambios de ámbito y de temática se anuncian una vez. A 1280 px con zoom del 200 % se usa la composición estrecha sin pérdida de contenido. Sin desplazamiento horizontal ni errores propios en consola a 320, 375, 768, 1100 y 1280 px.

## Investigación del repositorio

Inspeccionado en `master` (`5bc24b9`), antes de implementar la unidad 1:

- `src/viewer.ts` (1.619 líneas): `renderViewerLayout` genera el shell de las tres aplicaciones; el Resumen y el panel «Edificios» se montan y desmontan con la capa LOD1; `setupToolMenus` ya cierra el Resumen al abrir un menú.
- `src/viewer-lod1-chrome.ts`: marcado del Resumen, la leyenda y el panel «Edificios».
- `src/viewer-lod1-stats.ts`: cálculo y dibujo de los gráficos. Los tramos de inmuebles solo cuentan edificios.
- `src/viewer-lod1.ts`: `formatLod1Sections`, `formatLod1AddressIdentityRows` y `formatLod1AddressLocationRows` producen las filas de la ficha; `renderAddress` inserta las del CDAU y DERA sin reconstruir el resto.
- `src/lod1-enrichment.ts`: cruce `portalpk.refcatparc` = `building_id`. No se toca.
- `src/geosearch.ts`: los resultados pueden traer `cadastralReference`.
- `src/viewer-chrome.ts` (`setupToolbarLayout`, modo compacto), `src/panel-close.ts`, `src/viewer-share.ts` y `src/style.css` (reglas `.lod1-*` y de 740 px).

Carencias: no hay E2E persistente y Vitest no comprueba la maquetación, así que las medidas del criterio 9 se verifican en navegador. La PR #272 (merge `69d88cb`), posterior a esta inspección, corrigió en esos mismos archivos el foco de Mediciones, los controles menores de 44 px y los avisos ocultos de `separacion-tres-aplicaciones`: hay que partir de ella, conservar `src/viewer-focus.ts` y volver a inspeccionar el código al empezar.

## Enfoque técnico

1. **Shell propio del Gemelo.** Una función de composición para las aplicaciones con módulo `lod1`; el Explorador y la Vista aérea 3D conservan `renderViewerLayout` sin cambios de marcado.
2. **Un solo DOM.** Las tres composiciones se resuelven con CSS Grid y `matchMedia` para el estado del panel. No se duplican gráficos ni ficha por ancho.
3. **Estado.** Ámbito y selección siguen en `viewer.ts`. El dashboard solo añade vista del panel, plegado o ampliado y unidad del gráfico. Sin almacén genérico.
4. **Módulo nuevo** `src/viewer-gemelo-dashboard.ts` para la composición, el panel estrecho y la coordinación con las herramientas. Los gráficos y la ficha se reutilizan desde sus módulos.
5. **Mapa.** Llamar a `map.resize()` cuando cambie su contenedor. Usar `padding` de cámara para la ficha y el panel, sin mover la cámara si el edificio ya es visible.
6. **Cálculo.** Añadir la suma de inmuebles por tramo y la concentración del 10 % al resumen por ámbito de la unidad 1.
7. **Enlace.** Sin parámetros nuevos.

## Cambios previstos

| Archivo | Cambio |
|---|---|
| `src/viewer-gemelo-dashboard.ts` y su test | Nuevo: composición y panel |
| `src/viewer.ts` | Elegir shell, retirar montaje de paneles flotantes, conexiones |
| `src/viewer-lod1-chrome.ts` | Marcado de indicadores, gráficos, calidad y ficha |
| `src/viewer-lod1-stats.ts` | Suma por tramo, concentración, color activo o neutro, tablas |
| `src/viewer-lod1.ts` | Orden y agrupación de la ficha, fuente por grupo, calidad de altura |
| `src/viewer-search.ts` | Acción «Ver ficha del edificio» |
| `src/viewer-chrome.ts` | Barra del Gemelo y menú «Herramientas» |
| `src/viewer-apps.ts`, `src/viewer-capabilities.ts` | Textos de la ficha de la aplicación |
| `src/style.css` | Composición nueva; retirar reglas `.lod1-stats` y `.lod1-selection` sin uso |
| `src/*.test.ts` | Pruebas nuevas y adaptadas |

## Impacto visual

Se usan los tokens de `DESIGN.md`: sin colores ni tipografías nuevos. Los tonos neutros de los gráficos inactivos salen de los tokens de contorno. Las barras claras llevan borde para distinguirse del fondo.

## Documentación duradera

- `DESIGN.md`: nueva composición del Gemelo urbano y capturas reales al implementar.
- `docs/design/geospatial-viewer-design.md`: §4.8 y §4.9, primer dashboard implementado y sus límites.
- `README.md` y `CONTEXT.md`: descripción del Gemelo; «Resumen» deja de ser un panel flotante.
- `docs/specs/lod1-ficha-simplificada.md` y `docs/specs/gemelo-ambito-analisis.md`: nota de vigencia sobre lo que se sustituye.
- ADR: no se requiere uno nuevo; se mantienen motores, módulos y arquitectura del ADR 0012.
- `AGENTS.md`, `ARCHITECTURE.md` y `CONSTRAINTS.md`: no necesario.

## Tareas de implementación

Dos entregas, cada una con su PR. La feature no se acepta hasta completar ambas.

**A. Composiciones ancha y media**

- [x] Confirmar que las dependencias están `accepted` y ejecutar `./init.sh`.
- [x] Añadir suma por tramo y concentración, con la tabla del criterio 4 como test.
- [x] Crear el shell del Gemelo y trasladar selector, indicadores, gráficos y calidad.
- [x] Unir temática y gráficos; leyenda de construcción.
- [x] Reordenar la ficha con todos sus datos y fuentes.
- [x] Conectar buscador y ficha; barra de herramientas; estados de carga y error.
- [x] Durante esta entrega, mantener utilizable el ancho de 740 px o menos con el comportamiento previo o uno equivalente.

**B. Composición estrecha**

- [x] Panel con dos vistas, plegado y ampliado; variante lateral.
- [x] Menú «Herramientas» y apertura exclusiva.
- [x] Visibilidad del edificio y conservación del estado entre composiciones.
- [x] Retirar código y estilos sin uso; documentación, capturas y evidencias.

## Verificación

- Tests unitarios: tabla del criterio 4, umbral de concentración, filas de la ficha comparadas con las actuales (ninguna se pierde), coincidencia por referencia catastral.
- Tests de integración: temática única y foco, estados del CDAU, apertura exclusiva, cambio de composición, Escape, carga y error. Los del Explorador y la Vista aérea 3D pasan sin modificarse.
- Contraste independiente: recalcular la tabla del criterio 4 con un script de Python que no comparta código con la aplicación.
- `npm run check`, `npm run build`, pre-commit y `./init.sh` (no inicia servidores).
- Navegador: 320 × 568, 375 × 667, 420 × 667, 667 × 375, 768 × 1024, 1100 × 800, 1280 × 720 y 1440 × 900 px; 2D y 3D; teclado; zoom del 200 %; movimiento reducido. Medir el alto del mapa en los casos del criterio 9.
- Manual del mantenedor: un móvil real y un lector de pantalla.
- E2E: no hay herramienta en el repositorio y no se introduce aquí.

## Evidencias

Recuento de tests, salida del contraste en Python, medidas del mapa y capturas de las tres composiciones con y sin ficha. Se registran en `feature_list.json` y `PROGRESS.md`.

## Riesgos

- **Regresiones en las otras dos aplicaciones (alto).** Comparten `viewer.ts` y `style.css`. Mitigación: shell separado y sus tests intactos.
- **Tamaño (medio).** Mitigación: dos entregas. Si la A supera el alcance previsto, detenerse y dividir la feature.
- **Pérdida de datos en la ficha (medio).** Mitigación: test que compara las filas con las actuales.
- **Rueda del ratón sobre el mapa cuando la página se desplaza (medio).** El mapa captura el gesto. Comprobar a 1280 × 720 px que se llega a la calidad y los gráficos sin quedar atrapado.
- **Área de influencia (#225).** Su unidad 2 prevé una herramienta más en el Gemelo. La barra debe admitirla, pero no se implementa aquí.

## Decisiones del mantenedor

Confirmadas el 2026-12-30 mediante cuestionario:

1. La temática de construcción lleva leyenda propia hasta que la unidad 3 unifique décadas y clases.
2. La ficha muestra primero lo esencial y agrupa el resto en «Más datos».
3. Con teclado se llega a un edificio mediante el buscador; no se recorren los edificios uno a uno en el mapa.
4. En móvil hay dos estados, plegado y ampliado, sin uno intermedio.
5. El selector «Edificios / Inmuebles» no viaja en el enlace.
6. La implementación se entrega en dos PR.
7. #211 y #234 se cierran como absorbidos, con un comentario que enlace a #268, cuando la PR de esta especificación esté integrada en `master`.
8. Del CDAU se conservan los datos que la ficha ya muestra; no se añaden campos.
9. Los filtros desde los gráficos y por zona dibujada se entregan en la unidad 3, con especificación propia. Hasta entonces el dashboard se publica sin filtros.

## Modelo recomendado para implementar

`sonnet` (`claude-sonnet-5-6`), effort `high`: el alcance está definido, pero hay mucha coordinación entre estado, foco y composición. Escalar a `opus` (`claude-opus-5-6`), effort `high`, si separar el shell obliga a modificar el comportamiento de las otras aplicaciones o si el foco o el cambio de composición fallan tras dos correcciones.

## Lista del validador

- [ ] Se cumplen los 13 criterios y no se adelanta la unidad 3; la composición cumple «Preparación para los filtros de la unidad 3».
- [ ] La tabla del criterio 4 se reproduce de forma independiente.
- [ ] La ficha conserva todos los datos de Catastro, CDAU y DERA, con su fuente.
- [ ] El mapa conserva el 40 % en los tamaños del criterio 9, medido en navegador.
- [ ] El Explorador y la Vista aérea 3D no cambian.
- [ ] GeoJSON y manifiestos conservan su sha256; no hay dependencias nuevas.
- [ ] La validación se hizo en una sesión distinta a la de implementación.
