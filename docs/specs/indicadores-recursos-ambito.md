# Especificación: indicadores de recursos por ámbito en el Gemelo urbano

## Feature de origen

- id: `indicadores-recursos-ambito`
- Issue: [#318](https://github.com/sigdeletras/qurtuba-geohub/issues/318)
- area: `gemelo-digital`
- depends_on: [`gemelo-dashboard`, `cargar-tematica-panel`]
- status: `not_started`
- nivel: L2 (mediciones geoespaciales y ampliación del pipeline)
- estado de especificación: aprobada por el mantenedor el 2027-01-02, con las decisiones de «Decisiones del mantenedor»
- skill: `feature-spec`

Es la segunda de dos unidades. La primera, `cargar-tematica-panel` (#317), carga una temática completa.

## Objetivo

El visitante carga recursos del catálogo en el Gemelo urbano y ve cuánto hay de cada uno en el ámbito activo: paradas, metros de carril bici o superficie de zona verde. Cada cifra lleva unidad, fuente y fecha. Cambia con el ámbito, no con el encuadre.

## No objetivos

- Valorar si la dotación es suficiente, comparar ámbitos o calcular ratios por habitante o superficie.
- Accesibilidad a pie (#225), barrios o distritos (#180).
- Aplicar los filtros o la zona dibujada de #269 a estas cifras.
- Calcular en el navegador o crear indicadores para todos los recursos.
- Corregir los datos de origen o cambiar el catálogo.
- Cambiar el Explorador o la Vista aérea 3D.

## Job story

Cuando estudio una zona de Córdoba, quiero saber qué servicios, movilidad y zonas verdes contiene, para describirla junto a sus edificios.

## Referencia visual

Maqueta sobre la aplicación real: [escritorio](../design/screens/gemelo-recursos-escritorio.png), [ámbito con ceros](../design/screens/gemelo-recursos-ceros.png) y [móvil](../design/screens/gemelo-recursos-movil.png). Si difiere de este documento, manda el documento.

## Indicadores iniciales

| Indicador | Recurso del catálogo | Medida | Unidad |
|---|---|---|---|
| `paradas-autobus` | `dera-transportes-comunicaciones/t09-09-paradaautobus` | recuento | paradas |
| `carril-bici` | `dera-transportes-comunicaciones/t09-23-carrilbici` | longitud recortada | m |
| `zonas-verdes` | `zonas-verdes-por-distritos/zonas-verdes-visualizacion` | superficie recortada, sin solapes | m² |
| `paradas-taxi` | `transporte-taxi/paradas-de-taxi-visualizacion` | recuento | paradas |
| `aparcabicis` | `movilidad-aparcamiento/bicicletas` | recuento de ubicaciones, no de plazas | aparcabicis |

Cada indicador corresponde a **un** recurso. Las zonas verdes de DERA y el otro recurso municipal de taxis (`movilidad-aparcamiento/paradas-de-taxi`) se muestran «Sin indicador»: no se suman ni heredan la cifra. El de taxis elegido es el que `PRINCIPALES` ya abre como capa principal.

## Reglas de cálculo

1. Se calcula en EPSG:25830 a partir de los GeoJSON **publicados** en el catálogo y de las fronteras de `data-pipeline/sources/lod1/`, las mismas que delimitan los edificios.
2. **Puntos:** cuentan los situados en el interior del ámbito; un punto exactamente sobre el límite no cuenta. Se cuentan entidades, no vértices: un `MultiPoint` es una entidad y cuenta si alguno de sus puntos está dentro.
3. **Líneas:** suma de la longitud dentro del ámbito. Los tramos coincidentes cuentan una vez.
4. **Polígonos:** se repara cada geometría no válida con `shapely.make_valid`, se conserva solo la parte poligonal, se recorta y se mide la unión. El número de reparadas se publica.
5. **Duplicados:** solo se descarta una entidad si repite geometría **y** todos sus atributos. Repetir solo la geometría no basta: de los 6 pares de aparcabicis en la misma posición, 5 tienen direcciones o plazas distintas. El sexto, en la estación de tren, es un duplicado exacto y queda fuera de los tres ámbitos. El número de descartadas se publica.
6. Se publican enteros, redondeados al final.

### Valores de referencia

Medidos el 2027-01-02 con los datos publicados en `master` (`202882d`):

| | Noroeste | Santa Cruz | Las Quemadas |
|---|---|---|---|
| Paradas de autobús | 20 | 2 | 5 |
| Carril bici (m) | 8.754 | 0 | 0 |
| Zonas verdes (m²) | 226.342 | 3.570 | 213.620 |
| Paradas de taxi | 5 | 0 | 1 |
| Aparcabicis | 24 | 0 | 2 |

Método A: geopandas y shapely. Método B: proyección UTM, punto en polígono y recorte de segmentos propios, sin esas bibliotecas; para superficies, rejilla de 1 m. Recuentos y longitudes coinciden. En superficies, la rejilla da 226.310, 3.577 y 213.661 m²: diferencias del 0,2 % o menos, propias de la rejilla.

El Issue daba 226.226 y 213.596 m² de zonas verdes con otra reparación provisional. En Noroeste, 55 de los 147 polígonos que tocan el ámbito no son válidos, por lo que la regla 4 forma parte de la definición del indicador.

**Sensibilidad.** El límite de Noroeste es manual, con una tolerancia aproximada de 100 m. A menos de 100 m de él hay 11 paradas de autobús, 4 de taxi y 18 aparcabicis, dentro o fuera. El panel lo advierte (criterio 6).

## Contrato de datos

`public/data/indicadores/recursos-ambito.json`, generado por el pipeline:

```json
{
  "schema_version": 1,
  "crs_calculo": "EPSG:25830",
  "unidades": [
    { "id": "noroeste", "tipo": "ambito-lod1", "nombre": "Noroeste (zona piloto)",
      "limite": "limites.geojson", "limite_sha256": "…", "aviso": "…" }
  ],
  "indicadores": [
    { "id": "carril-bici", "recurso": "dera-transportes-comunicaciones/t09-23-carrilbici",
      "recurso_sha256": "…", "medida": "longitud", "unidad": "m", "unidad_singular": "m",
      "definicion": "…", "metodo": "…", "limitaciones": ["…"],
      "calidad": { "entidades": 377, "reparadas": 0, "duplicadas": 0 },
      "valores": [
        { "unidad": "noroeste", "estado": "calculado", "valor": 8754, "entidades": 62 },
        { "unidad": "santa-cruz", "estado": "sin_registros", "valor": 0, "entidades": 0 }
      ] }
  ]
}
```

- `estado`: `calculado`, `sin_registros` (la fuente no tiene entidades en la unidad; valor 0) o `no_calculado` (valor `null`, con `motivo`).
- `valores[].unidad` identifica una **unidad territorial**, no un ámbito LOD1: permite añadir barrios sin cambiar el esquema.
- `valores[].entidades` es el número de entidades que aportan algo.
- Nombre, productor, fecha y licencia **no** se copian: se leen de `catalogo/index.json`.

`public/data/indicadores/limites.geojson`: un polígono por unidad en EPSG:4326, con `id`, `fuente` y `atribucion`. Son las fronteras del pipeline sin modificar.

**Licencia del límite de Noroeste.** Su procedencia dice que el recurso consultado no declaraba licencia y que no se redistribuye. Es el mismo recurso de CKAN que el catálogo ya publica como `distritos-municipales/distritos` con CC BY 3.0 según el ADR 0009. Por eso se puede publicar el derivado con esa atribución, y la nota de procedencia se actualiza. Santa Cruz y Las Quemadas proceden de DERA (CC BY 4.0).

## Criterios de aceptación

1. **Cifras.** Dado un ámbito activo y los cinco recursos cargados, la tarjeta «Recursos en el ámbito» muestra los valores de referencia con separador de miles, unidad (en singular si es 1), productor y fecha del catálogo.
2. **Ubicación.** En las composiciones ancha y media, la tarjeta es la primera de la columna de gráficos, encima de «Uso prioritario». Los indicadores de edificios y los gráficos no cambian.
3. **Recursos cargados.** La lista muestra primero los recursos con indicador y después los demás; dentro de cada grupo sigue el orden de «Cargados». Usa el nombre y el símbolo actuales de cada recurso, incluida la simbología modificada. Una capa apagada conserva su fila y su cifra. Añadir, quitar o reordenar recursos actualiza la tarjeta sin mover el foco ni la cámara.
4. **Sin indicador.** Un recurso cargado sin indicador aparece con «Sin indicador», nunca con una cifra ni con el total municipal. Si hay más de tres, se reúnen en un desplegable «N recursos sin indicador», cerrado al principio y manejable con teclado. La tabla los incluye siempre. El texto superior dice «N de los M recursos cargados tienen indicador».
5. **Ceros y ausencias.** `sin_registros` muestra 0 y «Sin registros en la fuente». `no_calculado` muestra «No calculado» y su motivo. La tarjeta explica que un cero no prueba que el elemento no exista.
6. **Método.** «Cómo se calcula» describe, para los indicadores cargados, definición, método y limitaciones; entre ellas, que las paradas combinan un inventario de 2012 con OpenStreetMap y el aviso sobre el límite de Noroeste.
7. **Cambio de ámbito.** Al cambiar de ámbito cambian las cifras y el límite dibujado, con un solo anuncio. Mover, acercar o girar el mapa, pasar de 2D a 3D o cambiar de temática no altera las cifras.
8. **Límite en el mapa.** Con al menos un recurso cargado, visible o no, se dibuja el límite del ámbito activo con línea discontinua de dos tonos, legible sobre la ortofoto y el mapa base. Sin recursos no se dibuja. Queda por debajo de los símbolos del catálogo, no recibe clics, no aparece en «Cargados» ni en la tabla de atributos y se conserva al cambiar de mapa base o de vista. Su atribución se suma a la del mapa.
9. **Sin recursos.** La tarjeta muestra una frase de ayuda y «Abrir catálogo», que abre ese panel y le pasa el foco. No se descarga el fichero de indicadores.
10. **Composición estrecha.** La barra del panel tiene tres vistas: «Resumen», «Edificio» y «Recursos». Solo se ve una. Plegado, «Recursos» muestra los indicadores en una fila con desplazamiento horizontal; ampliado, la tarjeta completa. Cambiar de vista o de composición conserva ámbito, selección, temática y recursos. Se mantienen las medidas del criterio 9 de `gemelo-dashboard`.
11. **Tabla.** «Ver datos en tabla» ofrece recurso, valor con unidad o estado, y fuente con fecha.
12. **Errores.** Mientras se descargan los indicadores se muestra un estado de carga, nunca ceros. Si fallan o el esquema no es válido, la tarjeta lo explica y permite reintentar; mapa, catálogo y edificios siguen funcionando. Si solo falla el límite, las cifras se muestran y se avisa.
13. **Enlace.** Un enlace compartido reproduce las mismas cifras con los parámetros actuales `ambito`, `catalogo` y `ocultas`. No hay parámetros nuevos.
14. **Datos al día.** Un test falla si el sha256 de un recurso o de una frontera no coincide con el del fichero de indicadores, e indica el comando para regenerarlo.
15. **Accesibilidad.** Teclado, foco visible, controles de 44 × 44 px, encabezado `h3` para la tarjeta, símbolos decorativos ocultos a lectores de pantalla y sin desplazamiento horizontal de página a 320, 375, 768, 1100 y 1280 px.

### Relación con los filtros (#269)

La tarjeta describe siempre el ámbito completo. Si hay filtros de edificios activos, añade «Los filtros de edificios no afectan a estas cifras».

## Investigación del repositorio

Inspeccionado en `202882d`:

- `data-pipeline/sources/lod1/*-boundary.geojson`: 10, 87 y 102 vértices. No se publican; `ambitos.json` solo da la caja envolvente.
- `data-pipeline/src/.../lod1/pilot.py`: `load_boundary` valida y lee una frontera; se reutiliza.
- `data-pipeline/src/.../territorial/clip.py`: recorta al término municipal y descarta astillas. No se reutiliza: sus umbrales cambiarían las cifras.
- `src/viewer-catalog-layers.ts`: `capas()` da orden, visibilidad y estilo; `onChange` avisa de cada cambio; `ordenarEnMapa` sube las capas del catálogo.
- `src/viewer.ts`: `ambitoActivo` y `cambiarAmbito` guardan el ámbito; el `onChange` del gestor ya refresca los paneles.
- `src/viewer-gemelo-dashboard.ts`: shell y panel estrecho de dos vistas. `src/viewer-lod1-stats.ts`: gráficos.
- `src/viewer-lod1.ts`: los edificios usan `MapboxOverlay` con `interleaved: true`; el orden del límite respecto a ellos se comprueba en navegador.

Carencias: no hay E2E persistente; el panel y el mapa se comprueban en navegador. Los archivos del dashboard están cambiando en #269: hay que volver a inspeccionarlos al empezar.

## Enfoque técnico

1. **Pipeline.** Módulo `indicadores/` con una tabla de indicadores declarada en código, funciones puras por tipo de medida y escritura determinista: misma entrada, mismos bytes, sin fecha de ejecución. Comando `qurtuba-build-indicadores`. Sin dependencias nuevas.
2. **Contraste.** `data-pipeline/tests/indicadores_referencia.py`, con el método B. No importa el módulo de producción, geopandas ni shapely.
3. **Lectura.** `src/indicadores-recursos.ts`, sin DOM: valida el esquema y une capas cargadas, catálogo y valores del ámbito en filas.
4. **Tarjeta.** `src/viewer-gemelo-recursos.ts`: función pura de marcado y controlador que recibe ámbito y capas. No guarda copia de ese estado.
5. **Límite.** Fuente GeoJSON y dos capas de línea de MapLibre, filtradas por ámbito e insertadas bajo la primera capa del catálogo.
6. **Carga.** Los dos ficheros se piden una vez, con el primer recurso cargado.

## Cambios previstos

| Archivo | Cambio |
|---|---|
| `data-pipeline/src/qurtuba_geohub_data/indicadores/` | Nuevo: cálculo, límites y CLI |
| `data-pipeline/pyproject.toml` | Entrada `qurtuba-build-indicadores` |
| `data-pipeline/tests/` | Reglas, valores, sha256 y contraste |
| `data-pipeline/sources/lod1/noroeste-boundary.geojson` | Solo la nota de licencia |
| `public/data/indicadores/` | Dos ficheros generados |
| `src/indicadores-recursos.ts`, `src/viewer-gemelo-recursos.ts` y tests | Nuevos |
| `src/viewer-gemelo-dashboard.ts` | Tarjeta y tercera vista del panel |
| `src/viewer.ts` | Conexión con ámbito, gestor y mapa |
| `src/viewer-apps.ts`, `src/viewer-capabilities.ts` | Ficha de la aplicación |
| `src/style.css` | Estilos de la tarjeta |

Editar la nota de licencia cambia el sha256 de la frontera: comprobar si algún manifiesto LOD1 lo registra. Los GeoJSON de edificios no deben cambiar.

## Impacto visual

Tokens de `DESIGN.md`, sin colores ni tipografías nuevos. Al cargar recursos, los gráficos bajan unos 500 px con seis filas; el mantenedor lo aceptó al elegir la tarjeta.

## Documentación duradera

- `CONTEXT.md`: «indicador de recursos» y «unidad territorial».
- `docs/design/geospatial-viewer-design.md` §4.9 y `DESIGN.md`: tarjeta, tercera vista y límite.
- `docs/specs/gemelo-dashboard.md`: nota de vigencia sobre las dos vistas del panel.
- `README.md` y una guía breve para regenerar los indicadores.
- ADR: no hace falta; cumple el ADR 0001 y §4.9 (indicadores preparados en el pipeline).
- `AGENTS.md`, `ARCHITECTURE.md` y `CONSTRAINTS.md`: no necesario.

## Tareas de implementación

Dos entregas, cada una con su PR. La feature no se acepta hasta completar ambas.

**A. Datos**

- [ ] Confirmar dependencias `accepted` y ejecutar `./init.sh`.
- [ ] Escribir los tests de las reglas con geometrías mínimas: punto en el borde, tramo que cruza, solape, polígono en lazo, duplicado exacto y duplicado solo de geometría.
- [ ] Implementar cálculo, límites y CLI; generar los ficheros.
- [ ] Contrastar con el método B. Si un recuento o una longitud discrepa, detenerse.
- [ ] Test de sha256 y nota de licencia.

**B. Interfaz**

- [ ] Lectura y unión de datos, con sus estados.
- [ ] Tarjeta, tabla y método en las composiciones ancha y media.
- [ ] Límite en el mapa.
- [ ] Vista «Recursos» en la composición estrecha.
- [ ] Documentación, capturas y evidencias.

## Verificación

- Pipeline: `ruff check`, `ruff format --check`, `mypy` y `pytest`, con los comandos de `AGENTS.md`. Generar dos veces y comparar sha256.
- Contraste: recuentos idénticos, longitudes con diferencia de 1 m o menos y superficies del 0,5 % o menos.
- Frontend: tests de filas, estados, singular, orden, agrupación con tres y con cuatro recursos sin indicador, esquema no válido, error y reintento, y límite; `npm run check` y `npm run build`.
- Explorador y Vista aérea 3D: sus tests pasan sin modificarse.
- Navegador: 320 × 568, 375 × 667, 667 × 375, 768 × 1024, 1100 × 800, 1280 × 720 y 1440 × 900 px; los tres ámbitos; 2D y 3D; los tres mapas base; teclado; una temática completa cargada.
- Pre-commit y `./init.sh`, que no inicia servidores.

## Evidencias

Salida del contraste, recuento de tests, sha256 de los ficheros y capturas de los tres ámbitos en escritorio y móvil. Se registran en `feature_list.json` y `PROGRESS.md`.

## Riesgos

- **Cifras leídas como oficiales o completas (alto).** Mitigación: fuente y fecha en cada fila, método, avisos de límite y ceros.
- **Cifras obsoletas (medio).** Si cambia un recurso del catálogo, los indicadores dejan de corresponderle. Mitigación: criterio 14. La actualización programada de OPEN RTA no afecta a estos recursos.
- **Temáticas largas (medio).** «Movilidad y transporte» reúne más de treinta recursos y solo cuatro tienen indicador. Mitigación: el desplegable del criterio 4.
- **Conflictos con #269 (medio).** Ambas cambian el dashboard. Mitigación: esta se implementa después (decisión 5).
- **Panel estrecho (medio).** Una tercera vista puede no caber en una fila a 320 px; la barra ya admite dos.

## Decisiones del mantenedor

Confirmadas el 2027-01-02 mediante cuestionario, a partir de la maqueta:

1. Tarjeta encima de los gráficos, en lugar de pestañas.
2. Un recurso sin indicador se muestra con «Sin indicador».
3. El límite del ámbito se dibuja solo cuando hay recursos cargados.
4. Zonas verdes en m².

Aprobadas el 2027-01-02 junto con este documento:

5. Se implementa después de #269 y de #317.
6. Los recursos con cifra van primero y, si hay más de tres sin indicador, se agrupan en un desplegable. Matiza la decisión 2.
7. La lista inicial son los cinco indicadores de la tabla.
8. Para taxis se usa `transporte-taxi/paradas-de-taxi-visualizacion` (54 registros) y no el otro recurso municipal (52).
9. Solo se descartan duplicados exactos (regla 5), lo que mantiene 24 aparcabicis en Noroeste.
10. El límite de Noroeste se publica con la atribución municipal del ADR 0009.

## Modelo recomendado para implementar

- **Entrega A:** `sonnet` (`claude-sonnet-5-6`), effort `high`. Reglas cerradas y valores conocidos, pero con geometría que comprobar.
- **Entrega B:** `sonnet` (`claude-sonnet-5-6`), effort `medium`. Composición y patrones ya existentes.

Escalar a `opus` (`claude-opus-5-6`), effort `high`, si el contraste discrepa y la causa no se encuentra en dos intentos, si el límite no se ordena bien con los edificios en 3D o si la tercera vista obliga a rehacer el panel estrecho.

## Lista del validador

- [ ] Se cumplen los 15 criterios y no se añaden valoraciones, ratios ni comparaciones.
- [ ] Los valores de referencia se reproducen con un cálculo propio del validador.
- [ ] Ningún recurso sin indicador muestra una cifra; cero, sin registros y no calculado se distinguen.
- [ ] El límite dibujado es el que se usó en el cálculo.
- [ ] El test de sha256 falla al alterar un recurso o una frontera.
- [ ] Explorador, Vista aérea 3D y GeoJSON de edificios no cambian; no hay dependencias nuevas.
- [ ] La validación se hizo en una sesión distinta a la de implementación.
