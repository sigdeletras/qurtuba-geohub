# Aplicaciones y análisis temáticos territoriales

- **Estado:** línea conceptual documentada; pendiente de priorización y especificación de cada aplicación.
- **Ámbito:** Analizar, en relación con Datos y Explorar.
- **Trazabilidad:** Issue [#197](https://github.com/sigdeletras/qurtuba-geohub/issues/197).
- **Naturaleza:** orientación de producto. No constituye una especificación funcional, una decisión de arquitectura ni un compromiso de implementación.

## 1. Propósito

Qurtuba GeoHub quiere contribuir a **conocer Córdoba a través de sus datos geográficos públicos**. Esta línea propone transformar los recursos disponibles en el catálogo en conocimiento territorial mediante análisis espaciales, indicadores, mapas temáticos y aplicaciones interactivas que ayuden a comprender la ciudad y sus barrios.

La finalidad no es acumular visores ni reproducir un observatorio estadístico generalista. Cada aplicación debe responder a una pregunta territorial concreta y mostrar qué información, métodos y evidencias permiten responderla.

La línea también permitirá hacer visible el potencial de reutilización de los datos públicos: qué se puede conocer al relacionar fuentes, qué información está dispersa y qué lagunas o limitaciones impiden profundizar en determinados análisis. Esta lectura se presentará de forma descriptiva y sustentada en evidencias, sin convertir la plataforma en un instrumento de valoración política o institucional.

## 2. Principio rector: primero los datos disponibles

**Las aplicaciones se derivan de los recursos geográficos públicos efectivamente disponibles y reutilizables en el catálogo.**

El catálogo es el punto de partida y condiciona el alcance analítico. No se diseñarán aplicaciones suponiendo que existen datos que todavía no están publicados, ni se incorporarán indicadores por el mero hecho de aparecer en un marco de referencia.

La secuencia de trabajo será:

1. Identificar y caracterizar los datasets y recursos publicados en el catálogo.
2. Examinar su contenido, cobertura espacial, escala, resolución, fecha, calidad, licencia y condiciones de uso.
3. Detectar relaciones entre recursos y preguntas territoriales que puedan abordarse con ellos.
4. Seleccionar métodos e indicadores compatibles con la información disponible.
5. Generar productos analíticos reproducibles y documentados.
6. Presentar los resultados mediante mapas, gráficos, indicadores y explicaciones.

Una fuente externa solo podrá alimentar una aplicación cuando se incorpore previamente al catálogo o quede registrada mediante el mecanismo de procedencia que corresponda, y se hayan comprobado sus condiciones de acceso, procesamiento, publicación y atribución. La existencia de un enlace no implica permiso para descargar, almacenar, transformar o redistribuir sus datos.

No se crearán datos, desagregaciones ni precisiones espaciales que las fuentes no permitan justificar.

## 3. Relación con el modelo de plataforma

Esta línea desarrolla el ámbito **Analizar** y se apoya en los otros ámbitos:

- **Datos:** descubre datasets, recursos, productores, licencias, fechas, cobertura y procedencia.
- **Analizar:** identifica preguntas, aplica metodologías y genera indicadores y productos analíticos.
- **Explorar:** ofrece la experiencia cartográfica y la consulta territorial, reutilizando el visor y sus capacidades cuando resulte adecuado.
- **Cuaderno:** puede documentar metodologías, resultados, limitaciones y aprendizajes que tengan valor divulgativo o técnico.

El catálogo conserva su función de inventario y acceso a los datos. El observatorio del catálogo caracteriza la propia oferta de información; las aplicaciones temáticas utilizan esa información para estudiar fenómenos de Córdoba. Son capacidades complementarias y no deben confundirse.

Las aplicaciones no requieren un visor independiente por tema. Se priorizará la reutilización del visor único, de los componentes de visualización y de los patrones de dashboard con mapa enlazado descritos en la guía de diseño geoespacial.

## 4. Referencias metodológicas

La **Agenda Urbana Española (AUE)** será una referencia para descubrir fenómenos urbanos, consultar indicadores reconocidos y estudiar definiciones, fórmulas, fuentes, métodos de cálculo y valores de referencia.

Su utilidad se concentra en:

- Los diez objetivos estratégicos como marco para explorar dimensiones del desarrollo urbano.
- Los Datos Descriptivos como referencia para caracterizar y contextualizar municipios.
- Los Indicadores de Seguimiento y Evaluación como referencia para conocer metodologías de medición y seguimiento.
- Las fichas metodológicas, fuentes y criterios estadísticos asociados a los indicadores.
- La experiencia del Atlas Digital de las Áreas Urbanas para explorar indicadores y comparar ámbitos territoriales.

La AUE **no se replicará como catálogo cerrado de indicadores ni como estructura obligatoria de Qurtuba**. Sus objetivos y categorías serán referencias temáticas flexibles. Una aplicación podrá ser transversal a varios objetivos y también podrá abordar cuestiones que no estén contempladas expresamente en ellos.

La disponibilidad de datos de Córdoba determinará qué indicadores pueden calcularse. Las definiciones oficiales se adaptarán solo cuando se documente la equivalencia o la diferencia metodológica; no se atribuirá a un resultado local la condición de indicador AUE si no reproduce su definición y método.

Los umbrales se clasificarán según su naturaleza:

- **Estadísticos:** posición respecto a una distribución de referencia, como cuartiles o mediana.
- **Metodológicos:** parámetros adoptados para ejecutar un análisis, como distancias de servicio o intervalos de clasificación.
- **Normativos o estratégicos:** valores establecidos por una norma, plan o instrumento de referencia.

Un cuartil no es por sí mismo un estándar de calidad urbana. Tampoco se trasladarán umbrales entre servicios distintos sin justificar su pertinencia. Toda comparación externa deberá comprobar compatibilidad de definición, periodo, escala, unidad y población de referencia.

Referencias:
- [Agenda Urbana Española](https://www.aue.gob.es/).
- [Atlas Digital de las Áreas Urbanas](https://atlasau.mitma.gob.es/).

## 5. Criterios para seleccionar una aplicación

Una oportunidad de análisis se valorará, al menos, según los siguientes criterios:

1. **Disponibilidad:** existen en el catálogo los recursos necesarios o sus fuentes están registradas y pueden incorporarse conforme a las reglas del proyecto.
2. **Suficiencia:** los datos tienen atributos, geometría, cobertura y resolución adecuadas para la pregunta.
3. **Compatibilidad:** las fuentes pueden relacionarse espacial, semántica y temporalmente sin introducir supuestos injustificados.
4. **Procedencia y licencia:** se conocen las condiciones de acceso, procesamiento, publicación y atribución.
5. **Método:** existe una metodología explicable y reproducible, con parámetros y limitaciones conocidos.
6. **Interés territorial:** el análisis ayuda a comprender Córdoba, sus barrios o las relaciones entre fenómenos urbanos.
7. **Mantenimiento:** puede repetirse cuando se actualicen las fuentes, o se puede explicar por qué constituye una fotografía de una fecha concreta.

### Estados de viabilidad

La clasificación expresa la viabilidad de la aplicación con los recursos disponibles, no la calidad del territorio ni el valor de sus barrios.

- **Viable:** el catálogo contiene información suficiente para desarrollar el análisis con el método previsto.
- **Viable con limitaciones:** pueden obtenerse resultados parciales o aproximaciones justificadas; las limitaciones deben mostrarse junto a los resultados.
- **Pendiente de información:** faltan recursos, atributos, cobertura, resolución, actualización o permisos necesarios. Se documentará qué información falta y qué parte del análisis queda impedida.

Una oportunidad no viable no se presentará como aplicación operativa ni se suplirá con datos inferidos sin justificación.

## 6. Tipologías de análisis posibles

Las siguientes familias sirven para explorar oportunidades. No constituyen un compromiso de desarrollo: cada aplicación dependerá de los recursos concretos del catálogo.

- **Accesibilidad y cobertura:** proximidad a servicios, equipamientos, zonas verdes o transporte; áreas de servicio e isócronas cuando exista una red adecuada.
- **Distribución y equilibrio territorial:** concentración de elementos, dotaciones, densidades y diferencias entre unidades territoriales.
- **Modelo urbano y edificación:** densidad, compacidad, alturas, tipologías y caracterización del tejido urbano, si las fuentes lo permiten.
- **Movilidad y conectividad:** redes, paradas, infraestructuras y relaciones espaciales de movilidad.
- **Medio ambiente y resiliencia:** espacios verdes, cobertura vegetal, agua, exposición ambiental y otros fenómenos respaldados por datos.
- **Población, vivienda y actividad:** caracterización territorial y relaciones con servicios o estructura urbana, respetando la escala de desagregación disponible.

Las aplicaciones podrán combinar varias familias y relacionarse con uno o más objetivos estratégicos de la AUE.

## 7. Indicadores y productos analíticos

Los indicadores no se definirán de forma aislada dentro de cada aplicación cuando puedan reutilizarse. Se favorecerá una biblioteca de definiciones metodológicas compartidas, cuya formalización se abordará cuando exista un conjunto real de casos de uso.

Cada indicador o métrica deberá documentar, según proceda:

- Identificador y nombre.
- Fenómeno que representa y propósito de uso.
- Definición, fórmula, unidad y universo de referencia.
- Datasets y campos de entrada.
- Escala espacial y unidad de agregación.
- Periodo o fecha de referencia.
- Método, parámetros, umbrales y clasificación.
- Tratamiento de nulos, duplicados, geometrías y casos excluidos.
- Limitaciones, incertidumbre y condiciones de comparabilidad.
- Referencias metodológicas externas, cuando se utilicen.

Los productos analíticos podrán incluir capas derivadas, tablas, estadísticas, series temporales, gráficos y agregaciones por barrio u otra unidad territorial. Se publicarán como productos estáticos reutilizables cuando encaje con la arquitectura vigente, con identificador, versión, fecha de generación, fuentes, método, licencia y procedencia.

Los datos de origen se mantendrán independientes de los productos derivados. Las relaciones entre fuentes se apoyarán en identificadores estables o reglas espaciales documentadas; no se impondrá una unión por identificador cuando las fuentes no compartan una clave fiable.

## 8. Presentación e interpretación

Una aplicación temática debe organizarse alrededor de la pregunta que pretende responder, no de un listado de capas. Su composición dependerá del caso, pero podrá incluir:

1. **Contexto:** pregunta territorial, ámbito, objetivo y alcance.
2. **Indicadores principales:** valores, unidades, fecha y universo analizado.
3. **Exploración cartográfica:** mapa temático, leyenda, selección de entidades o barrios y consulta de resultados.
4. **Análisis:** gráficos, tablas y comparaciones espaciales o temporales.
5. **Interpretación:** hallazgos respaldados por los resultados, sin exceder lo que permiten afirmar los datos.
6. **Fuentes y metodología:** datasets, procedencia, licencias, fecha, proceso, parámetros y limitaciones.

Mapa, gráficos e indicadores deberán representar el mismo universo de datos y compartir criterios de filtrado. La información esencial tendrá alternativas textuales o tabulares.

Las conclusiones distinguirán entre:
- **Dato observado o calculado:** resultado directo de una fuente o proceso reproducible.
- **Hallazgo descriptivo:** patrón o diferencia que se desprende de los resultados.
- **Interpretación:** explicación que requiere contexto adicional y debe argumentarse.
- **Hipótesis:** posible explicación que no ha sido demostrada con los datos disponibles.

No se inferirán causalidades ni se etiquetarán barrios como mejores o peores a partir de un indicador aislado.

## 9. Las limitaciones de información también se documentan

La disponibilidad y las carencias de datos forman parte del conocimiento que puede aportar Qurtuba. Cuando una pregunta no pueda responderse, la aplicación o ficha de oportunidad podrá explicar:

- Qué dato o atributo falta.
- Qué organismo o fuente podría producirlo, si se conoce.
- Qué escala, cobertura, periodo o resolución sería necesaria.
- Qué análisis sí puede realizarse con la información actual.
- Qué conclusiones no pueden obtenerse y por qué.

Esta transparencia permite mostrar tanto el potencial de los datos públicos como las limitaciones del ecosistema de información disponible, sin atribuir intenciones ni emitir juicios institucionales que no se desprendan de evidencias.

## 10. Arquitectura y restricciones

Esta línea se ajustará a las decisiones arquitectónicas vigentes:

- Se mantiene la arquitectura estática de la v1 definida en ADR 0001.
- Se reutilizan el catálogo, la procedencia y los productos analíticos previstos en ADR 0008.
- Los procesos de análisis se ejecutarán preferentemente en el pipeline de datos y publicarán resultados estáticos.
- No se introduce por esta línea una base de datos, un servidor propio, un servicio de análisis en tiempo real ni nuevas dependencias.
- Los dashboards iniciales consumirán productos previamente calculados; no se presuponen cruces complejos en tiempo de ejecución.
- Cualquier necesidad que requiera modificar estas restricciones deberá analizarse y aprobarse mediante el proceso de arquitectura y ADR correspondiente.

## 11. Evolución prevista

La línea queda documentada para ser abordada cuando se priorice, sin iniciar ahora su implementación.

Cuando se decida avanzar, la secuencia recomendada será:

1. Revisar el inventario real del catálogo y sus perfiles de recurso.
2. Identificar oportunidades de análisis sustentadas en esos recursos.
3. Documentar una matriz de oportunidades, fuentes, métodos, limitaciones y viabilidad.
4. Seleccionar una aplicación acotada con valor territorial y datos suficientes.
5. Preparar su especificación SDD, productos analíticos y criterios de aceptación.
6. Implementar los procesos reproducibles y la experiencia de exploración.
7. Validar los resultados con evidencias geoespaciales y revisión humana.
8. Incorporar aprendizajes y reutilizar indicadores, procesos y componentes en nuevas aplicaciones.

La selección de un piloto, la creación de una biblioteca formal de indicadores, los cambios en el modelo de dominio y cualquier desarrollo funcional quedan pendientes de decisiones posteriores.

## 12. Documentación relacionada

- [Visión, principios y modelo de plataforma](../project-vision.md).
- [Modelo de dominio](../domain-model.md).
- [Especificación del catálogo enriquecido y observatorio](../specs/catalogo-enriquecido-observatorio.md).
- [Guía de diseño de interfaces geoespaciales](../design/geospatial-viewer-design.md).
- [ADR 0001: arquitectura estática sin base de datos](../adr/0001-arquitectura-estatica-sin-base-de-datos.md).
- [ADR 0008: catálogo enriquecido y observatorio](../adr/0008-catalogo-enriquecido-y-observatorio.md).
