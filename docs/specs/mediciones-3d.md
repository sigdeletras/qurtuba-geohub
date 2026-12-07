# Especificación condicionada: herramientas de medición 3D sobre PNOA

## Feature de origen

- `id`: `mediciones-3d`
- `area`: `gemelo-digital`
- `depends_on`: [`visor-navegacion-3d`, `pnoa-3d-picking-spike`]
- `status`: `not_started`
- Issue: [#41 — Validar y habilitar mediciones sobre geometría 3D PNOA](https://github.com/sigdeletras/qurtuba-geohub/issues/41)
- Validación previa: [#37 — Picking PNOA 3D](https://github.com/sigdeletras/qurtuba-geohub/issues/37)

## Objetivo

Definir un conjunto de mediciones espaciales contextual al modo 3D del visor, utilizando el servicio PNOA 3D Tiles existente. La feature no se puede implementar como medición métrica fiable hasta verificar la semántica y referencia espacial de las coordenadas obtenidas mediante picking.

Las herramientas se activarán individualmente según la capacidad que supere los criterios de validación. La existencia de picking o de un valor Z no implica por sí sola que exista una cota ortométrica válida.

## Herramientas candidatas

1. **Consulta de punto 3D:** coordenadas de la intersección sobre la superficie visible, incluyendo componente vertical solo si se conoce su referencia.
2. **Distancia espacial:** distancia horizontal, diferencia vertical y distancia 3D entre dos puntos, únicamente si ambas posiciones comparten CRS, unidades y datum vertical compatibles.
3. **Desnivel:** diferencia de altura entre dos intersecciones, con signo y referencia vertical documentados.
4. **Perfil longitudinal:** muestreo de la superficie a lo largo de una línea, con distancia acumulada y elevación. Requiere un método reproducible para intersectar la malla en posiciones intermedias.
5. **Superficie sobre malla:** área de la superficie 3D bajo un polígono digitalizado, diferenciada del área de su proyección horizontal. Requiere acceso verificable a la geometría triangular o a un muestreo de superficie con error acotado.
6. **Pendiente:** pendiente local o media derivada de la geometría/superficie muestreada, expresada en grados y porcentaje, solo cuando la resolución y la referencia vertical lo permitan.

No se considera dentro de esta feature el cálculo automático de altura de edificios, altura de cubierta, volumen edificatorio o volumen de movimiento de tierras. Las teselas PNOA son contexto visual y no entidades semánticas (ADR 0003).

## Puerta de validación previa

Antes de implementar cualquier herramienta deben quedar documentados:

- Respuesta HTTP, versión 3D Tiles y estructura del tileset.
- Formato de contenido de las teselas y transformaciones aplicadas.
- Sistema de referencia horizontal, orden de ejes y unidades.
- Sistema de referencia vertical, unidades y datum vertical, o declaración explícita de que no se ha podido determinar.
- Comportamiento real de `info.coordinate` y de `info.object` al seleccionar superficies.
- Cobertura en varias zonas y tipos de superficie.
- Contraste de coordenadas/cotas frente a una fuente independiente con referencia conocida.
- Rendimiento de carga, picking y muestreo; comportamiento en ausencia de intersección.
- Error observado y limitaciones por resolución, nivel de detalle y perspectiva.

Si no se puede determinar la referencia vertical, se podrá estudiar una consulta de posición de superficie en el espacio de coordenadas nativo, pero no se publicarán desniveles ni distancias 3D en metros como magnitudes fiables.

### Fuentes oficiales de contraste altimétrico

La validación no debe limitarse a comparar el picking con el MDT, porque una intersección puede caer sobre una cubierta, vegetación u otro elemento elevado:

- **MDT05 del IGN/SCNE:** WCS `https://servicios.idee.es/wcs-inspire/mdt`, cobertura `Elevacion25830_5` (ETRS89 / UTM 30N) o `Elevacion4258_5` (ETRS89 geográfico). Paso de malla de 5 m. La documentación oficial del producto describe alturas ortométricas. Útil para contrastar puntos de terreno, no cubiertas.
- **MDS05 del IGN/SCNE:** WCS `https://wcs-mds.idee.es/mds`, cobertura `mds05` (5 m); el servicio declara también coberturas normalizadas de 2,5 m (`mdsn_v025`, `mdsn_e025`). Representa superficie con objetos, por lo que es una referencia más apropiada para intersecciones sobre edificios/vegetación. Su datum vertical y semántica exacta deben confirmarse en DescribeCoverage/metadatos antes de comparar cotas.
- La cobertura de tercera campaña MDS50cm/MDT50cm puede ofrecer mayor resolución donde esté publicada; la disponibilidad territorial y el estado de clasificación deben verificarse para Córdoba.

Metadatos y acceso oficial:
- [WCS MDT España — metadatos IDEE](https://www.idee.es/csw-codsi-idee/srv/api/records/spaignwcs_mdt)
- [Productos PNOA-LiDAR](https://pnoa.ign.es/web/portal/pnoa-lidar/productos-a-descarga)
- [Centro de descargas CNIG — modelos digitales de elevaciones](https://centrodedescargas.cnig.es/CentroDescargas/modelos-digitales-elevaciones)

## Modelo de cálculo propuesto

- Separar explícitamente distancia horizontal, diferencia vertical y distancia espacial.
- La distancia horizontal se calcula geodésicamente sobre la componente XY transformada a un CRS geográfico/proyectado apropiado.
- La diferencia vertical se calcula como `z2 - z1` solo con unidades y datum compatibles.
- La distancia 3D será `sqrt(d_horizontal² + delta_z²)` cuando las componentes estén en unidades métricas compatibles y la transformación no introduzca inconsistencias.
- El perfil requiere un muestreo regular o adaptativo de la malla; se documentará el espaciamiento y la interpolación.
- El área superficial requiere triángulos 3D o muestreo equivalente. No se debe presentar el área 2D del polígono como área de superficie 3D.
- La pendiente requiere normales de triángulos o derivadas de una superficie muestreada; se documentará el método y la escala.

## Interfaz y activación contextual

- Las herramientas 3D se muestran únicamente cuando el modo activo es 3D.
- Las herramientas 2D no se muestran como disponibles en 3D si no son compatibles.
- Cada herramienta tiene un estado de capacidad: disponible, disponible con limitaciones o no disponible.
- El control principal será común y compacto; el contenido del panel cambia según la vista y las capacidades verificadas.
- El usuario podrá cancelar y limpiar una medición; la navegación normal del visor se conserva fuera del modo de medición.
- Resultados con unidades, método, precisión/limitación y referencia espacial explícitos.
- No se presentarán coordenadas o cotas con decimales que sugieran precisión inexistente.

## Criterios de aceptación

- [ ] Issue #37 cerrado con evidencia empírica y documentación de CRS/unidades/referencias.
- [ ] Picking reproducible sobre varias superficies del tileset PNOA real.
- [ ] Contraste independiente de posiciones y cotas con error observado documentado.
- [ ] Matriz de capacidades que indique qué herramientas se pueden habilitar y cuáles quedan descartadas.
- [ ] Consulta de punto solo si la semántica de la coordenada está documentada.
- [ ] Distancia 3D y desnivel solo si las referencias horizontal y vertical son compatibles.
- [ ] Perfil solo si el muestreo de la superficie intermedia es reproducible y tiene error caracterizado.
- [ ] Superficie y pendiente solo si existe acceso a geometría 3D o muestreo con resolución/error documentados.
- [ ] Herramientas visibles solo en modo 3D y según su capacidad.
- [ ] Resultados accesibles, cancelables y con unidades/referencias claras.
- [ ] Tests unitarios de transformaciones/cálculos y tests de interacción.
- [ ] `npm run check`, `npm run build` y `./init.sh` correctos.
- [ ] Validación manual en navegador sobre el tileset PNOA real.

## Fuera de alcance

- Inferir semántica de edificios a partir de identificadores internos de tesela.
- Calcular alturas de edificios o cubiertas sin una base geométrica y datum vertical verificados.
- Usar las teselas PNOA como sustituto de un MDT/MDT estructurado sin demostrar equivalencia.
- Persistir mediciones, crear backend o base de datos.
- Cambiar MapLibre + deck.gl por Cesium u otro motor.
- Añadir dependencias de cálculo geométrico sin justificar necesidad y coste.

## Riesgos y estado

- **Bloqueo actual:** no existe evidencia suficiente de CRS, unidades, datum vertical, precisión ni rendimiento del picking PNOA real.
- La PR #38 integró diagnóstico de picking, no un motor de mediciones 3D.
- El Issue #37 se mantiene abierto para completar pruebas empíricas.
- Esta especificación define candidatos y puertas de aceptación; no significa que las seis herramientas estén técnicamente disponibles ni implementadas.
