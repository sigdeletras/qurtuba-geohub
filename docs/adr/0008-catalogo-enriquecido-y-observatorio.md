# ADR 0008: catálogo enriquecido y observatorio de datos

- Estado: aceptado como decisión de alcance y diseño funcional
- Fecha: 2026-12-07
- Contexto: catálogo híbrido municipal definido en ADR 0005
- Alcance: catálogo de datos abiertos, pipeline de datos y productos estáticos

## Contexto

El catálogo no debe limitarse a enumerar datasets y ofrecer enlaces de descarga. Para que los recursos sean comprensibles, comparables y reutilizables, Qurtuba Geohub debe caracterizar su estructura y contenido, clasificarlos semánticamente y ofrecer una visión agregada del conjunto de información disponible.

La analítica agregada no será solo una visualización interna: los resultados reproducibles se publicarán también como productos de datos con metadatos, procedencia y formatos reutilizables.

## Decisión

Se adopta un catálogo enriquecido compuesto por tres capacidades relacionadas:

1. **Catálogo de recursos:** descubrimiento, fichas, procedencia, licencias y acceso a distribuciones.
2. **Caracterización y clasificación:** perfilado técnico del recurso, análisis de su modelo de datos, etiquetas temáticas y evaluación de calidad.
3. **Observatorio del catálogo:** estadísticas, agrupaciones, cobertura y evolución del inventario, con publicación de los resultados como productos analíticos descargables.

### Clasificación semántica

Se adopta un modelo híbrido y extensible:

- Temas INSPIRE como referencia para datos espaciales cuando exista correspondencia.
- GEMET y otros vocabularios controlados pertinentes como fuentes de conceptos y términos.
- Vocabulario temático propio de Qurtuba para las necesidades urbanas y territoriales de Córdoba.

Las correspondencias se registrarán explícitamente; no se forzará una clasificación INSPIRE cuando no resulte adecuada. Se conservarán el vocabulario, identificador del concepto, etiqueta, idioma y tipo de correspondencia.

### Caracterización

El perfilado será específico por formato y tipo de dato. Se ampliará progresivamente a recursos vectoriales, ráster, tabulares, documentales y 3D, según disponibilidad de herramientas y valor de uso.

Para datos vectoriales podrá incluir geometrías, CRS, extensión, número de entidades, esquema de atributos, nulos, cardinalidades, dominios y controles de calidad. Para otros formatos se definirán perfiles equivalentes. Los indicadores no calculables se marcarán como no evaluados, no como conformes.

La evaluación de calidad tomará ISO 19157 como marco conceptual cuando sea aplicable. No se asignará una puntuación global opaca ni se afirmará conformidad normativa sin método, evidencia y alcance documentados.

### Observatorio y productos analíticos

El observatorio mostrará, como mínimo, inventario por fuentes, temas, formatos y tipos de recurso; estado de caracterización; calidad conocida; cobertura territorial y evolución temporal, siempre que los datos disponibles permitan calcular esos indicadores.

Los resultados se publicarán como ficheros estáticos reutilizables (por ejemplo JSON, CSV y GeoJSON), con identificador, fecha de generación, versión, metodología, fuentes, limitaciones y procedencia. Cada producto analítico será un recurso del catálogo y podrá enlazar con los datasets de entrada.

## Restricciones

- Se mantiene la arquitectura estática aprobada en ADR 0001: no se introduce una base de datos ni un servidor propio.
- Se mantiene el registro curado, la política de integración por recurso y las restricciones de licencia de ADR 0005.
- El análisis local de un recurso requiere que su acceso y procesamiento estén permitidos. La referencia externa no implica permiso para descargar, almacenar o perfilar el contenido.
- Los perfiles y estadísticas se generan en el pipeline Python y se publican como artefactos estáticos.
- Los resultados deben ser reproducibles y versionados; una ejecución fallida no sustituye la última publicación válida.
- Los datos de entrada no se modificarán. Las transformaciones y productos derivados conservarán trazabilidad.
- El panel mostrará fecha de corte y advertencias para evitar presentar inventarios parciales o desactualizados como completos.

## Momento de implantación

La capacidad se incorpora al alcance del producto, pero no bloquea el primer corte vertical del catálogo. Se desarrollará por etapas:

1. **Fundación:** completar selección de datasets, recolección autorizada, procedencia y publicación estática.
2. **Catálogo enriquecido:** tras disponer de al menos un dataset publicado y sus metadatos, implementar perfilado técnico y clasificación inicial, empezando por formatos vectoriales y tabulares presentes en las fuentes seleccionadas.
3. **Productos analíticos:** generar inventario normalizado, estadísticas y perfiles como artefactos estáticos descargables.
4. **Observatorio:** construir el panel cuando existan datos caracterizados suficientes para que sus indicadores sean significativos. Integrarlo con el catálogo y permitir navegación desde agregados a fichas y productos.

La ampliación a ráster, documental y 3D se realizará mediante perfiles específicos posteriores, no como requisito para entregar la primera versión del observatorio.

## Consecuencias

### Positivas

- Los recursos se pueden descubrir por contenido y no solo por el nombre del dataset.
- Se hace visible la estructura y las limitaciones de los datos antes de descargarlos.
- Se facilita detectar duplicidades, vacíos temáticos y desigualdades de cobertura.
- Los resultados analíticos se convierten en datos reutilizables y auditables.
- Se mantiene una implementación interoperable y compatible con el despliegue estático.

### Costes y riesgos

- Aumenta el tiempo de procesamiento y mantenimiento del pipeline.
- La clasificación semántica requiere gobernanza y revisión humana; no debe confiarse sin control a etiquetas automáticas.
- Los perfiles pueden ser costosos en recursos para ficheros grandes.
- Las estadísticas agregadas dependen de la calidad, actualidad y cobertura del inventario.
- Las métricas de calidad deben contextualizarse y no confundirse con certificaciones.

## Criterios de aceptación de la decisión

- Cada recurso publicado puede enlazar a un perfil técnico versionado.
- Las etiquetas conservan vocabulario y concepto de origen.
- La ficha diferencia valores medidos, declarados y desconocidos.
- Los productos analíticos incluyen metodología, fecha, versión y fuentes.
- El observatorio distingue datos disponibles, caracterizados y pendientes.
- El panel permite navegar desde estadísticas agregadas a recursos individuales.
- La solución funciona con artefactos estáticos y respeta las políticas de licencia y procedencia.

## No decidido todavía

- El conjunto definitivo de conceptos del vocabulario Qurtuba.
- El perfil de metadatos interoperable final (DCAT-AP-ES, ISO 19115 u otros perfiles según tipo de recurso).
- Umbrales de calidad específicos por temática.
- Frecuencia de regeneración y retención de históricos analíticos.
- Límites de tamaño y estrategia de muestreo para recursos voluminosos.
