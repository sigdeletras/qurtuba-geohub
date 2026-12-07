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

## Resultados de validación real en navegador (2026-12-07)

- Prueba temporal con Chromium headless: [GitHub Actions run #47866009743](https://github.com/sigdeletras/qurtuba-geohub/actions/runs/47866009743).
- Tileset `https://servicios3d.idee.es/pnoa-ma/json/tileset.json`: HTTP 200, `application/json`, `asset.version=1.1`.
- Cinco callbacks individuales de picking registraron `picked: true` sobre la capa `pnoa-3d-tiles`.
- `info.coordinate` devolvió longitud/latitud/Z; ejemplos: `[-4.7787594493, 37.8866441240, 127.374683]` y `[-4.7801371401, 37.8865231620, 134.412355]`.
- El objeto seleccionado aparece como tipo interno `MN`; no se interpreta como edificio ni como entidad semántica.
- La prueba demuestra picking real, no precisión altimétrica ni semántica del objeto.

## Referencias oficiales MDT/MDS investigadas

- WCS MDT `Elevacion25830_5`: DescribeCoverage 2.0.1 declara EPSG:25830, ejes x/y en metros, malla 5 m y extensión que cubre Córdoba.
- WCS MDS `mds05`: EPSG:25830, ejes x/y en metros, malla aproximada 5,004 m y extensión que cubre Córdoba.
- Ambas respuestas declaran en `rangeType/swe:Quantity` la unidad `W.m-2.Sr-1` (radiancia), inconsistente con una banda de elevación. Debe aclararse antes de utilizar esos valores como referencia vertical.
- GetCoverage WCS 2.0.1 devolvió GeoTIFF HTTP 200 para MDT/MDS, pero la muestra no se ha decodificado ni contrastado. Un intento WCS 1.0 devolvió una rejilla cuyo origen y tamaño de celda no correspondían al BBOX solicitado; esos valores se descartan.
- La documentación de producto del IGN describe alturas ortométricas de los MDT, pero no se asigna por ello un datum vertical a `info.coordinate[2]`.

## Conclusión

El picking real está demostrado. La referencia vertical y la precisión de Z siguen sin verificar; tampoco se han medido sistemáticamente rendimiento ni ausencia de intersección. El spike permanece `in_progress`; no habilita por sí solo mediciones métricas 3D.
