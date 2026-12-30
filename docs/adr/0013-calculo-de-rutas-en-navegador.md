# ADR 0013: cálculo de rutas en el navegador sobre un grafo derivado

- Estado: aceptado por el mantenedor el 2026-12-30 (Issue #225; propuesto en la PR #256)
- Fecha: 2026-12-28
- Contexto: ADR 0001, ADR 0005, ADR 0007 y ADR 0012
- Alcance: cálculo de distancias por la red de calles y origen de los datos de esa red

## Contexto

La herramienta «Área de influencia» necesita saber qué elementos están a una distancia dada andando por las calles, no en línea recta. Eso exige una red conectada y un algoritmo de caminos mínimos.

El ADR 0001 excluye un servidor propio y una base de datos en la v1. El catálogo ya publica los tramos del CDAU (CC BY 4.0), pero son líneas para dibujar: no están partidos en las intersecciones, tienen extremos y nodos que no llegan a tocar la calle contigua y no declaran por dónde se puede andar.

## Decisión

1. **Cálculo en el navegador.** Las distancias se calculan en el cliente, sin servicio externo de rutas ni servidor propio. Ningún origen consultado por el visitante sale de su navegador.
2. **Grafo derivado y precalculado.** El pipeline de Python genera, a partir de la capa publicada, un fichero estático con nodos y aristas en EPSG:25830. La generación es determinista, comprueba el SHA-256 del origen y no escribe nada si falla una validación. El navegador no repara topología.
3. **CDAU como fuente inicial.** La red usa solo los tramos del CDAU. El fichero declara que es un producto modificado y conserva la atribución. No es una capa del catálogo.
4. **OpenStreetMap, pendiente de decisión propia.** Puede cubrir lo que falta en el CDAU (sendas, parques, pasarelas), pero su licencia ODbL impone condiciones a las bases de datos derivadas. Incorporarlo requiere otro ADR.
5. **Sin sustitutos silenciosos.** Si no hay red cerca o el destino no está conectado, el resultado lo dice. Nunca se devuelve la línea recta como si fuera una distancia por red.
6. **Sin dependencias nuevas.** El algoritmo (Dijkstra con corte por distancia) y el índice espacial son código propio, sin DOM, para poder ejecutarse en un Web Worker.

ADR 0001 se mantiene. La tabla de módulos del ADR 0012 se actualizará cuando la herramienta tenga interfaz.

## Consecuencias

- Sin coste de operación, claves ni límites de uso, y sin depender de terceros en tiempo de ejecución.
- El visitante descarga la red completa del municipio la primera vez que use la herramienta. El presupuesto es de 1,5 MB con gzip.
- La calidad del resultado queda limitada por el CDAU: sin atributos de acceso, aceras ni pendientes, y con intersecciones que pueden no tener nodo.
- Hay que regenerar la red cada vez que se actualicen los tramos del catálogo; una prueba falla si no coinciden.
- Otros modos (bicicleta, vehículo) o el cálculo de tiempos necesitarían atributos que esta fuente no tiene.

## Alternativas consideradas

- **Servicio externo de rutas (OSRM, Valhalla, openrouteservice u otro).** Se descarta: añade una dependencia en tiempo de ejecución, condiciones de uso y el envío de la ubicación consultada a un tercero.
- **Servidor propio con pgRouting u otro motor.** Se descarta por el ADR 0001.
- **Construir el grafo en el navegador desde la capa publicada.** Se descarta: descarga los 8,3 MB del GeoJSON, repite el trabajo en cada visita y deja las reglas de unión sin revisar.
- **Usar OpenStreetMap desde el principio.** Se aplaza por la decisión de licencia y porque primero se quiere saber si basta con la fuente ya publicada.
- **Distancia en línea recta.** Se descarta como resultado: ignora el río, las vías férreas y el trazado de las calles.

- **Conectar todos los cruces sin vértice común.** Se aprobó y se revirtió el 2026-12-29: acortaba el 19 % de los pares aleatorios, hasta 12 km, y unía puentes y túneles con las vías que cruzan.

## Cuestiones abiertas

- Si la red del CDAU basta para la herramienta completa. La validación de la unidad 1 concluyó «apta con limitaciones» (`docs/research/area-influencia-red.md`): sirve para distancias aproximadas.
- Cuántos de los 203 cruces sin vértice común ni nodo cercano son intersecciones reales. Por ahora no se conectan y no se ha revisado la muestra. Las 5 conexiones en las que interviene un puente o un túnel se revisaron y se mantienen.
