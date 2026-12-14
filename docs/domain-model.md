# Modelo de dominio: qurtuba-geohub

Términos definidos en `CONTEXT.md`. Los estados son una propuesta mínima derivada de las decisiones tomadas; se ajustan al implementar.

## Ámbitos de plataforma

Datos, Explorar, Analizar, Laboratorio y Cuaderno son **etiquetas editoriales de comunicación**, no entidades de dominio. Organizan la portada y el relato público del proyecto, pero no crean relaciones persistidas ni exigen paridad funcional entre ámbitos. Su estado de disponibilidad se documenta en la landing y en `feature_list.json`; no se modela como atributo de una entidad.

El **gemelo digital** es un concepto transversal y un horizonte evolutivo, no una entidad ni una sección. Las entidades que lo sostienen —áreas demostrativas, capacidades, datasets, distribuciones, feeds e instantáneas— se definen en las secciones siguientes.

## Entidades y relaciones

- **Área demostrativa** (1) → (1) **Geometría de delimitación**: cada área tiene un identificador estable, nombre, descripción, geometría y sistema de referencia declarado.
- **Área demostrativa** (1) → (N) **Asignación de capacidad**: cada área declara qué funcionalidades están previstas, disponibles o en preparación.
- **Capacidad funcional** (1) → (N) **Asignación de capacidad**: una misma capacidad puede habilitarse en varias áreas, con distinta configuración y estado.
- **Área demostrativa** (N) ↔ (N) **Dataset / Distribución / Feed IoT**: los recursos se asocian a las áreas en las que tienen cobertura o aplicación; la asociación no implica que todos los recursos deban estar presentes en todas las áreas.
- **Fuente de datos** (1) → (N) **Conjunto de datos**: de una fuente se obtienen uno o más conjuntos.
- **Conjunto de datos** (1) → (N) **Recurso**: un dataset puede contener recursos independientes publicados por el productor.
- **Recurso** (N) → (1) **Fuente de datos**: cada recurso conserva la referencia a su productor/catálogo original.
- **Recurso** (1) → (N) **Distribución**: un recurso de origen puede ofrecerse como enlace externo, copia local o mediante distribuciones derivadas.
- **Distribución** (1) → (N) **Versión de captura/publicación**: las versiones registran la evolución técnica de una distribución sin exigir conservar todos sus binarios.
- **Conjunto de datos** (1) → (1) **Metadatos de procedencia**: cada conjunto lleva sus datos de procedencia; las distribuciones documentan además sus capturas y transformaciones específicas.
- **Catálogo** (1) → (N) **Conjunto de datos**: el catálogo lista los conjuntos publicados y mantiene alcance municipal, independiente de las áreas demostrativas.
- **Feed IoT** (1) → (N) **Instantánea**: cada feed genera instantáneas periódicas.
- **Capa** (N) → (1) **Conjunto de datos**, **Distribución** o **Instantánea**: una capa representa datos publicados en el visor y puede asociarse a una o varias áreas.
- **Experimento** (1) → (1) **Ficha**: cada experimento se acompaña de su explicación escrita.

## Definiciones

- **Área demostrativa:** ámbito geográfico delimitado para organizar y mostrar una combinación concreta de capacidades de Qurtuba. Puede corresponder a un barrio, sector urbano, corredor, espacio público o ámbito temático; no tiene que coincidir con una división administrativa.
- **Geometría de delimitación:** geometría vectorial que define la extensión de un área, con CRS identificado y procedencia documentada.
- **Capacidad funcional:** funcionalidad que puede mostrarse en un área, por ejemplo contexto PNOA/LiDAR, edificios LOD1, datasets abiertos, IoT, indicadores o análisis territorial.
- **Asignación de capacidad:** relación entre un área y una capacidad, con configuración y estado propios. La asignación permite que una capacidad esté disponible en un área y ausente o pendiente en otra.
- **Fuente:** organismo, portal o servicio que produce o distribuye información.
- **Dataset:** unidad temática que se describe y descubre en el catálogo de Qurtuba. Puede agrupar varios recursos de origen.
- **Recurso:** elemento concreto publicado por una fuente (por ejemplo, un fichero GeoJSON o PDF), identificado por el ID original del proveedor cuando exista.
- **Distribución:** forma concreta de acceso a un recurso desde Qurtuba. Puede ser una referencia externa, una copia fiel autorizada o un producto derivado.
- **Versión:** registro de una captura o publicación, con fecha, tamaño, checksum y estado. No implica retención indefinida del fichero binario.
- **Procedencia:** origen, licencia, atribución, fechas de captura y publicación, y transformaciones aplicadas.

## Capacidades territoriales

El catálogo inicial de capacidades contempla, sin implicar que todas estén implementadas ni que deban asignarse a todas las áreas:

- **Contexto 2D/3D:** ortofotografía, teselas PNOA y productos LiDAR.
- **Edificios LOD1:** edificios derivados de Catastro INSPIRE como objetos interactivos con atributos.
- **Datos abiertos:** capas temáticas procedentes del catálogo municipal u otras fuentes públicas.
- **IoT y datos operativos:** sensores y feeds públicos, observaciones e indicadores.
- **Análisis territorial:** indicadores, consultas y análisis espaciales vinculados al ámbito.
- **Laboratorio:** experimentos o demostraciones temáticas asociadas a un área cuando tenga sentido.

La disponibilidad se registra por área, no como una lista global que deba replicarse en todos los ámbitos.

## Fuentes 3D

Dos fuentes con roles distintos (ver ADR 0003):

- Teselas PNOA/LiDAR: contexto visual.
- LOD1 generado desde Catastro INSPIRE: capa interactiva y analítica (cada edificio es un objeto con atributos).

Su disponibilidad puede variar por área según cobertura, calidad, condiciones de uso y prioridad de implementación.

## Ciclo de vida

**Área demostrativa:** propuesta → delimitación y validación geométrica → asignación de capacidades → publicación progresiva. Los cambios de geometría y las capacidades se versionan/documentan; modificar un área no obliga a modificar las demás.

**Capacidad:** identificada en el catálogo de capacidades → asignada a un área con estado y configuración → implementada y validada para esa área → disponible. Una capacidad puede tener estados distintos en áreas diferentes.

**Fuente:** registrada en el registro curado (Git, con URL, licencia, atribución, frecuencia y política de integración) → consultada por el recolector.

**Dataset/Recurso:** descubierto o registrado → metadatos de origen actualizados → modalidad evaluada → recurso enlazado o capturado, según política → validación → distribuciones y procedencia publicadas. Una ejecución fallida no sustituye la última publicación válida.

**Distribución:** referencia externa, copia local o derivado local. Los derivados se producen sobre copias de trabajo; el original capturado no se modifica.

**Feed IoT / Instantánea:** la instantánea se genera periódicamente y se publica como fichero estático. Donde el feed lo permita, el navegador puede consultarlo directamente.

**Experimento / Ficha:** se publican juntos en el laboratorio de ideas.

## Reglas

- Todo lo publicado es público y de solo lectura.
- Las áreas demostrativas tienen geometrías y configuraciones de capacidades independientes.
- No se exige que todas las áreas dispongan de todas las capacidades.
- Una capacidad puede asociarse a varias áreas y mantener una configuración o estado diferente en cada una.
- Los datasets y feeds se asocian a un área solo cuando su cobertura o ámbito de aplicación lo justifica.
- El catálogo general de datos abiertos conserva alcance municipal, aunque un dataset concreto pueda mostrarse también en una o varias áreas.
- No se publica una copia o derivado sin licencia y permiso de redistribución documentados en el registro de fuentes.
- Una ficha de referencia externa puede publicarse cuando la descripción y el enlace estén permitidos por las condiciones de la fuente.
- Cada conjunto publicado lleva metadatos de procedencia (origen, licencia, atribución y fechas).
- Cada distribución local registra captura, checksum, validación y transformaciones.
- La fecha de modificación de la ficha del catálogo no se considera necesariamente fecha de actualización del fichero.
- Los fallos de actualización no borran ni sustituyen la última versión válida.


## Caracterización, clasificación y analítica del catálogo

Se amplía el modelo de catálogo mediante tres entidades relacionadas:

- **Perfil de recurso:** resultado versionado del análisis de una distribución concreta. Registra formato detectado, esquema, tipos de campo, geometría, CRS, extensión, métricas descriptivas, controles ejecutados, advertencias, limitaciones, fecha y versión del pipeline. Distingue valores declarados por la fuente de valores observados por Qurtuba.
- **Asignación semántica:** relación entre un recurso/dataset y un concepto de un vocabulario. Registra vocabulario, URI o identificador, etiqueta, idioma, tipo de correspondencia, método de asignación, confianza cuando proceda y estado de revisión. Un recurso puede tener varias asignaciones.
- **Producto analítico:** recurso derivado que contiene inventarios, estadísticas, perfiles agregados, indicadores o coberturas. Registra sus fuentes de entrada, metodología, fecha de generación, versión, limitaciones, procedencia y distribución publicada.

Relaciones:

- **Recurso / Distribución** (1) → (N) **Perfil de recurso**: cada perfil identifica exactamente la distribución y versión analizada.
- **Dataset / Recurso** (N) ↔ (N) **Concepto de vocabulario** mediante **Asignación semántica**.
- **Producto analítico** (N) ↔ (N) **Dataset / Recurso / Distribución** mediante referencias de procedencia.
- **Catálogo** (1) → (N) **Producto analítico**: los productos generados se descubren y descargan como recursos de primera clase.

Los perfiles y productos son artefactos estáticos versionados, no entidades persistidas en una base de datos. El pipeline los genera y el frontend los consume.

## Ciclo de vida analítico

**Perfil:** distribución publicada y autorizada → análisis específico por formato → controles y métricas → revisión cuando corresponda → perfil versionado publicado.

**Clasificación:** conceptos de INSPIRE, GEMET o vocabulario Qurtuba → propuesta de correspondencia → revisión/aceptación → etiquetas visibles en la ficha y agregaciones.

**Producto analítico:** selección de perfiles y recursos de entrada → cálculo reproducible → validación de resultados → publicación estática con metodología y procedencia → actualización del observatorio.

Los resultados desconocidos o no evaluados se conservan como tales. No se infiere calidad a partir de ausencia de errores ni se declara conformidad normativa sin método y evidencia.

## Principios de calidad y clasificación

- INSPIRE se utiliza cuando exista correspondencia temática adecuada; no es una taxonomía obligatoria para todos los recursos.
- GEMET y el vocabulario Qurtuba complementan la clasificación.
- Las etiquetas automáticas son sugerencias hasta su revisión cuando condicionen indicadores o navegación principal.
- ISO 19157 sirve como marco de dimensiones de calidad cuando sea aplicable; cada evaluación declara método, ámbito, unidad, fecha y evidencia.
- No se publica una puntuación universal opaca que mezcle dimensiones no comparables.
- El análisis respeta las licencias y permisos de acceso, almacenamiento y procesamiento de cada recurso.
- La cobertura territorial del catálogo es una métrica de disponibilidad de información, no una medida directa de calidad o suficiencia del territorio.
