# Feature Implementation Spec: Área de influencia, unidad 1 (red a pie)

## Metadatos

- Id: `area-influencia-red`
- Área: datos / visor
- Nivel: **L2** (mediciones, topología y CRS). Requiere aprobación humana y validación independiente con `feature-validator` en otra sesión.
- Estado de la especificación: **aprobada por el mantenedor el 2026-12-28**; regla de conexión en nodos añadida con su aprobación el 2026-12-29 (ver «Cambios aprobados»)
- Dependencias: `alta-catalogo-cdau` (`accepted`)
- Issue: [#225](https://github.com/sigdeletras/qurtuba-geohub/issues/225)

## Cambios aprobados

**2026-12-29, regla general de conexión.** Tras revisar el informe de generación, el mantenedor aprobó conectar dos casos que las reglas iniciales no cubrían:

- **Nodo junto a línea** (114 casos): un punto donde ya se unen varios tramos está a ≤ 0,5 m de otro que no tiene vértice allí.
- **Vértice interior compartido** (17 casos): dos tramos tienen un vértice común que no es extremo de ninguno.

Se decidió antes de fijar o calcular ningún recorrido de referencia. Afecta al escenario 9 y a los pasos 4 a 7 de la generación. Los umbrales no cambian. Los cruces sin vértice común y sin un nodo a ≤ 0,5 m siguen sin conectarse (escenario 3). La exclusión de `AUTOVIA` y `ENLACE` se mantiene por ahora, y con ella el aislamiento de 80 km de red en el suroeste.

**2026-12-29, conexión de los 203 cruces sin vértice común: aprobada y revertida el mismo día.** Después de calcular los recorridos de referencia, el mantenedor aprobó conectar también todos los cruces y, al ver el efecto, lo revirtió. En pares aleatorios, el 19 % de las distancias salía más corta, hasta 12 km, y quedaban unidos puentes y túneles con las vías que cruzan. El escenario 3 vuelve a su redacción anterior. La muestra de 50 cruces sigue pendiente de clasificar.

**2026-12-29, omisiones en la verificación.** El mantenedor decidió no clasificar la muestra de 50 cruces sin vértice común y no medir tiempos en móvil. Ambas quedan como no realizadas, no como superadas.

## Objetivo

Construir y verificar una red transitable a pie a partir de los tramos del CDAU, y un módulo que calcule en el navegador la distancia recorriendo calles desde un origen. Es la base de la herramienta «Área de influencia»: saber qué elementos de las capas cargadas están a una distancia dada andando.

Esta unidad **no tiene interfaz**. Su resultado es saber, con evidencia, si los tramos CDAU sirven para este cálculo.

## Contexto de la herramienta completa

| Unidad | Contenido | Estado |
|---|---|---|
| 1 | Red a pie y cálculo de distancias (esta especificación) | propuesta |
| 2 | Origen (clic, buscador, edificio), distancia, capas de puntos, recuento y tabla en Explorador y Gemelo urbano | sin especificar |
| 3 | Capas poligonales y lineales | sin especificar |

Decisiones del mantenedor (2026-12-28): la distancia es a pie por las calles; solo se usa la capa de tramos; OpenStreetMap queda como posible fuente futura; se empieza por la red; se cuentan las capas que el usuario tenga cargadas.

Reglas previstas para las unidades 2 y 3, **no aprobadas**, que condicionan el diseño de la red:

- Polígonos: cuentan si se alcanza su borde; 0 m si el origen está dentro.
- Lineales recorribles (carril bici): distancia al punto más cercano y metros alcanzables.
- Líneas de bus: solo cuentan por sus paradas. No hay capa de líneas en el catálogo.

Por ello la red debe conservar la geometría de cada arista, no solo su longitud.

## Fuera de alcance

- Interfaz, mapa, isócronas dibujadas y cambios en los visores.
- Tiempos de recorrido, pendientes, bicicleta, vehículo y transporte público.
- OpenStreetMap, servicios externos de rutas y dependencias nuevas.
- Corregir a mano la geometría del CDAU o modificar las capas del catálogo.

## Escenarios de aceptación

1. **Dado** el `tramo.geojson` publicado, **cuando** se ejecuta el generador dos veces, **entonces** produce el mismo fichero byte a byte, con procedencia, licencia y recuentos.
2. **Dado** un tramo que termina en un vértice intermedio de otro, **cuando** se genera la red, **entonces** el segundo se parte y ambos quedan conectados.
3. **Dado** dos tramos que se cruzan sin vértice común ni un nodo a ≤ 0,5 m (posible paso a distinto nivel), **entonces** no se conectan.
4. **Dado** un tramo de autovía o enlace, **entonces** no forma parte de la red.
5. **Dado** un origen a menos de 50 m de una arista, **cuando** se calculan distancias, **entonces** el origen se proyecta sobre la arista (no sobre el nodo más cercano) y se suma el acceso en línea recta.
6. **Dado** un origen a más de 50 m de la red, **entonces** el módulo devuelve «sin red cercana» y ninguna distancia.
7. **Dado** un destino en un componente no conectado con el origen, **entonces** se devuelve «no alcanzable», nunca una distancia en línea recta.
8. **Dado** cualquier par origen-destino alcanzable, **entonces** la distancia por red no es menor que la distancia en línea recta (tolerancia 0,5 m).
9. **Dado** un nodo situado a ≤ 0,5 m de un tramo sin vértice en ese punto, o un vértice común a dos tramos que no es extremo de ninguno, **cuando** se genera la red, **entonces** los tramos se parten ahí y quedan conectados. *(Añadido el 2026-12-29.)*

Los umbrales de este documento (50 m, 0,5 m y los de la verificación) quedan aprobados con la especificación. Cambiarlos requiere nueva aprobación.

## Estado del repositorio

Inspeccionado: `territorial/cdau.py`, `viewer-measurements-2d.ts`, `data-pipeline/pyproject.toml`, `.pre-commit-config.yaml`, ADR 0001 y 0012 y las capas publicadas.

- `public/data/catalogo/cdau/cdau-callejero/tramo.geojson`: 15.486 LineString en EPSG:4326 con 6 decimales, derivado de EPSG:4258. CC BY 4.0, atribución «Fuente: Callejero Digital de Andalucía Unificado (CDAU)».
- `projectToUtm30` (`src/viewer-measurements-2d.ts:22`) convierte WGS84 a EPSG:25830.
- `shapely` y `pyproj` ya son dependencias de Python.

Mediciones exploratorias del 2026-12-28 en EPSG:25830, redondeando nodos a 0,1 m, **sin filtrar por tipo de vía**:

| Medida | Valor |
|---|---|
| Longitud total | 2.573,9 km |
| Red sin tratar | 503 componentes; el mayor, 90,56 % de la longitud |
| Partiendo en vértices compartidos | 16.675 aristas; 102 componentes; el mayor, 97,31 % |
| Extremos sueltos a ≤ 0,5 m de otra línea, antes de partir | 1.275 (≤ 2 m: 1.287) |
| Pares de tramos que se cruzan sin extremo común | 615 |

No se ha comprobado: cuántos de esos 615 cruces son puentes o túneles y cuántos intersecciones sin nodo; ni la cobertura peatonal real (parques, pasarelas, sendas).

## Enfoque técnico

### Generación (Python, sin conexión)

Módulo `qurtuba_geohub_data.territorial.red`, orden `qurtuba-build-red`.

1. Lee el `tramo.geojson` publicado y verifica su SHA-256 contra `public/data/catalogo/index.json`.
2. Reproyecta a EPSG:25830. Todas las longitudes se calculan en ese CRS; no se usa el atributo `longitud`.
3. Excluye `nom_tip_vi` en `AUTOVIA` y `ENLACE`. La lista es explícita y queda registrada en la salida con el número de tramos excluidos. El informe lista los tipos restantes con nombres de vía `A-*` o `E-*` para revisión.
4. Une extremos sueltos situados a ≤ 0,5 m de una línea, partiendo esta. Cada unión se cuenta.
5. Conecta en cada nodo (extremo de tramo o vértice común a varios) los tramos situados a ≤ 0,5 m que no pasan por él: inserta el nodo como vértice del tramo. La separación se mide antes de desviar ninguna línea, para que el resultado no dependa del orden ni se acumulen desvíos. Cada conexión se cuenta y se marca si interviene un `PUENTE` o `TUNEL`.
6. Parte los tramos en los nodos: extremos de tramo y vértices comunes a dos o más tramos.
7. No conecta los cruces sin vértice común ni un nodo a ≤ 0,5 m. El informe genera un GeoJSON de revisión (en `data-pipeline/out/`, no se publica).
8. Conserva los componentes no principales y los marca.
9. Escribe de forma determinista y atómica; si una validación falla, no escribe nada.

### Formato de salida

`public/data/red/cdau-peatonal.json`: metadatos (versión de esquema, fuente, licencia, atribución, fecha de los datos, SHA-256 del origen, CRS, parámetros y recuentos) y arrays compactos de nodos y aristas en EPSG:25830, con coordenadas y longitudes enteras en decímetros. Cada arista conserva sus vértices intermedios y el `id_tramo` de origen.

Presupuesto: **≤ 1,5 MB comprimido con gzip**. Si no cabe, detenerse y consultar.

No se da de alta en `index.json`: es un derivado interno, no una capa del catálogo. La atribución CDAU indica que es un producto modificado.

### Cálculo (TypeScript)

`src/red-peatonal.ts`, sin acceso al DOM ni a MapLibre:

- carga y valida el fichero (rechaza versión de esquema o CRS distintos);
- proyecta el origen con `projectToUtm30` y lo sitúa sobre la arista más cercana (índice espacial de rejilla);
- Dijkstra con cola de prioridad propia y corte en la distancia máxima;
- devuelve la distancia a un punto de destino (enlazado igual que el origen) y los tramos de arista alcanzados, incluidos los parciales.

Se prevé usarlo en un Web Worker en la unidad 2; aquí el módulo solo debe ser apto para ello.

## Cambios de ficheros previstos

| Fichero | Cambio |
|---|---|
| `data-pipeline/src/qurtuba_geohub_data/territorial/red.py` | nuevo |
| `data-pipeline/pyproject.toml` | nueva orden `qurtuba-build-red` |
| `data-pipeline/tests/test_territorial_red.py` | nuevo |
| `public/data/red/cdau-peatonal.json` | nuevo, generado |
| `src/red-peatonal.ts`, `src/red-peatonal.test.ts` | nuevos |
| `docs/adr/0013-calculo-de-rutas-en-navegador.md` | nuevo, propuesto |
| `docs/research/area-influencia-red.md` | informe de validación de la red |
| `CONTEXT.md` | términos «red a pie», «distancia por red», «área de influencia» |

**ADR:** se propone el 0013 porque fija algo duradero: rutas calculadas en el navegador sobre un grafo derivado, sin servicio externo, con CDAU como fuente inicial y OSM pendiente de decisión propia (licencia ODbL). ADR 0001 se mantiene. La tabla de módulos del ADR 0012 cambiará en la unidad 2, no aquí.

Sin impacto visual. `AGENTS.md` y `DESIGN.md` no cambian.

## Tareas

1. Redactar el ADR 0013.
2. Generador y pruebas con geometrías sintéticas (escenarios 2, 3, 4, 7 y 9).
3. Generar la red; revisar el informe de cruces y componentes.
4. Módulo TypeScript y pruebas (escenarios 5 a 8).
5. **Punto de control:** acordar con el mantenedor los recorridos de referencia antes de ejecutar el cálculo sobre ellos.
6. Validar, documentar el resultado y concluir: apta, apta con limitaciones o no apta.

## Plan de verificación

Automática:

- `uv run --directory data-pipeline pytest`, `ruff check`, `ruff format --check`, `mypy src`.
- `npm run check`, `npm run build`, `./init.sh`.
- Propiedad del escenario 8 sobre 1.000 pares aleatorios con semilla fija.
- Contraste de los resultados TypeScript con un Dijkstra de referencia en Python (tolerancia 1 m).

Empírica:

- **12 recorridos de referencia** elegidos por el mantenedor, con distancia medida por un medio independiente (medición sobre ortofoto o recorrido real). Al menos: 3 cruces del Guadalquivir, 3 cruces de vías férreas, 3 en casco histórico y 3 en periferia.
- Criterio de aceptación: ningún recorrido atraviesa una barrera sin paso; al menos 10 de 12 con desviación ≤ 10 %; las restantes, explicadas.
- Muestra revisada de 50 de los cruces sin vértice común, clasificados como paso a distinto nivel o intersección perdida.
- Tiempo de carga y cálculo a 1.000 m, medido en escritorio y móvil.

## Riesgos

| Riesgo | Efecto | Tratamiento |
|---|---|---|
| Intersecciones sin nodo entre los 615 cruces | Distancias exageradas | Revisar la muestra; si son frecuentes, definir regla y pedir aprobación |
| Conexiones falsas a distinto nivel | Atraviesa vías o río | No unir cruces sin nodo; listar las conexiones con `PUENTE` o `TUNEL`; recorridos de referencia |
| Faltan sendas, parques y pasarelas | Distancias exageradas | Documentarlo; valorar OSM en unidad futura |
| Carreteras sin arcén incluidas | Recorridos no practicables | Limitación declarada; revisar tipos |
| Sin atributos de acceso | Vías privadas incluidas | Limitación declarada |
| La red no supera la validación | No se puede continuar | Resultado válido: informar y decidir sobre OSM |

## Evidencia a registrar

Informe de generación (recuentos, componentes, exclusiones, uniones), tamaño comprimido, tabla de recorridos con referencia y desviación, muestra de cruces y tiempos.

## Lista para el validador

- [ ] La salida es reproducible y declara procedencia, licencia y modificación.
- [ ] Las longitudes se calculan en EPSG:25830.
- [ ] No hay conexiones en cruces sin vértice común ni un nodo a ≤ 0,5 m.
- [ ] Ningún resultado usa la línea recta como sustituto de la red.
- [ ] Recorridos de referencia independientes y acordados antes del cálculo.
- [ ] Las limitaciones están documentadas y no se presentan como resueltas.
- [ ] Sin dependencias, servicios ni cambios de interfaz.

## Modelo recomendado para la implementación

`opus` (`claude-opus-5-6`), effort alto: topología, CRS y criterios de validación. Los tests sintéticos y la documentación podrían delegarse en `sonnet` (`claude-sonnet-5-6`), effort medio. Escalar si los cruces sin nodo exigen una regla geométrica nueva.
