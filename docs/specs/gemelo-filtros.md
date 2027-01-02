# Especificación: filtrar los edificios del Gemelo urbano desde los gráficos y por zona dibujada

## Feature de origen

- id: `gemelo-filtros`
- Issue: [#269 — Filtrar los edificios del Gemelo urbano desde los gráficos y por zona dibujada](https://github.com/sigdeletras/qurtuba-geohub/issues/269)
- area: `gemelo-digital`
- depends_on: [`gemelo-dashboard`]
- status: `accepted` (validación independiente L2 del 2027-01-02 sobre `171383b`, confirmada por el mantenedor)
- nivel: L2 (cambia el universo de las cifras e incorpora una selección espacial; sin cambios de geometría, CRS, datum, datos ni pipeline)
- estado de especificación: aprobada por el mantenedor el 2026-12-30, junto con las ocho decisiones de la sección «Decisiones»
- skill: `feature-spec`

Es la unidad 3 de 3 de la evolución del Gemelo urbano. La unidad 1 (`gemelo-ambito-analisis.md`) define el ámbito y la 2 (`gemelo-dashboard.md`), la composición. Ninguna está implementada: esta especificación se apoya en su contrato, no en su código.

## Objetivo

El visitante marca categorías en los gráficos o dibuja una zona, y ve en el mapa qué edificios cumplen, con las cifras de ese subconjunto. Puede quitar cada filtro y compartir el resultado.

## No objetivos

- Ocultar edificios, comparar ámbitos o guardar filtros.
- Filtrar por altura u otras variables, o escribir años y condiciones a mano.
- Dibujar varias zonas, círculos o huecos; mover vértices de una zona terminada; importarla o exportarla.
- Filtrar los recursos del catálogo.
- Modificar GeoJSON, manifiestos o pipeline, o añadir dependencias o servicios.

## Job story

Cuando estudio el parque edificado de una zona, quiero quedarme con los edificios que cumplen unas condiciones, para saber dónde están y cómo son.

## Reglas del filtro

1. Hay cuatro filtros: uso, inmuebles residenciales, construcción y zona. Actúan solo sobre el ámbito activo.
2. Dentro de un gráfico, las categorías se suman. Entre filtros, se cruzan: (Industrial o Comercio) y (1990–2009) y dentro de la zona.
3. Los **indicadores** y el **mapa** usan todos los filtros.
4. Cada **gráfico** usa todos los filtros menos el suyo, para que se puedan añadir categorías. Por eso sus barras pueden sumar más que el indicador de edificios.
5. **Calidad y cobertura** describe siempre el ámbito completo.
6. Construcción filtra por una o varias décadas seguidas. Los edificios sin año no cumplen ningún filtro de construcción.
7. Un edificio está dentro de la zona si lo está el **centroide** de su huella, la regla con la que el pipeline asigna edificios a los ámbitos.
8. Cambiar de ámbito quita todos los filtros. Mover el mapa, cambiar de temática, de 2D a 3D o de composición no los altera.

## Criterios de aceptación

### 1. Marcar una categoría

Dado un gráfico, cuando se marca una barra, entonces se aplica el filtro sin otro botón, el mapa destaca los edificios que cumplen, se recalculan indicadores y gráficos según las reglas, y no cambian la cámara, la temática ni el ámbito. Marcarla otra vez quita esa categoría. Una barra a cero no se puede marcar, pero sí desmarcar.

### 2. Valores de referencia

| Ámbito y filtros | Edificios | Inmuebles | Con inmuebles | Altura mediana / máxima (m) | Año mediano | Sin año |
|---|---|---|---|---|---|---|
| Las Quemadas, sin filtros | 442 | 1 | 1 | 8,075 / 32,37 | 1995 | 2 |
| Industrial | 358 | 0 | 0 | 7,945 / 32,37 | 1994 | 0 |
| Industrial, 1990–2009 | 256 | 0 | 0 | 8,2 / 18,6 | 1996,5 | 0 |
| Zona A | 121 | 0 | 0 | 7,79 / 13,84 | 1992 | 0 |
| Zona A, Industrial | 106 | 0 | 0 | 7,785 / 13,84 | 1992 | 0 |
| Zona A, Industrial, 1990–2009 | 71 | 0 | 0 | 8 / 13,84 | 1994 | 0 |
| Noroeste, Residencial o Comercio | 1.302 | 15.978 | 1.286 | 10 / 27,14 | 1982 | 0 |
| Noroeste, Residencial o Comercio, 21–319 inmuebles, 2000–2009 | 72 | 5.061 | 72 | 19,055 / 27,14 | 2003 | 0 |
| Noroeste, zona B | 264 | 1.119 | 253 | 10,19 / 18,48 | 1977,5 | 0 |
| Noroeste, zona B, Residencial, 1960–1979 | 41 | 309 | 41 | 10,56 / 14,7 | 1966 | 0 |

Se muestran con el redondeo de la interfaz. Vértices (longitud, latitud):

- Zona A: -4.722072, 37.905805; -4.713818, 37.906928; -4.711143, 37.902122; -4.718941, 37.900011.
- Zona B: -4.78776, 37.89798; -4.7827, 37.89736; -4.78297, 37.89321; -4.78773, 37.89303.

La zona B es obligatoria en los tests: con el centro del rectángulo envolvente daría 268 y con la media de vértices 267. La zona A da 121 también con el centro envolvente y no detectaría ese error.

Gráficos con «Industrial» y 1990–2009 en Las Quemadas:

- uso (solo aplica la construcción): Industrial 256, Oficinas 41, Comercio 17, Residencial 7, Servicios públicos 4;
- construcción (solo aplica el uso): 1950 1, 1960 1, 1970 53, 1980 41, 1990 153, 2000 103, 2010 5, 2020 1.

### 3. Décadas

El gráfico de construcción se acompaña de dos listas desplegables, «Desde» y «Hasta», con las décadas del gráfico y la opción «Todas». Son el control para teclado, lector de pantalla y composición estrecha, donde 13 barras no alcanzan 44 px de ancho. En las composiciones ancha y media, además, se pulsan las barras:

- sin filtro, la barra elige su década;
- una barra fuera del rango lo amplía hasta ella;
- una barra dentro de un rango de varias lo reduce a esa década;
- la única década elegida, pulsada de nuevo, quita el filtro.

Si «Desde» queda después de «Hasta», la otra lista se iguala. Con el filtro activo se lee cuántos edificios sin año quedan fuera, contados con los demás filtros.

### 4. Filtros activos

Mientras hay algún filtro, la fila prevista entre indicadores y mapa muestra «N de M edificios», una etiqueta por categoría, por rango de décadas y por zona, cada una con su botón «Quitar el filtro …», y «Quitar filtros». Los indicadores dejan claro que describen los edificios filtrados. En la composición estrecha, un aviso sobre el mapa muestra «N de M edificios» y «Quitar filtros»; las etiquetas están al principio de «Resumen». Sin filtros, nada de esto ocupa espacio.

### 5. Mapa

- Los edificios que cumplen conservan el color de la temática. Los demás del ámbito pasan a un gris neutro translúcido, sin color temático. Los de otros ámbitos siguen como en la unidad 1.
- Los tres estados se distinguen en 2D y 3D sobre PNOA y OpenStreetMap. Los que cumplen se dibujan después, para que los atenuados no los tapen, y llevan un borde más marcado.
- El número de edificios destacados coincide con el indicador, contando edificios y no partes: 282 edificios tienen la huella en varias partes.

### 6. Edificio seleccionado

Dado un edificio seleccionado que deja de cumplir, entonces conserva la selección, su color y su ficha, y esta indica «No cumple los filtros activos». No cuenta en las cifras. Un edificio atenuado se puede seleccionar igual. La nota no aparece en edificios de otro ámbito.

### 7. Sin resultados

Dada una combinación sin edificios, entonces los indicadores muestran 0 edificios y «—» en las medianas y máximas, un mensaje explica que ningún edificio cumple todos los filtros y ofrece «Quitar filtros», y los gráficos siguen permitiendo cambiar la selección. Se llega a este caso con una zona sin edificios o con un enlace, por ejemplo Santa Cruz con 21–319 inmuebles; desde los gráficos no, porque las barras a cero no se marcan.

### 8. Colores de construcción

El mapa colorea los años con siete clases alineadas con las décadas, y el gráfico pasa a servir de leyenda:

| Clase | Hasta 1949 | 1950–69 | 1970–79 | 1980–89 | 1990–99 | 2000–09 | Desde 2010 |
|---|---|---|---|---|---|---|---|
| Edificios (tres ámbitos) | 249 | 336 | 311 | 216 | 398 | 553 | 130 |

Se conservan los siete colores, «Sin dato» (5 edificios) y la escala común a los tres ámbitos. Se retira la leyenda propia que añadió la unidad 2, salvo la entrada «Sin dato». Hoy, con cortes por cuantiles (1955, 1970, 1980, 1993, 2000 y 2005), 647 de los 2.193 edificios con año tienen en el mapa un color distinto al de su barra. La escala de inmuebles residenciales no cambia.

### 9. Dibujar la zona

Dada la vista 2D, cuando se pulsa «Filtrar por zona», entonces:

- cada pulsación en el mapa añade un vértice y no selecciona edificios ni abre atributos de recursos. Se puede desplazar y ampliar el mapa mientras se dibuja;
- un panel indica los vértices puestos y ofrece «Terminar», «Deshacer» y «Cancelar». También se termina pulsando el primer vértice;
- «Terminar» exige entre 3 y 20 vértices, sin repetir ni lados que se crucen. Si no se puede terminar, se lee el motivo;
- al terminar se aplica el filtro, el contorno queda visible sobre los edificios y se explica: «Se incluyen los edificios cuyo punto central está dentro de la zona». La ayuda aclara que una huella puede quedar parcialmente fuera;
- con una zona aplicada, el botón pasa a «Volver a dibujar la zona». La anterior sigue vigente hasta terminar la nueva; cancelar la conserva.

Mediciones y la zona no se dibujan a la vez: empezar una cancela el trazado sin terminar de la otra. Cambiar de ámbito o de vista cancela el trazado. En 3D la zona aplicada se mantiene y se ve, pero para dibujar se ofrece «Cambiar a vista 2D».

### 10. Dibujar sin ratón

Durante el dibujo, el mapa muestra una cruz en su centro y el panel ofrece «Añadir vértice en el centro». Con teclado se mueve el mapa con las flechas, se añade el vértice con Intro y se deshace con Retroceso, con el foco en el mapa. En los botones, Intro conserva su función. El mismo botón da precisión en pantallas táctiles. Cada vértice se anuncia con su número.

### 11. Enlace compartido

| Parámetro | Valor | Ejemplo |
|---|---|---|
| `uso` | claves de uso separadas por comas | `uso=industrial,retail` |
| `inmuebles` | tramos del gráfico | `inmuebles=8-20,21-319` |
| `construccion` | primer y último año de las décadas | `construccion=1990-2009` |
| `zona` | longitud y latitud alternas, sin repetir el primer vértice | `zona=-4.722072,37.905805,…` |

- Se omiten si no hay filtro. Abrir el enlace reproduce ámbito, filtros y cifras, sin mover la cámara indicada en `cam`.
- La zona viaja con **6 decimales**, y los vértices se redondean así al ponerlos, para que dibujar y abrir el enlace den lo mismo. Con 5 decimales, la zona A pasaría de 121 a 122 edificios.
- Cada parámetro se valida por separado; uno no válido se ignora entero y se anuncia. No son válidos un uso desconocido, un tramo que no coincide con los actuales, un rango que no sea de décadas completas o que esté fuera del gráfico, ni una zona que no cumpla el criterio 9 o salga de los límites de coordenadas de `projectToUtm30`.
- Si el ámbito del enlace no está disponible, se ignoran todos los filtros y se avisa: aplicarlos a otro ámbito daría cifras engañosas.
- La barra de direcciones no se actualiza al filtrar, igual que con la cámara. Los enlaces anteriores funcionan sin cambios.
- La zona dibujada no se envía a ningún servicio. Con una zona activa, el panel Compartir avisa de que el enlace la incluye.

### 12. Tablas, accesibilidad y consola

- «Ver datos en tabla» refleja los filtros e indica qué categorías están marcadas. Los porcentajes se calculan sobre la suma de su gráfico, y se dice.
- Las barras de uso e inmuebles residenciales son botones con `aria-pressed` y nombre con categoría y número. La marca se percibe sin color: borde y texto en negrita. En la composición estrecha son filas horizontales de al menos 44 px de alto.
- Marcar o quitar una categoría conserva el foco en su barra. Al quitar una etiqueta, el foco pasa a la siguiente y, si no queda ninguna, al ámbito.
- Cada cambio se anuncia una vez: «N de M edificios».
- Escape cancela primero el dibujo; después rige el orden de la unidad 2. No quita filtros.
- El selector «Edificios / Inmuebles» sigue funcionando y aplica la regla 4. La frase de concentración se calcula sobre los edificios filtrados, con los mismos umbrales.
- Sin desplazamiento horizontal ni errores propios en consola a 320, 375, 768, 1100 y 1280 px.

## Investigación del repositorio

Inspeccionado en `master` (`2344128`), antes de implementar las unidades 1 y 2:

- `src/viewer-lod1-stats.ts`: `summarizeLod1Visible` calcula indicadores y barras en una pasada; la unidad 1 la sustituye. `lod1FeatureCenter` devuelve el **centro del rectángulo envolvente**, no el centroide: difieren hasta 49 m. No sirve para la zona.
- `src/viewer-lod1-scale.ts`: cortes por cuantiles calculados con lo cargado.
- `src/viewer-lod1.ts`: `lod1RenderFeatures` separa cada parte en un objeto; `createLod1Layer` dibuja sin prueba de profundidad, así que manda el orden de los datos; el borde no tiene `updateTriggers`.
- `src/viewer-measurements-2d.ts`: `projectToUtm30` e `isValidSimplePolygon` son reutilizables. Gestiona a la vez estado, teclado y dibujo, con listeners de documento; `isActive()` evita que otros clics actúen.
- `src/viewer.ts`: el clic de edificios lo resuelve la capa y el de atributos, el mapa. Ambos deben respetar el dibujo.
- `src/viewer-share.ts`: `leerVista` y `serializarVista`, puras y validadas por parámetro. `sincronizarUrlCatalogo` conserva los parámetros que no conoce.
- `data-pipeline/src/qurtuba_geohub_data/lod1/pilot.py`: `centroid.within(boundary)` en EPSG:25830.

Los valores de los criterios 2 y 8 se calcularon con shapely y pyproj sobre los GeoJSON publicados, sin código de la aplicación. El centroide calculado en EPSG:4326 y en EPSG:25830 difiere menos de 1 mm, y las dos zonas dan el mismo número de edificios. En 257 edificios el centroide cae fuera de la propia huella, por ejemplo en un patio: es correcto y no se corrige.

## Enfoque técnico

1. **Módulo puro** `src/viewer-lod1-filters.ts`: tipo `Lod1Filtros` (usos, tramos, rango de décadas, zona), `cumpleFiltros` y recuentos por gráfico con su propio filtro excluido. No conoce el DOM ni el mapa.
2. **Estado único** en `viewer.ts`, junto al ámbito. Mapa, indicadores, gráficos, etiquetas, tabla y enlace lo leen; ninguno guarda copia.
3. **Centroide** en EPSG:25830 con `projectToUtm30`, ponderado por área, con huecos y todas las partes. Las coordenadas se restan a un origen local antes de operar, para no perder precisión. Se calcula una vez por edificio, al aplicar la primera zona.
4. **Inclusión** por cruce de lados, también en EPSG:25830. El lado se dibuja recto en Web Mercator y se evalúa recto en UTM; en zonas del tamaño de un ámbito la diferencia estimada es de decímetros como máximo.
5. **Dibujo** en un módulo propio, `src/viewer-zone-draw.ts`. Las funciones geométricas se extraen de Mediciones a un módulo común sin cambiar su comportamiento; no se fuerza a compartir el controlador.
6. **Mapa.** La atenuación entra en los accesores de relleno y borde, y en `updateTriggers`. El orden de dibujo se rehace solo al cambiar los filtros.
7. **Escala de años** con cortes fijos: 1949, 1969, 1979, 1989, 1999 y 2009.

## Cambios previstos

| Archivo | Cambio | Entrega |
|---|---|---|
| `src/viewer-lod1-filters.ts` y test | Nuevo: modelo y cálculo | A; zona en B |
| `src/viewer-lod1-stats.ts` | Recuentos con filtros, barras pulsables, listas, tablas | A |
| `src/viewer-lod1-scale.ts` | Cortes de años alineados con décadas | A |
| `src/viewer-lod1.ts` | Atenuación, borde, orden y nota de la ficha | A |
| `src/viewer-gemelo-dashboard.ts`, `src/viewer-lod1-chrome.ts` | Fila de filtros, aviso estrecho, estado vacío | A |
| `src/viewer.ts` | Estado y conexiones | A y B |
| `src/viewer-share.ts` | Parámetros nuevos | A; `zona` en B |
| `src/viewer-geometry.ts` | Nuevo: proyección, validez, centroide e inclusión | B |
| `src/viewer-zone-draw.ts` y test | Nuevo: dibujo | B |
| `src/viewer-measurements-2d.ts` | Importar la geometría extraída; exclusión mutua | B |
| `src/viewer-share-panel.ts` | Aviso de zona incluida | B |
| `src/style.css`, `src/viewer-apps.ts`, `src/viewer-capabilities.ts` | Estilos y textos | A y B |

## Impacto visual

La maqueta privada del mantenedor muestra filtros y zona, pero no es la aplicación. Manda este documento, que difiere en: listas «Desde / Hasta», la zona anterior se conserva hasta terminar la nueva, dibujo sin ratón, atenuación en gris y colores de años por décadas. Se usan los tokens de `DESIGN.md`.

## Documentación duradera

- `docs/specs/compartir-vista.md`: cuatro parámetros nuevos.
- `docs/specs/gemelo-dashboard.md`: nota de vigencia sobre la leyenda de construcción y las barras no pulsables.
- `docs/design/geospatial-viewer-design.md`: §4.8 y §4.9, filtros enlazados y regla de centroide.
- `CONTEXT.md`: «filtro» y «zona dibujada», distinta de ámbito y de zona piloto. `README.md` y `DESIGN.md`: descripción y capturas.
- ADR: no se requiere; no cambian motores ni arquitectura. `AGENTS.md`, `ARCHITECTURE.md` y `CONSTRAINTS.md`: no necesario.

## Tareas de implementación

Dos entregas, cada una con su PR. La feature no se acepta hasta completar ambas. Si B desborda lo previsto, pasa a un Issue propio.

**A. Gráficos**

- [x] Confirmar que `gemelo-dashboard` está `accepted`, volver a inspeccionar el código y ejecutar `./init.sh`.
- [x] Modelo y cálculo, con los valores sin zona del criterio 2 como tests.
- [x] Escala de años por décadas y retirada de su leyenda.
- [x] Barras, listas de décadas, etiquetas y estado vacío.
- [x] Atenuación y orden en el mapa; nota de la ficha.
- [x] Enlace, foco, anuncios y composición estrecha.

**B. Zona dibujada**

- [x] Extraer la geometría con los tests de Mediciones intactos.
- [x] Centroide e inclusión, con las zonas A y B como tests.
- [x] Dibujo con ratón, táctil y teclado; exclusión con Mediciones, selección y atributos.
- [x] Zona en etiquetas, mapa 2D y 3D, y enlace.
- [x] Documentación, capturas y evidencias.

## Verificación

- Tests unitarios: criterios 2 y 8 con los GeoJSON reales; regla 4; edificio sin año; tramos; pulsaciones de décadas; centroide con hueco, varias partes y sentido inverso de los vértices; zona cóncava, cruzada, repetida, de 2 y de 21 vértices; ida y vuelta del enlace y cada valor no válido.
- Tests de integración: foco y anuncio únicos, cambio de ámbito, temática, 2D/3D y composición, edificio que deja de cumplir, combinación vacía, exclusión del dibujo, Escape y enlace con ámbito no disponible.
- Contraste independiente: script de Python con shapely y pyproj que no comparta código con la aplicación, sobre las dos zonas y otra dibujada en la aplicación real.
- `npm run check`, `npm run build`, pre-commit y `./init.sh` (no inicia servidores).
- Navegador: los anchos de la unidad 2, 2D y 3D, PNOA y OpenStreetMap, teclado, zoom del 200 % y movimiento reducido. Medir el tiempo entre marcar una barra y ver el resultado; objetivo orientativo, 100 ms en escritorio.
- Manual del mantenedor: dibujar una zona en un móvil real y usar un lector de pantalla.
- E2E: no hay herramienta en el repositorio y no se introduce aquí.

## Evidencias

Recuento de tests, salida del contraste en Python, tiempos medidos y capturas con filtros, zona y combinación vacía en las tres composiciones. Se registran en `feature_list.json` y `PROGRESS.md`.

## Riesgos

- **Leer una cifra filtrada como total del ámbito (alto).** Mitigación: «N de M» siempre visible.
- **Atenuación ilegible en 3D o sobre ortofoto (medio).** Mitigación: revisión visual; si falla, detener esa parte y consultar.
- **Barras que no suman el indicador (medio).** Es consecuencia de la regla 4. Mitigación: explicarlo en la ayuda y en la tabla.
- **Regresión en Mediciones, compartida con el Explorador (medio).** Mitigación: extracción sin cambios y sus tests intactos.
- **Enlaces con tramos de inmuebles caducados (bajo).** Los tramos dependen de los datos; si cambian, el filtro se ignora con aviso. Ocurre también si falla la carga de un ámbito.
- **Área de influencia (#225).** Añadirá otra herramienta que consume clics en el mapa; quien llegue después integra la exclusión mutua.

## Decisiones

Confirmadas por el mantenedor el 2026-12-30: atenuar sin ocultar, recalcular cifras, llevar los filtros en el enlace, combinar gráficos, filtrar por zona y usar el centroide.

Aprobadas por el mantenedor el 2026-12-30 junto con este documento:

1. Los colores de construcción del mapa pasan de cuantiles a décadas (criterio 8). Modifica la decisión 3 de la unidad 1 solo en los cortes; la escala sigue siendo común.
2. Las décadas se eligen también con listas «Desde / Hasta», único control en móvil (criterio 3).
3. La zona se dibuja solo en 2D y se conserva en 3D (criterio 9).
4. Sin ratón, los vértices se ponen en el centro del mapa (criterio 10).
5. La zona admite 20 vértices como máximo y viaja con 6 decimales (criterios 9 y 11).
6. El enlace incluye la zona siempre que esté activa, con aviso y sin casilla (criterio 11). En Área de influencia el origen exige marcar una casilla, porque puede revelar un domicilio.
7. El edificio seleccionado que no cumple conserva su ficha, con una nota (criterio 6).
8. Una sola feature en dos PR.

## Modelo recomendado para implementar

`sonnet` (`claude-sonnet-5-6`), effort `high`: reglas cerradas y resultados conocidos, pero con estado, foco y mapa que coordinar. Escalar a `opus` (`claude-opus-5-6`), effort `high`, si las zonas de referencia no coinciden, si la atenuación en 3D falla dos veces o si los clics del mapa obligan a rediseñar su reparto.

## Lista del validador

- [x] Se cumplen los 12 criterios y las 8 reglas.
- [x] Los valores de los criterios 2 y 8 se reproducen de forma independiente, incluida la zona B.
- [x] Edificios destacados e indicador coinciden, también con huellas de varias partes.
- [x] Un enlace copiado reproduce las mismas cifras; los no válidos avisan.
- [x] Se puede filtrar por gráficos y zona sin ratón.
- [x] Mediciones, el Explorador y la Vista aérea 3D no cambian.
- [x] GeoJSON y manifiestos conservan su sha256; no hay dependencias nuevas ni peticiones con la zona.
- [x] La validación se hizo en una sesión distinta a la de implementación.
