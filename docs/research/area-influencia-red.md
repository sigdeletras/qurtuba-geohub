# Red a pie del CDAU: informe de generación y validación

- Especificación: [`docs/specs/area-influencia-red.md`](../specs/area-influencia-red.md) (Issue #225)
- Fecha: 2026-12-28; regenerada el 2026-12-29 con la regla general de conexión
- Estado: **apta con limitaciones**, aprobada por el mantenedor el 2026-12-29. Validación independiente: `accept` el 2026-12-30.

## Cómo se reproduce

```bash
uv run --directory data-pipeline qurtuba-build-red
uv run --directory data-pipeline python tests/red_referencia.py
```

La primera orden escribe `public/data/red/cdau-peatonal.json` y, en `data-pipeline/out/red/` (sin publicar; se cambia con `--review`), `informe.json`, `conexiones.geojson`, `cruces.geojson` y `muestra-cruces.geojson`. La segunda regenera los pares aleatorios del contraste. Dos ejecuciones seguidas del generador producen el mismo fichero.

| Dato | Valor |
|---|---|
| Origen | `tramo.geojson` del catálogo, SHA-256 `053f79d8…b915a`, datos a 2026-10-21 |
| Salida | 1.232.488 bytes; **451.044 bytes con gzip** (presupuesto: 1.500.000) |
| SHA-256 de la salida | `352e819c177adc60876a2f04ef92e1b762587232e110c0da7ed63980b36baf29` |

## Recuentos

| Medida | Valor |
|---|---|
| Tramos de origen | 15.486 |
| Excluidos | 320: 110 `AUTOVIA` (122,6 km) y 210 `ENLACE` (49,0 km) |
| Incluidos | 15.166 |
| Extremos sueltos unidos (≤ 0,5 m) | 367; separación máxima, 0,488 m |
| Conexiones en nodos (regla general) | 131: 114 nodos junto a línea y 17 vértices compartidos; separación máxima, 0,447 m |
| Tramos partidos en nodos | 1.106 |
| Nodos / aristas | 12.048 / 16.621 |
| Longitud total | 2.403,2 km |
| Componentes conexos | 21 |
| Componente principal | 2.290,0 km (**95,29 %**) |

Las longitudes se calculan en EPSG:25830 con vértices redondeados a 1 dm y se redondean hacia arriba por arista. El redondeo alarga la red un 0,035 % en conjunto.

La especificación cita 1.275 extremos sueltos a ≤ 0,5 m. Esa cifra cuenta también los que ya coinciden con un vértice del otro tramo, que aquí se resuelven partiéndolo. Los 367 son los que no tenían vértice común.

## Regla general de conexión

La primera versión de la red dejaba sin conectar dos casos que la especificación no preveía. El mantenedor los revisó en QGIS y **aprobó conectarlos el 2026-12-29, antes de fijar o calcular ningún recorrido de referencia**. Los umbrales no cambiaron.

| | Antes | Después |
|---|---|---|
| Nodo a ≤ 0,5 m de un tramo sin vértice allí | 114 sin conectar | 114 conectados |
| Vértice común que no es extremo de ninguno | 17 sin conectar | 17 conectados |
| Componentes | 29 | 21 |
| Componente principal | 95,07 % | 95,29 % |
| Portales cuya arista más cercana está en un componente secundario | 386 | 67 |

El tramo se hace pasar por el nodo, así que se desvía como máximo 0,447 m. La separación se mide antes de desviar ninguna línea. Después de conectar no ha aparecido ningún contacto nuevo; si apareciera al actualizar los datos, el generador no lo conectaría y lo señalaría en `informe.json`.

Cerro Muriano (304 portales), que antes quedaba aislado, está ahora en el componente principal.

### Conexiones con puentes o túneles

En 5 de las 131 conexiones interviene un tramo `PUENTE` o `TUNEL`. **Pueden ser pasos a distinto nivel conectados por error.** La regla aprobada no tiene excepciones. El mantenedor revisó las cinco el 2026-12-29, antes de calcular ningún recorrido de referencia, y decidió **mantenerlas todas** como pasos a pie al mismo nivel:

| Lugar (lat, lon) | Tramos | Indicio | Rodeo si no se conectara |
|---|---|---|---|
| 37,870467, −4,803813 | N-437 (`PUENTE`) y A-3050 | El punto está dentro del tramo del puente, a 34 y 8 m de sus extremos | 733 m |
| 37,859366, −4,790580 | A-3050 (`PUENTE`) y avenida de la Torrecilla | A 14 m de un extremo del puente | 3.153 m |
| 37,897460, −4,765926 | Avenidas de Carlos III e Igualdad (`TUNEL`) y Agrupación Córdoba | Los dos tramos de túnel se unen en ese punto | 526 m |
| 37,897527, −4,765872 | Avenidas de Carlos III e Igualdad (`TUNEL`) y Agrupación Córdoba | Igual que el anterior | 467 m |
| 37,912524, −4,722782 | Calle Universidad de Córdoba (`PUENTE`) y calle Astrónomo Edwin Hubble | A 6 m de un extremo del puente | Sin otra ruta |

El rodeo es la distancia por el resto de la red entre los dos tramos en ese punto: indica cuánto podría acortarse un recorrido si la conexión fuera falsa. Como `situacion` solo marca 29 tramos de la fuente como `PUENTE` o `TUNEL`, puede haber otros casos sin señalar.

## Componentes separados

| Componente | Longitud | Situación |
|---|---|---|
| 2.º | 80,1 km | Suroeste del término: N-331, CO-3304, caminos de Guadalcázar y Cuesta del Espino |
| Resto (19) | Hasta 6,3 km cada uno | Caminos, cortijos y grupos pequeños de calles |

- **El suroeste queda aislado por la exclusión de autovías y enlaces.** El mantenedor decidió el 2026-12-29 mantenerla por ahora, así que es una limitación aceptada: desde esa zona no se alcanza el resto de la ciudad. Antes de la regla general, el componente principal habría sido el 98,77 % sin excluir nada, el 98,20 % excluyendo solo `AUTOVIA` y el 98,31 % excluyendo solo `ENLACE`. No se ha comprobado si existe un paso a pie real que el CDAU clasifique como enlace.
- De los 43.894 portales y puntos kilométricos del CDAU, 307 están a más de 50 m de la red y 67 tienen como arista más cercana una de un componente secundario.

## Cruces que no se conectan

Quedan **203 cruces sin vértice común** ni un nodo a ≤ 0,5 m, en otros tantos pares de tramos. Son los mismos que antes de la regla general. La cifra exploratoria de la especificación (615) se midió sin excluir tipos de vía, sin unir extremos y contando también los nodos junto a línea.

La primera versión de este informe citaba además 2 solapes. Era un error de clasificación: sus dos extremos están en nodos comunes, así que ya estaban conectados.

**Muestra de 50** (`data-pipeline/out/red-regla-general/muestra-cruces.geojson`, semilla 225): **no revisada** por decisión del mantenedor (2026-12-29). Se extrajo de los 203 cruces después de aplicar la regla general y sustituye a la primera muestra, que incluía 15 nodos junto a línea ya conectados.

### Prueba revertida: conectar los 203 cruces

El 2026-12-29, después de calcular los recorridos de referencia, el mantenedor aprobó conectar todos los cruces. **Lo revirtió el mismo día al ver el efecto:**

- De 954 pares aleatorios alcanzables, 178 (19 %) salían más cortos: 115 m de mediana y 12,0 km como máximo.
- 28 de los cruces afectan a un `PUENTE` o `TUNEL`, y 107 a una vía de tipo `CARRETERA`. En 58 de los 178 pares el camino pasaba de una vía a otra en un cruce con puente o túnel.
- No conectaba ninguna zona nueva: seguían siendo 21 componentes.
- Los 12 recorridos de referencia no cambiaban de camino, así que no servían para comprobar la regla.

La red publicada es la anterior a esa prueba, idéntica byte a byte.

## Tipos de vía incluidos

Los 43 tipos restantes están en `informe.json`. Los tramos con nombre `A-*` son todos `CARRETERA`: A-431 (107), A-3050 (63), A-3051 (40) y A-309 (16). No hay nombres `E-*`.

También quedan incluidas carreteras `N-*`, que la especificación no pedía listar: 405 tramos con nombre N-IV, N-331, N-432 o N-437. No se ha comprobado si tienen arcén o si permiten el paso a pie.

## Contraste del cálculo

- 1.000 pares aleatorios a menos de 45 m de la red (semilla 225): 955 alcanzables y 45 en componentes distintos. Otros 60 pares, con puntos entre 40 y 400 m, cubren el caso «sin red cercana».
- Referencia: Dijkstra en Python con localización por fuerza bruta, sin índice espacial (`data-pipeline/tests/red_referencia.py`). Diferencia máxima con TypeScript: **menos de 1 mm** (tolerancia: 1 m). Los estados coinciden en todos los pares.
- Ninguna distancia por red es menor que la línea recta (tolerancia: 0,5 m).

El contraste respalda que el cálculo es correcto **sobre esta red**: la referencia usa sus mismas aristas y longitudes. No dice nada sobre si la red representa bien la ciudad: eso depende de los recorridos de referencia.

## Tiempos

Node.js 26 en un Intel Core i7-9750H, sin navegador:

| Operación | Mediana | Máximo |
|---|---|---|
| Leer el JSON | 6 ms | 7 ms |
| Validar y construir los índices | 18 ms | 42 ms |
| Calcular hasta 1.000 m (1.060 orígenes) | 0,1 ms | 1,4 ms |

Navegador en el equipo de escritorio (Windows, 12 hilos), el 2026-12-29, sobre una compilación de producción servida en local; cálculo a 1.000 m desde 500 orígenes con red:

| Operación | Chromium 150 (VS Code) | Chrome 159 |
|---|---|---|
| Leer el JSON (mediana de 5) | 10,3 ms | 5,3 ms |
| Validar e indexar (mediana de 5) | 65,7 ms | 36,1 ms |
| Primer cálculo | 4,4 ms | 2,4 ms |
| Cálculo, mediana / percentil 95 | 0,2 / 1,8 ms | 0,1 / 1,0 ms |
| Cálculo, máximo | 4,4 ms | 3,0 ms |

No se incluye la descarga: se midió en local y sin gzip.

**Móvil: no medido**, por decisión del mantenedor el 2026-12-29. El plan de verificación de la especificación lo pedía; no hay datos sobre el comportamiento en teléfonos.

## Recorridos de referencia

Fijados por el mantenedor el 2026-12-29, antes del primer cálculo, con la ruta a pie de Google Maps como medio independiente (distancias redondeadas por el servicio). Los puntos de los recorridos 2 a 12 los propuso el agente a partir de portales del CDAU y la capa de ferrocarril DERA, sin consultar la red; los del 1, por nombre de lugar.

| N.º | Recorrido | Zona | Referencia | Red | Desviación |
|---|---|---|---|---|---|
| 1 | Puerta del Puente → Calahorra (Puente Romano) | Río | 400 m | 428 m | +7,0 % |
| 2 | Campo de la Verdad → Ribera (Puente de Miraflores) | Río | 1.000 m | 995 m | -0,5 % |
| 3 | Plaza de Andalucía → Vallellano (Puente de San Rafael) | Río | 1.100 m | 1.149 m | +4,4 % |
| 4 | El Higuerón → Llanos del Castillo | Vías | 750 m | 790 m | +5,4 % |
| 5 | Villarrubia, a ambos lados de la vía | Vías | 600 m | 1.496 m | +149,4 % |
| 6 | Alcolea → Ribera Baja | Vías | 650 m | 663 m | +2,0 % |
| 7 | Cardenal Herrero → Corredera | Casco | 1.000 m | 971 m | -2,9 % |
| 8 | Tendillas → Cairuán | Casco | 750 m | 779 m | +3,9 % |
| 9 | San Lorenzo → Conde de Priego | Casco | 800 m | 779 m | -2,7 % |
| 10 | Cerro Muriano: Santa Bárbara → Hermandades del Trabajo | Periferia | 950 m | 952 m | +0,2 % |
| 11 | Encinarejo | Periferia | 750 m | 752 m | +0,2 % |
| 12 | Las Jaras | Periferia | 900 m | 911 m | +1,3 % |

**11 de 12 con desviación ≤ 10 %** (se exigen 10).

### Puntos de los recorridos

Coordenadas en WGS84 (latitud, longitud). «Por dónde» resume la ruta de referencia anotada al fijar cada recorrido.

| N.º | Origen | Destino | Por dónde |
|---|---|---|---|
| 1 | 37.8772, -4.7791 | 37.8752, -4.7767 | Puente Romano |
| 2 | 37.874751, -4.774850 | 37.880765, -4.772975 | Acera Mira al Río |
| 3 | 37.869746, -4.779995 | 37.876853, -4.785278 | A-431 |
| 4 | 37.869389, -4.853680 | 37.863455, -4.850864 | Av. Principal |
| 5 | 37.848585, -4.918890 | 37.844953, -4.916549 | C. Río Volga |
| 6 | 37.935843, -4.668693 | 37.932032, -4.669194 | Ctra. de Madrid, C. Cabo Carmona Chamizo, Cam. del Azud |
| 7 | 37.879735, -4.780199 | 37.883768, -4.774437 | C. de Ambrosio de Morales |
| 8 | 37.884204, -4.779381 | 37.879983, -4.783926 | C. Sevilla |
| 9 | 37.888191, -4.769148 | 37.889752, -4.775749 | C. Moriscos |
| 10 | 38.000641, -4.767878 | 37.998849, -4.774319 | C. Acera Santa Bárbara, C. Hermandades del Trabajo |
| 11 | 37.832496, -4.929781 | 37.831729, -4.923325 | C. Félix Rodríguez de la Fuente, P.º Pablo Iglesias |
| 12 | 37.968645, -4.846563 | 37.968834, -4.839180 | C. Ribera del Coto |

**Recorrido 5: faltan enlaces en el CDAU.** La referencia cruza la vía junto a la calle U (PP-V.1), en 37,847239, −4,916783, y la red llega hasta ella desde el origen (309 m). El fallo está al sur: del extremo de la calle U al destino hay 88 m en recta y 1.218 m por la red, porque las calles del sector PP-V.1 no conectan con la calle U ni con el camino que sale de ella. Hay huecos de 12 a 17 m, muy por encima del umbral de 0,5 m. Simulando un enlace de 16,5 m entre el camino y la calle Q, la distancia sería de unos 681 m (+14 %). No se corrige la geometría del CDAU (fuera de alcance) ni se cambia el umbral.

**Cruces de vía comprobados.** El mantenedor confirmó el 2026-12-29, sobre imagen de satélite, que hay paso real donde la red cruza la vía en los recorridos 4 (avenida Principal), 5 (avenida de la Pedanía), 6 (travesía N-IV) y 10 (Santa Bárbara, espalda).

**Cruces de río confirmados.** El mantenedor confirmó el 2026-12-29 que los recorridos 1 a 3 cruzan el Guadalquivir correctamente por los puentes Romano, de Miraflores y de San Rafael. Con los cruces de vía ya comprobados, se cumple el criterio «ningún recorrido atraviesa una barrera sin paso».

## Limitaciones conocidas

- Los cruces sin vértice común ni nodo cercano no se conectan. Donde sean cruces reales, la distancia sale mayor o el destino aparece como no alcanzable.
- La red une extremos, nodos y vértices comunes sin conocer su nivel. Una coincidencia en planta entre vías a distinta altura se trata como conexión y puede acortar recorridos. El mantenedor revisó y mantuvo las 5 con `PUENTE` o `TUNEL`; puede haber otras sin marcar en la fuente.
- El CDAU es un callejero: pueden faltar sendas, pasos por parques y pasarelas. No se ha medido cuántos.
- El suroeste del término (80 km de red) no está conectado con el resto, por la exclusión de autovías y enlaces.
- No hay atributos de acceso: puede incluir vías privadas y carreteras sin arcén ni acera.
- Los huecos de más de 0,5 m entre calles que en realidad conectan no se cierran (recorrido 5): la distancia sale mayor o el destino aparece como no alcanzable.
- Un punto se enlaza siempre con la arista más cercana, aunque pertenezca a un componente aislado y haya otra conectada algo más lejos.
- El acceso de hasta 50 m entre el punto y la red es recto y puede atravesar edificios o barreras.
- No se tienen en cuenta aceras, pasos de peatones, escaleras ni pendientes.

## Conclusión

**Apta con limitaciones.** Aprobada por el mantenedor el 2026-12-29. Validación independiente: `accept` el 2026-12-30.

La red de tramos del CDAU sirve para calcular distancias a pie **aproximadas**, como base de la herramienta «Área de influencia». No sirve para mediciones exactas ni para afirmar que un recorrido es practicable.

**A favor**

- 11 de 12 recorridos de referencia con desviación ≤ 10 % (se exigían 10); en esos 11, el máximo es 7 %.
- Ningún recorrido atraviesa una barrera sin paso; los cruces de río y de vía los confirmó el mantenedor.
- El recorrido restante se explica por enlaces que faltan en el CDAU.
- El cálculo coincide con la referencia independiente en Python y responde en pocos milisegundos en escritorio.

**Alcance de la evidencia**

- La referencia es la ruta a pie de Google Maps: otra red, no una medición sobre el terreno, con distancias redondeadas.
- Doce recorridos, de 400 a 1.100 m, no permiten estimar el error en todo el municipio.
- La muestra de 50 cruces sin vértice común **no se ha revisado**: no se sabe cuántos de los 203 son intersecciones perdidas.
- No se ha medido en móvil.

**Condiciones para la unidad 2**

1. La interfaz debe presentar las distancias como aproximadas y enlazar las limitaciones.
2. «0 elementos» o «no alcanzable» no pueden presentarse como prueba de que no hay nada cerca: un enlace ausente puede alargar mucho el camino, como en el recorrido 5 (+149 %).
3. Medir en móvil antes de publicar la herramienta.
