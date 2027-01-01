# Especificación: el ámbito como unidad de análisis del Gemelo urbano

## Feature de origen

- id: `gemelo-ambito-analisis`
- Issue: [#263 — El ámbito como unidad de análisis del Gemelo urbano](https://github.com/sigdeletras/qurtuba-geohub/issues/263)
- area: `gemelo-digital`
- depends_on: [`separacion-tres-aplicaciones`, `lod1-ambitos-fase1`, `compartir-vista`]
- status: `accepted` (2026-12-31, validación independiente; sesión 130 de `PROGRESS.md`)
- nivel: L2 (cambia el universo de las estadísticas y su interpretación territorial; sin cambios de geometría, CRS, datum ni pipeline)
- estado de especificación: aprobada por el mantenedor el 2026-12-30
- origen: «Informe de evolución funcional y rediseño del Gemelo urbano» (2026-12-30) y decisiones del mantenedor de la misma fecha
- skill: `feature-spec`

> **Nota de vigencia (2027-01-01):** `docs/specs/gemelo-dashboard.md` (#268) sustituye la presentación: el Resumen y el panel «Edificios» dejan de ser paneles flotantes y sus contenidos pasan a la página. Las cifras, el ámbito activo y las reglas de los enlaces siguen vigentes.

La evolución del Gemelo urbano se reparte en tres unidades. Esta especificación define la **unidad 1** por completo y fija el marco de las otras dos, que tendrán su propia especificación.

| Unidad | Resultado | Especificación |
|---|---|---|
| 1. Ámbito como unidad de análisis | Las estadísticas describen el ámbito elegido, no el encuadre | Este documento |
| 2. Dashboard | Nueva composición, ficha contextual, bloque de calidad y móvil | Pendiente; absorbe #211 y #234 |
| 3. Gráfico → mapa | Resaltar en el mapa la categoría elegida en un gráfico | Pendiente |

## Objetivo

Al abrir el Gemelo urbano, el visitante ve las características del parque edificado de un ámbito. Las cifras no cambian al mover el mapa; solo cambian al elegir otro ámbito.

## No objetivos

- Rediseñar la composición de paneles o su comportamiento en móvil (unidad 2).
- Hacer interactivos los gráficos (unidad 3).
- Comparar ámbitos, añadir un total de los tres o incorporar variables nuevas.
- Modificar los GeoJSON, los manifiestos, el pipeline o los límites de los ámbitos.
- Usar el límite oficial del Distrito Noroeste.
- Añadir dependencias, servicios o frameworks.

## Job story

Cuando quiero conocer cómo es el conjunto de edificios de una zona, quiero elegirla y leer sus indicadores sin depender del encuadre, para poder interpretarlos y citarlos con un universo claro.

## Usuarios y permisos

Visitante anónimo. Sin cuentas ni almacenamiento.

## Decisiones del mantenedor (2026-12-30)

1. Las estadísticas se calculan en el navegador. Es una excepción documentada a §4.8 y §4.9 de la guía de diseño, que piden agregados del pipeline.
2. «Distrito Noroeste» pasa a llamarse **«Noroeste (zona piloto)»**. El identificador `noroeste` no cambia.
3. Las escalas de color de inmuebles residenciales y año de construcción siguen siendo globales, comunes a los tres ámbitos.
4. Al cambiar de ámbito se centra el mapa, se atenúan los edificios de los demás y se limpia la selección.
5. Se retira el resumen por encuadre.
6. Catálogo, buscador y Mediciones 2D se conservan; en la unidad 2 pasan a una barra secundaria. El ADR 0012 no cambia.
7. #211 y #234 se absorben en la unidad 2.
8. La implementación espera al cierre y validación de `separacion-tres-aplicaciones`.

## Criterios de aceptación

### 1. Apertura

Dado `gemelo.html` sin parámetros, cuando termina de cargar el LOD1, entonces el ámbito activo es el primero disponible del registro (hoy, Noroeste). A más de 740 px de ancho el Resumen aparece abierto, sin mover el foco; a 740 px o menos empieza cerrado y se abre con su botón.

### 2. Universo de las cifras

Dado un ámbito activo, cuando se abre el Resumen, entonces sus indicadores, gráficos y tablas incluyen todos los edificios publicados de ese ámbito y ninguno de otro. Valores de referencia con los datos actuales:

| | `noroeste` | `santa-cruz` | `las-quemadas` |
|---|---|---|---|
| Edificios | 1.370 | 386 | 442 |
| Inmuebles residenciales | 15.981 | 328 | 1 |
| Mediana de inmuebles por edificio | 1 | 1 | 0 |
| Altura mediana (m) | 9,93 | 6,61 | 8,075 |
| Altura máxima (m) | 33,98 | 19,96 | 32,37 |
| Año mediano | 1982 | 1980 | 1995 |
| Sin año | 2 | 1 | 2 |
| Uso sin declarar | 5 | 1 | 2 |
| Altura con calidad «baja» | 825 | 142 | 33 |
| Excluidos por falta de altimetría | 7 | 1 | 4 |

Se muestran con el redondeo actual de la interfaz.

### 3. Independencia del encuadre

Dado el Resumen abierto, cuando se desplaza, amplía, gira o inclina el mapa, o se alterna 2D/3D, entonces ninguna cifra cambia y el panel no se vuelve a dibujar.

### 4. Cambio de ámbito

Dado un edificio seleccionado en Noroeste, cuando se elige Santa Cruz en el selector, entonces, sin pulsar otro botón:

- el mapa se centra en Santa Cruz, sin animación si el sistema pide movimiento reducido;
- el Resumen muestra los datos de Santa Cruz;
- los edificios de los otros ámbitos quedan atenuados;
- se limpia la ficha y se conservan la temática, la vista 2D/3D, el mapa base y las capas del catálogo;
- la región de estado anuncia el nuevo ámbito una sola vez.

El botón «Centrar en el ámbito» permanece para volver tras navegar.

### 5. Edificio de otro ámbito

Dado Noroeste activo, cuando se pulsa un edificio atenuado de otro ámbito, entonces se abre su ficha, con su fila «Ámbito», y no cambian el ámbito activo ni el Resumen. El edificio seleccionado se ve con el color de selección, sin atenuar.

### 6. Fuera del ámbito

Dado un encuadre sin edificios del ámbito activo, por navegación o por una búsqueda, entonces un aviso indica que el ámbito queda fuera de la vista y remite a «Centrar en el ámbito». El ámbito y las cifras se mantienen.

### 7. Ámbito casi sin inmuebles residenciales

Dado Las Quemadas, cuando se consulta el gráfico de inmuebles residenciales, entonces se indica «1 de 442 edificios tiene inmuebles residenciales». La misma frase, con sus cifras, aparece en todos los ámbitos. Cero y «sin dato» se distinguen.

### 8. Universo y calidad visibles

Dado el Resumen abierto, entonces se lee, sin desplegar nada: el nombre del ámbito, el número de edificios, los excluidos de ese ámbito por falta de altimetría y los edificios con altura de calidad «baja». En Noroeste se añade que es una delimitación manual del piloto y no el límite oficial del distrito. Se conserva «no es una estadística oficial».

### 9. Enlaces compartidos

- `ambito=santa-cruz` sin `cam`: ámbito activo Santa Cruz y mapa centrado en él.
- `ambito=santa-cruz` con `cam`: ámbito activo Santa Cruz y cámara del enlace.
- Sin `ambito`: primer ámbito disponible, con la cámara por defecto o la del enlace.
- `ambito` desconocido o no disponible: primer ámbito disponible y aviso en la región de estado.
- El enlace generado reproduce el ámbito activo. El contrato de `compartir-vista` se mantiene: `ambito` se omite si es el primero.

### 10. Carga parcial

Dado que falla el fichero de un ámbito, entonces no aparece en el selector, se avisa como hoy y los demás funcionan. Si falla Noroeste, el activo es el siguiente disponible y el mapa se centra en él, salvo que el enlace traiga `cam`. En ese caso el enlace compartido incluye siempre `ambito`.

### 11. Accesibilidad y consola

El selector tiene etiqueta visible y funciona con teclado. Recorrer sus opciones con las flechas no desplaza el foco. Escape con el foco en el mapa o en la ficha no cierra el Resumen; dentro del Resumen, sí. Sin errores propios en consola a 320, 375, 768 y 1280 px.

## Investigación del repositorio

### Archivos inspeccionados

- `src/viewer-lod1-stats.ts`: `summarizeLod1Visible` filtra por encuadre con `lod1PointInBounds`; el resto del cálculo no depende de la extensión. `buildLod1StatsPoints` y `lod1PointInBounds` también sirven al aviso de encuadre.
- `src/viewer.ts`: `moveend` y `zoomend` recalculan el Resumen; `centrarEnAmbito` solo mueve la cámara; `lod1AmbitoPendiente` aplica el ámbito del enlace.
- `src/viewer-lod1.ts`: `loadLod1Ambitos` asigna `properties.ambito` a cada edificio y descarta duplicados por `building_id`; `createLod1Layer` pinta la capa; `getAmbito` devuelve `null` para el primer ámbito.
- `src/viewer-lod1-chrome.ts`, `src/lod1-ambitos.ts`, `src/viewer-share.ts`, `src/style.css` (parcial) y sus tests.
- `public/data/lod1/`: 2.198 edificios, ningún `building_id` repetido.

### Carencias

- El selector no emite ningún evento de cambio.
- `ambitos.json` no incluye los excluidos; están en cada manifiesto (`counts.buildings.excluded`).
- Los textos describen el Resumen como «zona visible» en la interfaz, las fichas y las capacidades.
- Un listener de documento cierra el Resumen con Escape desde cualquier foco. Con el panel abierto por defecto, estorbaría al deseleccionar un edificio.
- El repositorio conserva `height_quality`, pero no se ha encontrado una definición de «baja».
- No hay E2E persistente.

## Enfoque técnico

1. **Estado único.** `viewer.ts` guarda `lod1AmbitoActivo` (id). Selector, Resumen, atenuación, aviso y enlace lo leen; ninguno mantiene otra copia. `lod1AmbitoPendiente` solo existe hasta que termina la carga.
2. **Cálculo.** Sustituir `summarizeLod1Visible` por `summarizeLod1Ambito(collection, ambitoId, scales)`, función pura que filtra por `properties.ambito.id`. Los campos `visible*` pasan a nombres de ámbito. Se añaden edificios con al menos un inmueble residencial y edificios con altura de calidad «baja». Las escalas y el dominio de décadas siguen saliendo de la colección completa.
3. **Excluidos.** Añadir a `ambitos.json` el campo opcional `excluidos`, sin descargar manifiestos. Un test comprueba que coincide con cada manifiesto. Si falta, la interfaz omite la cifra; no muestra cero.
4. **Atenuación.** `createLod1Layer` recibe el ámbito activo y reduce el alfa de relleno y borde de los demás. Ambos accesores deben incluir el ámbito en `updateTriggers`. El edificio seleccionado no se atenúa. El valor de alfa se fija revisando 2D y 3D sobre PNOA y OSM: tiene que distinguirse el ámbito activo y seguir viéndose el resto.
5. **Cámara.** El cambio de ámbito reutiliza `centrarEnAmbito`. La carga inicial con `cam` no la invoca.
6. **Eventos del mapa.** `moveend` y `zoomend` solo actualizan el aviso de fuera de ámbito.

No se crea un almacén de estado genérico ni una abstracción para las unidades 2 y 3.

## Cambios previstos

| Archivo | Cambio |
|---|---|
| `src/viewer-lod1-stats.ts` | Cálculo por ámbito, textos, frase de inmuebles, Escape |
| `src/viewer.ts` | Estado del ámbito, apertura inicial, eventos y enlace |
| `src/viewer-lod1.ts` | Evento del selector y atenuación |
| `src/viewer-lod1-chrome.ts` | Textos y nota de universo y calidad |
| `src/lod1-ambitos.ts` | `excluidos` y nombre de reserva de Noroeste |
| `public/data/lod1/ambitos.json` | `excluidos` y nombre de Noroeste |
| `src/viewer-apps.ts`, `src/viewer-capabilities.ts` | Textos de ficha y capacidad |
| `src/style.css` | Ajustes mínimos de la nota |
| `src/*.test.ts` | Pruebas nuevas y adaptadas |

Los manifiestos y los textos de procedencia del pipeline conservan «Distrito Noroeste»: describen cómo se generó el dato.

## Impacto visual

Hay interfaz, según `DESIGN.md`. Se mantiene la composición actual. Estados afectados: carga, error, ámbito activo, edificios atenuados, fuera de ámbito y ámbito casi sin inmuebles. No requiere propuesta visual nueva; la unidad 2 sí.

## Documentación duradera

- `docs/design/geospatial-viewer-design.md`: actualizar §4.8 y §4.9. La excepción cubre solo recuentos y medianas sobre edificios LOD1 ya descargados. Se revisa si los edificios publicados superan 10.000 o si el cálculo tarda más de 50 ms en un móvil de gama media.
- `CONTEXT.md`: añadir «ámbito de análisis», distinto de encuadre y de límite administrativo.
- `docs/specs/compartir-vista.md`: nota sobre el nuevo efecto de `ambito`.
- `DESIGN.md` y `README.md`: actualizar la descripción del Resumen y el nombre de Noroeste.
- `docs/adr/`: no necesario; no cambian motores, arquitectura ni módulos del ADR 0012.
- `AGENTS.md`, `ARCHITECTURE.md` y `CONSTRAINTS.md`: no necesario.

## Tareas de implementación

- [ ] Confirmar que `separacion-tres-aplicaciones` está `accepted` y ejecutar `./init.sh`.
- [ ] Añadir `excluidos` y el nuevo nombre al registro, con su test de coherencia.
- [ ] Implementar `summarizeLod1Ambito` y comprobarlo con los GeoJSON reales y la tabla del criterio 2.
- [ ] Introducir el ámbito activo y conectarlo con selector, cámara, selección y Resumen.
- [ ] Retirar el recálculo por encuadre y adaptar el aviso.
- [ ] Atenuar los demás ámbitos en 2D y 3D.
- [ ] Ajustar apertura inicial, Escape, enlaces y carga parcial.
- [ ] Actualizar textos y documentación.
- [ ] Verificar en navegador y registrar evidencias.

## Verificación

- Tests unitarios: cálculo en los tres ámbitos, suma de cada distribución igual al total de edificios (con «sin dato»), ausencia frente a cero, registro con y sin `excluidos`, `updateTriggers`.
- Tests de integración: cambio de ámbito, `moveend` sin recálculo, edificio de otro ámbito, los cuatro casos de enlace, carga parcial y Escape.
- Contraste independiente: recalcular la tabla del criterio 2 con un script de Python que no comparta código con la aplicación.
- `npm run check`, `npm run build`, pre-commit y `./init.sh` (no inicia servidores).
- Navegador a 320, 375, 768 y 1280 px, en 2D y 3D, con teclado y con movimiento reducido.
- E2E: no hay herramienta en el repositorio y no se introduce aquí; se cubre con integración y comprobación manual.

## Evidencias

Recuento de tests, salida del contraste en Python, capturas de los tres ámbitos en 2D y 3D, captura a 375 px y resultado de los enlaces. Se registran en `feature_list.json` y `PROGRESS.md`.

## Riesgos

- **Cifras tomadas por oficiales (medio).** Mitigación: nombre nuevo y nota siempre visible.
- **Atenuación poco legible sobre ortofoto o en 3D (medio).** La capa se dibuja sin prueba de profundidad y la transparencia puede acumularse. Si no es legible, detener esa parte y consultar; la alternativa es ocultar los demás ámbitos.
- **Dos paneles abiertos en anchos intermedios (medio).** Comprobar 768 px. Si el mapa queda tapado, abrir el Resumen por defecto solo desde un ancho mayor y documentarlo.
- **Escalas distintas tras una carga parcial (bajo).** Ya ocurre hoy: los cortes se calculan con lo cargado. Se acepta.

## Marco de las unidades 2 y 3

**Unidad 2.** Selector de ámbito en cabecera, indicadores, temática y mapa integrado; ficha contextual; bloque de calidad; barra secundaria de herramientas. Hereda de #211 que a 375 y 420 px de ancho quede visible al menos el 40 % del mapa, y de #234 que haya un solo panel abierto a 740 px o menos. Debe decidir si se muestran sumas de inmuebles por tramo: en Noroeste, el 10 % de los edificios reúne el 59 % de los inmuebles, y contar solo edificios lo oculta.

**Unidad 3.** Desde el 2026-12-30 su alcance es filtrar los edificios desde los gráficos y por una zona dibujada, con filtros combinables que recalculan las cifras (#269); sustituye al resaltado previsto aquí. Debe definir teclado, foco, estado, forma de deshacer y presencia en el enlace. También debe resolver que el gráfico de años use décadas y el mapa, cuantiles.

## Decisiones añadidas al aprobar la especificación

El mantenedor las aprobó el 2026-12-30 junto con el resto del documento:

1. Pulsar un edificio de otro ámbito abre su ficha sin cambiar el ámbito activo (criterio 5).
2. A 740 px o menos el Resumen empieza cerrado hasta la unidad 2 (criterio 1).
3. El cálculo en navegador se revisa a partir de 10.000 edificios o 50 ms. Son umbrales orientativos, sin medición previa.
4. La interfaz muestra el recuento de edificios con altura de calidad «baja» sin explicar la causa, hasta que se documente su definición en la fuente.

## Modelo recomendado para implementar

`sonnet` (`claude-sonnet-5-6`), effort `medium`: alcance acotado, patrones existentes y resultados numéricos conocidos. Escalar a effort `high` si la atenuación en 3D falla dos veces, y a `opus` (`claude-opus-5-6`) si obliga a rediseñar el overlay o aparecen discrepancias en las cifras.

## Lista del validador

- [x] Se cumplen los 11 criterios y no se adelantan las unidades 2 y 3.
- [x] La tabla del criterio 2 se reproduce de forma independiente.
- [x] Ningún movimiento del mapa altera las cifras.
- [x] No quedan textos de «zona visible» referidos al Resumen.
- [x] GeoJSON y manifiestos conservan su sha256.
- [x] Los controles de `AGENTS.md` pasan y las evidencias están registradas.
- [x] La validación se hizo en una sesión distinta a la de implementación.
