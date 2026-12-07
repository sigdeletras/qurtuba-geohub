# Especificación: spike de picking y coordenadas sobre PNOA 3D Tiles

## Feature de origen

- id: pnoa-3d-picking-spike
- area: gemelo-digital
- depends_on: visor-navegacion-3d
- status: in_progress
- Issue: [#37 — Validar picking y consulta de coordenadas sobre PNOA 3D Tiles](https://github.com/sigdeletras/qurtuba-geohub/issues/37)
- Rama de trabajo: spike/pnoa-3d-picking

## Objetivo

Comprobar experimentalmente si la integración actual de deck.gl Tile3DLayer con MapLibre permite obtener, mediante una interacción puntual sobre las teselas 3D PNOA, información de picking suficiente para recuperar una coordenada geográfica y una componente vertical utilizable como observación de la superficie representada.

El resultado debe permitir decidir con evidencia si esta fuente sirve para una futura herramienta de consulta de coordenadas o medición sobre superficie. No habilita por sí mismo mediciones urbanas ni convierte las teselas en entidades semánticas.

## Alcance

- Activar picking únicamente en la capa Tile3DLayer PNOA.
- Evaluar la opción de picking 3D de deck.gl (pickable: '3d') y el coste observable de su activación.
- Capturar en consola, al hacer clic sobre una geometría seleccionada:
  - estado picked;
  - coordenada devuelta por deck.gl;
  - objeto devuelto y tipo de objeto;
  - viewport y metadatos de tesela disponibles, sin serializar objetos voluminosos.
- Mantener la prueba diagnóstica aislada y fácilmente reversible.
- Documentar resultados observados, limitaciones y recomendación técnica.

## Fuera de alcance

- Interfaz visible, botones, paneles o herramientas de medición.
- Mediciones de distancia, superficie, altura de edificios o volumen.
- Identificación de edificios o consulta de atributos catastrales.
- Modificaciones del modo 2D, de la navegación o de la carga bajo demanda.
- Nuevas dependencias, servicios, backend o almacenamiento.
- Cambios en los ADR 0002 y 0003.
- Afirmar precisión métrica o exactitud altimétrica sin contraste independiente.

## Restricciones y decisiones aplicables

- ADR 0002: MapLibre GL JS + deck.gl es el motor 3D aceptado.
- ADR 0003: las teselas PNOA/LiDAR son contexto visual; no son objetos de edificio con atributos semánticos. El LOD1 derivado de Catastro INSPIRE mantiene el papel interactivo y analítico.
- La arquitectura continúa siendo estática.
- La prueba no debe afectar al comportamiento normal cuando no se está ejecutando el diagnóstico.

## Hipótesis que se pretende comprobar

La API de picking de deck.gl permite que Tile3DLayer devuelva información de interacción y una coordenada de intersección con geometría 3D. La disponibilidad, el significado del eje vertical, el CRS, las unidades y la relación de esa coordenada con el terreno real deben verificarse con el servicio PNOA efectivo; no se consideran demostrados por la documentación de la API.

## Escenarios de verificación

1. **Picking sobre geometría**
   - Al hacer clic en una zona con teselas cargadas, deck.gl informa de una selección válida y aporta coordenadas.
   - Al hacer clic en una zona sin geometría seleccionable, la prueba no genera una coordenada ficticia ni un error no controlado.

2. **Información devuelta**
   - Se registra la coordenada de intersección y el tipo de objeto devuelto.
   - Se identifica si el objeto es metadato de tesela (Tile3DHeader) u otra estructura; no se interpreta como edificio.

3. **Referencia espacial**
   - Se determina, hasta donde permitan los metadatos del servicio, el CRS y las unidades de las coordenadas.
   - Se contrasta una muestra de ubicaciones con una referencia independiente adecuada.
   - Si no puede determinarse el datum, CRS, unidad o significado altimétrico, se registra como limitación y no se recomienda usar el valor como cota métrica.

4. **Rendimiento y regresión**
   - Se observa el comportamiento de picking con la capa activa y se compara con el comportamiento sin picking.
   - La vista 2D, el cambio 2D/3D, la carga bajo demanda y la navegación siguen funcionando.
   - La prueba no añade interfaz ni estado persistente.

## Archivos previstos

- src/viewer-3d.ts: configuración de picking y callback diagnóstico de la capa.
- Pruebas focalizadas de la configuración/callback, si la API permite aislarlas sin acoplar los tests a WebGL.
- Este documento: resultados y conclusión una vez ejecutado el experimento.

No se prevén cambios en src/viewer.ts, estilos ni componentes de interfaz salvo que la implementación existente exija una conexión mínima para exponer el diagnóstico; cualquier ampliación debe revisarse antes.

## Criterios de aceptación

- [ ] La prueba se limita a Tile3DLayer PNOA y no cambia la experiencia normal del visor.
- [ ] Se puede activar picking 3D y obtener evidencia de clics sobre geometría.
- [ ] Se registran coordenadas y metadatos disponibles sin atribuir semántica de edificio al objeto de tesela.
- [ ] Se documentan CRS, unidades y significado de la coordenada vertical, o se declara explícitamente que no se han podido verificar.
- [ ] Se contrasta una muestra con una referencia independiente o se justifica por qué no ha sido posible.
- [ ] Se evalúa el impacto de rendimiento y la no regresión de 2D/3D.
- [x] Pasan npm run check y npm run build en CI (runs #247 y #248).
- [ ] Pasa ./init.sh en el entorno local, o se documenta el bloqueo.
- [ ] La conclusión distingue capacidades demostradas, limitaciones y recomendaciones para futuras herramientas.

## Resultado esperado

Un informe reproducible que concluya una de estas opciones:

- **Apto para consulta de coordenadas de superficie**, con condiciones y precisión conocida.
- **Apto con limitaciones**, indicando qué componentes de la coordenada pueden utilizarse y cuáles no.
- **No apto para medición**, si la API o el servicio no proporcionan referencias espaciales/altimétricas verificables.

En ningún caso el resultado implica que las teselas PNOA proporcionen atributos semánticos de edificios ni sustituye al LOD1.

## Resultados de validación en navegador (2026-12-07)

Prueba temporal ejecutada en GitHub Actions con Chromium headless sobre el visor construido y servido localmente:

- Run: [47866009743](https://github.com/sigdeletras/qurtuba-geohub/actions/runs/47866009743).
- Tileset: HTTP 200, `application/json`, `asset.version=1.1`.
- `geometricError` de raíz: 294125.59375.
- Primer contenido hijo declarado: `../AND_2025_04003_ADR/tileset.json`.
- El bounding volume raíz se expresa como una caja con coordenadas de magnitud ECEF; no se ha determinado con ello el datum vertical de las coordenadas de superficie.
- Se registraron cinco mensajes individuales del callback con `picked: true`, `viewportId: mapbox` y `layerId: pnoa-3d-tiles`.
- Las coordenadas de ejemplo devueltas por `info.coordinate` son longitud/latitud/Z, por ejemplo `[-4.7787594493, 37.8866441240, 127.374683]` y `[-4.7801371401, 37.8865231620, 134.412355]`.
- El resumen de contadores del script tuvo una condición de carrera con callbacks asíncronos; la evidencia válida son los cinco registros individuales de `PNOA_PICK`, no el contador agregado.

### Conclusión parcial

**Picking real demostrado** sobre el tileset PNOA en Córdoba. La API devuelve una posición geográfica con componente Z y un objeto interno de tesela de tipo `MN`. No se interpreta ese objeto como edificio ni como entidad semántica.

**No demostrado todavía:** datum vertical, unidades y exactitud de Z frente a una referencia independiente; error altimétrico; comportamiento en ausencia de intersección; comparación de rendimiento con picking desactivado. El spike continúa `in_progress` y no habilita por sí solo mediciones 3D.

### Referencias altimétricas oficiales investigadas

Se consultaron los documentos WCS 2.0.1 de MDT y MDS desde GitHub Actions (Chromium probe y WCS metadata probe):

- MDT: cobertura `Elevacion25830_5`, CRS `EPSG:25830`, ejes x/y en metros, malla de 5 m y extensión que incluye Córdoba.
- MDS: cobertura `mds05`, CRS `EPSG:25830`, ejes x/y en metros y malla aproximada de 5,004 m; la extensión también incluye Córdoba.
- La descripción de rango de ambas coberturas declara `swe:uom code="W.m-2.Sr-1"`, unidad de radiancia que no es coherente con una banda de elevación. Esta inconsistencia debe aclararse antes de usar sus valores como referencia vertical.
- El primer intento de `GetCoverage` WCS 1.0.0 devolvió una matriz 1×1 cuyo origen y tamaño de celda no correspondían al BBOX solicitado. Por tanto, los valores devueltos no se consideran muestras espaciales válidas y se excluyen del contraste.
- Está en curso una comprobación de `GetCoverage` WCS 2.0.1 usando los ejes x/y y el CRS declarado. No se aceptará ningún valor hasta verificar que el subconjunto devuelto corresponde realmente a la ventana solicitada.

Fuentes de metadatos: [WCS MDT](https://servicios.idee.es/wcs-inspire/mdt) y [WCS MDS](https://wcs-mds.idee.es/mds).

### Detalle espacial de los servicios WCS (2026-12-07)

La operación `DescribeCoverage` se ejecutó correctamente contra ambos servicios WCS 2.0.1:

- `Elevacion25830_5` (MDT): CRS EPSG:25830, ejes `x y`, unidades de ejes `m m`, malla de 5 m y extensión que incluye las coordenadas UTM de Córdoba.
- `mds05` (MDS): CRS EPSG:25830, ejes `x y`, unidades de ejes `m m`, malla de aproximadamente 5,004 m y extensión que incluye Córdoba.
- En ambas respuestas, el elemento `swe:Quantity` de `rangeType` declara `W.m-2.Sr-1`, unidad de radiancia que no es coherente con una banda de elevación. Es una inconsistencia de metadatos que requiere aclaración.
- La operación WCS 2.0.1 `GetCoverage` devolvió HTTP 200 y GeoTIFF para las coberturas MDT y MDS con subset x/y solicitado, pero el fichero no se decodificó en esta prueba. No se extraen ni utilizan valores de elevación todavía.
- El intento WCS 1.0.0 anterior devolvió una rejilla cuyo origen y tamaño de celda no correspondían al BBOX pedido; sus valores quedan descartados.

La documentación de producto del IGN describe las alturas ortométricas de los MDT. Sin embargo, hasta que el rango de la cobertura WCS y sus valores se contrasten de forma reproducible, no se asigna un datum vertical a `info.coordinate[2]` ni se usa esta respuesta WCS como contraste numérico.
