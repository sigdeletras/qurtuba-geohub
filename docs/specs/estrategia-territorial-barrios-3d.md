# Estrategia: cobertura 3D municipal y modelo territorial enriquecido por barrios

- **Estado:** propuesta de arquitectura y diseño funcional para revisión.
- **Fecha:** 2026-12-26.
- **Issue:** [#180](https://github.com/sigdeletras/qurtuba-geohub/issues/180).
- **Clasificación:** L2 (modelo de dominio, contratos de datos, pipeline y metodología geoespacial).
- **Alcance:** análisis y documentación. No autoriza implementación.
- **Referencias principales:** ADR 0001, 0002, 0003, 0005, 0008, 0009 y 0011; \`docs/domain-model.md\`; \`docs/technical-discovery.md\`; especificaciones LOD1, catálogo y procedencia.

## 1. Resumen ejecutivo

Se propone evolucionar el modelo de edificios LOD1 desde la zona piloto actual hacia una cobertura objetivo de todo el término municipal de Córdoba y organizar el enriquecimiento semántico mediante datasets independientes, unidos a entidades territoriales mediante identificadores internos y tablas de correspondencia explícitas.

La finalidad es habilitar un futuro **visor territorial por barrios**: cada barrio será un ámbito de exploración que conectará geometrías 2D/3D, edificios consultables, equipamientos y elementos de interés, y productos analíticos estáticos con indicadores y gráficos comparables.

La propuesta no consiste en crear una gran capa de edificios con todos los atributos. Se mantienen separados:

1. Los datos originales y sus metadatos de fuente.
2. Las entidades territoriales canónicas y sus identificadores.
3. Los datasets temáticos independientes.
4. Las relaciones y correspondencias calculadas.
5. Los productos de visualización.
6. Los productos analíticos agregados.

Los JOIN, cruces espaciales y agregaciones se realizarán en el pipeline Python, no en el navegador. Los resultados se publicarán como artefactos estáticos. La arquitectura no requiere una base de datos ni un servidor propio en v1.

**Conclusión de compatibilidad:** la iniciativa encaja en la arquitectura aceptada. No se propone modificar los ADR existentes ni introducir infraestructura. Sí requiere ampliar y concretar el modelo de dominio antes de implementar los procesos.

## 2. Estado actual y compatibilidad

### 2.1. Hechos documentados en el repositorio

- ADR 0001 establece una plataforma estática, sin base de datos ni servidor propio en v1. Los procesos programados publican ficheros.
- ADR 0002 establece MapLibre GL JS + deck.gl y el uso de teselas vectoriales/PMTiles para el visor.
- ADR 0003 diferencia las teselas PNOA/LiDAR como contexto visual y el LOD1 derivado de Catastro INSPIRE como capa interactiva y analítica.
- La especificación \`lod1-buildingpart.md\` y la especificación del piloto Noroeste describen el modelo y su ámbito actual. El fichero de delimitación del piloto se encuentra en \`data-pipeline/sources/lod1/noroeste-boundary.geojson\`.
- ADR 0005 y ADR 0011 regulan la selección curada de fuentes, la captura autorizada, el trabajo sobre copias y la publicación de derivados.
- ADR 0008 ya contempla perfiles técnicos, clasificación semántica y productos analíticos estáticos con metodología y procedencia.
- El registro municipal actual incluye cuatro datasets y seis recursos seleccionados: Recursos Cartográficos (incluidos distritos, carga/descarga y paradas de taxi), Zonas verdes por distritos, Fuentes de agua para beber y Ecoparques.
- El manifiesto DERA registra el término municipal de Córdoba mediante código INE 14021 y una capa de límites municipales, además de paquetes temáticos que incluyen patrimonio, servicios y límites administrativos. La licencia y las fuentes de terceros integradas en DERA mantienen los riesgos expresamente documentados en ADR 0011.

### 2.2. Compatibilidad con decisiones aceptadas

| Decisión vigente | Compatibilidad de la propuesta |
|---|---|
| ADR 0001 — arquitectura estática | Compatible. JOIN y agregaciones en generación; publicación de ficheros estáticos. |
| ADR 0002 — MapLibre + deck.gl | Compatible. Los productos cartográficos se preparan para los motores existentes. |
| ADR 0003 — roles de fuentes 3D | Compatible. PNOA/LiDAR conserva su papel contextual y LOD1 el de entidad consultable. |
| ADR 0005 — catálogo híbrido | Compatible. Cada fuente conserva su identidad, modalidad de integración y licencia. |
| ADR 0008 — catálogo enriquecido y observatorio | Extiende el uso de productos analíticos a indicadores territoriales por barrio, reutilizando su concepto. |
| ADR 0009 — licencia municipal | Aplicar la política vigente por recurso y sus exclusiones; no extrapolarla a fuentes distintas. |
| ADR 0011 — ingesta y recorte territorial | Compatible. DERA y otras fuentes supramunicipales se recortan mediante procesos documentados, conservando el origen. |

No se identifica una contradicción que justifique un nuevo ADR tecnológico. La adopción concreta de DuckDB Spatial, el contrato de identidad de edificios y las reglas de asignación territorial deben validarse como decisiones de diseño antes de implementarse. Si alteran contratos aceptados o introducen una dependencia estructural, deberán tramitarse mediante ADR.

### 2.3. Relación con áreas demostrativas

Las áreas demostrativas del modelo de dominio son ámbitos flexibles para organizar capacidades y pueden ser barrios, sectores, corredores o espacios temáticos. No equivalen necesariamente a divisiones administrativas.

El futuro visor por barrios debe utilizar una entidad territorial administrativa propia y versionada. Un barrio podrá coincidir con un área demostrativa, pero ambas entidades no se deben fusionar ni hacer depender una de otra.

## 3. Modelo conceptual propuesto

### 3.1. Entidades

| Entidad | Identidad propuesta | Descripción |
|---|---|---|
| Edificio | \`building_id\` / \`id_edificio\` | Entidad física canónica a la que se asocian atributos y fuentes. |
| Parte de edificio | \`building_part_id\` | Unidad geométrica/constructiva representada en LOD1; puede haber varias por edificio. |
| Barrio | \`neighborhood_id\` | Ámbito territorial versionado, con código estable interno y códigos externos cuando existan. |
| Distrito | \`district_id\` | Ámbito administrativo superior, versionado y relacionado jerárquicamente cuando proceda. |
| Equipamiento | \`facility_id\` | Entidad independiente: centro educativo, sanitario, deportivo, cultural, etc. |
| Elemento patrimonial | \`heritage_id\` | Bien, monumento o elemento catalogado con identidad y geometría propias. |
| Dirección/portal | \`address_id\` | Entidad postal/de localización, cuando una fuente adecuada permita identificarla. |
| Código postal | \`postal_area_id\` | Área o código postal versionado; no equivale a barrio o distrito. |
| Fuente/dataset/recurso | IDs del catálogo | Se reutiliza el modelo existente de fuente, dataset, recurso, distribución y versión. |
| Producto analítico | \`product_id\` | Artefacto estático derivado, con metodología, ámbito, fecha y procedencia. |

Las entidades canónicas no sustituyen los identificadores de origen. Se conserva la clave externa, el organismo productor y el recurso del que procede.

### 3.2. Identidad persistente de edificios

Se propone un identificador interno opaco, generado una sola vez y persistido en un registro de entidades maestras del pipeline. Puede utilizarse UUID/UUIDv7 o un identificador equivalente, siempre que su contrato no dependa de la geometría, de la dirección ni de una clave catastral.

Reglas propuestas:

- El identificador interno representa una entidad del modelo Qurtuba, no una parcela, una referencia catastral ni un polígono concreto.
- No se recalcula al regenerar la geometría o actualizar atributos.
- No se reutiliza tras la baja de una entidad.
- Se conserva la relación con uno o varios identificadores externos a lo largo del tiempo.
- Se distinguen edificio y parte de edificio: una entidad edificio puede agrupar varias partes geométricas; una parte puede cambiar de geometría o versión sin que ello implique automáticamente un edificio nuevo.
- La referencia catastral se registra como identificador externo con ámbito, fuente, vigencia y cardinalidad documentados. No se considera identidad universal o permanente.
- Los cambios de identidad se representan como eventos explícitos de división, agrupación, sustitución o corrección, sin sobrescribir el historial.

No se propone inferir automáticamente que dos geometrías son el mismo edificio solo por solapamiento. La continuidad de identidad debe apoyarse en claves externas, correspondencias espaciales y reglas versionadas, con revisión de los casos ambiguos.

### 3.3. Tabla de correspondencias externas

Se propone una tabla lógica \`entity_identifier\`:

| Campo | Función |
|---|---|
| \`entity_type\` | Tipo de entidad interna: building, facility, heritage, etc. |
| \`entity_id\` | Identificador interno persistente. |
| \`identifier_namespace\` | Sistema productor: Catastro, CartoCiudad, inventario municipal, etc. |
| \`identifier_value\` | Identificador externo original, sin perder formato. |
| \`source_dataset_id\` | Dataset/recurso del que se obtuvo. |
| \`valid_from\`, \`valid_to\` | Vigencia conocida de la correspondencia. |
| \`match_method\` | Método de asociación aplicado. |
| \`confidence\` | Nivel de confianza cualitativo o métrica calibrada. |
| \`review_status\` | Estado: automático, revisado, ambiguo, rechazado. |
| \`observed_at\` | Fecha de observación/proceso. |

Restricciones: una clave externa puede relacionarse con más de una entidad si el modelo de origen lo permite; una entidad interna puede tener varias claves externas. Las claves originales se conservan literalmente y se normalizan en campos auxiliares, nunca mediante sustitución destructiva.

### 3.4. Cambios geométricos y linaje

La geometría se versiona como representación de una entidad en una fecha o versión de fuente. Se recomienda separar:

- Identidad de la entidad.
- Identidad de la parte geométrica.
- Versión de geometría y atributos observados.
- Relaciones de linaje entre versiones.

Ante una división o agrupación real, registrar un evento con entidades de origen y destino, fecha efectiva, fuente de evidencia y método. No forzar una continuidad 1:1 cuando el cambio sea 1:N o N:1.

### 3.5. Relaciones principales

- Edificio 1:N partes de edificio.
- Edificio N:M referencias externas, mediante tabla de correspondencias.
- Edificio N:M datasets de caracterización, mediante claves internas o correspondencias explícitas.
- Barrio 1:N asignaciones de entidades, con versión territorial y método.
- Distrito 1:N barrios solo cuando la delimitación oficial/municipal confirme esa jerarquía para la versión vigente.
- Equipamiento N:M edificios cuando un servicio ocupe varias construcciones o varias actividades compartan edificio.
- Elemento patrimonial N:M edificios cuando el bien abarque varias construcciones o un edificio tenga varios elementos protegidos.
- Código postal N:M direcciones/portales y, por derivación espacial, edificios; nunca relación de equivalencia con barrio.
- Producto analítico N:M datasets y recursos de entrada, mediante referencias de procedencia.

### 3.6. Diagrama de entidades y relaciones

\`\`\`mermaid
erDiagram
  BUILDING ||--o{ BUILDING_PART : contiene
  BUILDING ||--o{ ENTITY_IDENTIFIER : identifica
  BUILDING_PART ||--o{ GEOMETRY_VERSION : versiona
  BUILDING }o--o{ NEIGHBORHOOD : asignacion_territorial
  DISTRICT ||--o{ NEIGHBORHOOD : agrupa_si_procede
  BUILDING }o--o{ DATASET : enriquecimiento
  FACILITY }o--o{ BUILDING : ocupa_o_se_asocia
  HERITAGE }o--o{ BUILDING : protege_o_identifica
  ADDRESS }o--o{ BUILDING : localiza
  POSTAL_AREA }o--o{ ADDRESS : contiene
  DATASET ||--o{ RESOURCE : publica
  RESOURCE ||--o{ DISTRIBUTION : distribuye
  ANALYTICAL_PRODUCT }o--o{ DATASET : deriva_de
  ANALYTICAL_PRODUCT }o--o{ NEIGHBORHOOD : agrega_por

  BUILDING {
    string building_id PK
  }
  BUILDING_PART {
    string building_part_id PK
    string building_id FK
  }
  ENTITY_IDENTIFIER {
    string entity_id FK
    string identifier_namespace
    string identifier_value
  }
  NEIGHBORHOOD {
    string neighborhood_id PK
    string territorial_version
  }
  DISTRICT {
    string district_id PK
    string territorial_version
  }
  FACILITY {
    string facility_id PK
  }
  HERITAGE {
    string heritage_id PK
  }
  ANALYTICAL_PRODUCT {
    string product_id PK
    date reference_date
    string methodology_version
  }
\`\`\`

El diagrama es conceptual: no prescribe tablas SQL ni almacenamiento persistente. Las entidades se materializarán como datasets versionados y artefactos estáticos.

## 4. Relaciones espaciales y asignación territorial

### 4.1. Jerarquía de métodos

Aplicar el método más fiable disponible, conservando siempre el método y la evidencia:

1. Identificador oficial compartido y validado.
2. Referencia catastral o código de portal/dirección, tras normalizar y comprobar cardinalidad.
3. Relación espacial mediante geometría y regla específica del tipo de entidad.
4. Punto representativo interior (\`point_on_surface\`) para asignación territorial única.
5. Proximidad como último recurso, con umbral explícito, candidatos y revisión; no convertir la cercanía en identidad.

La intersección geométrica es una relación espacial, no prueba por sí sola de identidad semántica.

### 4.2. Edificios con límites de barrio o distrito

No existe una regla única válida para todos los indicadores:

- **Conteo de edificios:** asignar una única unidad territorial primaria mediante un punto interior representativo de la huella del edificio, calculado en CRS proyectado adecuado. Evitar el centroide si puede quedar fuera de geometrías cóncavas o multiparte.
- **Superficie construida/huella:** cuando una huella cruce un límite, conservar las proporciones de intersección por barrio si el indicador requiere reparto territorial. La suma de partes debe contrastarse con el total original.
- **Altura y número de plantas:** asociar el atributo a la entidad; para estadísticas por barrio utilizar la asignación primaria o una ponderación documentada, sin duplicar edificios.
- **Edificios con varias partes:** definir si el indicador opera sobre edificio o parte; no mezclar unidades en una misma serie.

La relación de asignación debe guardar \`entity_id\`, \`territorial_unit_id\`, versión de límites, método, fecha, proporción de superficie (si aplica), indicador de asignación primaria y estado de revisión. Si la geometría toca varios barrios pero no permite una asignación robusta, se conserva como ambigua.

### 4.3. Equipamientos y patrimonio

La geometría propia del equipamiento (punto, parcela, polígono o conjunto) prevalece para la asignación territorial. Si un equipamiento ocupa varias edificaciones, se registra una relación N:M con sus edificios. No se replica el equipamiento como atributo de cada edificio.

Cuando solo exista un punto de localización, no se debe inferir la huella de la instalación ni el edificio que ocupa sin una fuente o método adicional. Una relación por proximidad se etiqueta como candidata, no como correspondencia confirmada.

### 4.4. Versionado de límites

Barrios y distritos requieren identificador propio y versión territorial, con organismo productor, fecha de vigencia, fecha de captura, geometría, CRS y relación con versiones anteriores. Los nombres son atributos descriptivos, no claves.

Los indicadores deben indicar qué versión de límites utilizaron. Una modificación de límites no debe reescribir los resultados históricos sin regeneración explícita.

### 4.5. Códigos postales

El código postal tiene una lógica postal, no administrativa. Su asignación a edificios debe derivarse preferentemente de direcciones/portales geocodificados con fuente adecuada. Una intersección con polígonos postales puede servir para análisis de cobertura, pero no sustituye la correspondencia de dirección. No usar el código postal como sustituto de barrio o distrito.

## 5. Datasets y dominios temáticos

### 5.1. Edificios LOD1

Contenido conceptual:

- Geometría de edificio/parte de edificio.
- Identificador interno Qurtuba.
- Identificadores catastrales disponibles y correspondencias.
- Altura, plantas u otros atributos derivados, con método y fecha.
- Versiones geométricas y fuente de referencia.
- Procedencia, CRS, licencia y controles de calidad.

Cobertura objetivo: término municipal completo de Córdoba. La ampliación debe mantener el mismo contrato de datos del piloto, documentando las diferencias de cobertura, calidad y fecha de cada fuente. No se presupone que todo el municipio disponga de idéntica calidad o actualidad.

### 5.2. Información territorial

- Término municipal: código INE 14021 y geometría oficial versionada.
- Distritos y barrios: delimitaciones municipales o fuente oficial competente; identificar qué producto y fecha es válido para cada unidad.
- Otras unidades: secciones censales, entidades de población, zonas estadísticas u otras delimitaciones, sin confundirlas con barrios.

Los datasets territoriales deben conservar códigos originales, nombre, vigencia, productor y versión. La relación barrio-distrito se verificará geométrica y documentalmente, no se deducirá del nombre.

### 5.3. Caracterización del parque edificado

La tipología debe modelarse como clasificación multietiqueta y temporal, no como un único campo excluyente. Un edificio puede tener uso residencial y comercial, o usos diferentes por planta/parte.

Separar:

- Uso declarado por fuente.
- Uso inferido por Qurtuba.
- Clasificación normalizada/vocabulario.
- Método, fecha, confianza y evidencia.
- Unidad a la que aplica: edificio, parte o local.

Las clases residencial, dotacional, industrial, singular, etc. son categorías candidatas. Su definición y correspondencia semántica quedan pendientes de un vocabulario controlado y de las fuentes disponibles.

### 5.4. Equipamientos y servicios

Cada equipamiento conserva geometría e identidad propia, categoría, titularidad cuando exista, fuente, fecha y atributos temáticos. Centros educativos, instalaciones deportivas, centros sanitarios, espacios culturales y otros servicios se integran como datasets separados.

No se agregan automáticamente todos los puntos cercanos a un edificio. La relación con edificios requiere identificador compartido, dirección validada o evidencia espacial/administrativa suficiente.

### 5.5. Patrimonio

Mantener la entidad patrimonial independiente, con identificador de inventario, categoría de protección, geometría, referencia normativa, fecha y fuente. Un bien puede abarcar un conjunto o ámbito y no solo un edificio. Las relaciones con edificios serán N:M cuando corresponda.

### 5.6. Información postal

Separar direcciones, portales y áreas/códigos postales. Conservar la fuente de geocodificación, precisión y fecha. La disponibilidad pública de un WMS no implica derecho a descargar o redistribuir su base de datos.

### 5.7. Productos analíticos

Los indicadores por barrio se modelan como productos derivados, no como columnas calculadas en el frontend. Se distinguen:

- Inventario: recuentos, superficie y distribución de entidades observadas.
- Caracterización: composición por uso, altura, tipología o categoría.
- Cobertura: presencia y distribución espacial de dotaciones/servicios.
- Contexto demográfico: población y estructura demográfica, si la fuente y el nivel espacial lo permiten.
- Accesibilidad y suficiencia: requieren población/demanda, red de transporte o viaria, tiempos de acceso, capacidad de servicio y supuestos explícitos.

**No confundir inventario con suficiencia territorial.** Contar equipamientos no demuestra que un barrio tenga cobertura adecuada. La suficiencia exige denominadores, demanda, capacidad, umbrales, accesibilidad y metodología específica.

## 6. Arquitectura de datos y pipeline

### 6.1. Capas de datos

| Nivel | Contenido | Regla |
|---|---|---|
| 0. Fuente original | Ficheros/servicios capturados, metadatos y licencia | Inmutables; no sobrescribir ni modificar. |
| 1. Canonicalización | Entidades normalizadas, geometrías, atributos originales normalizados | Mantener el vínculo con dataset/recurso/versión. |
| 2. Relaciones | Correspondencias de identificadores, asignaciones territoriales, asociaciones espaciales | Registrar método, vigencia, confianza y revisión. |
| 3. Enriquecimiento | Vistas de edificios y entidades con JOIN de datasets independientes | Derivadas, reproducibles y no sustituyen los originales. |
| 4. Productos analíticos | Indicadores, distribuciones y tablas agregadas por barrio/distrito | Metodología, unidad, ámbito, fecha y procedencia. |
| 5. Productos de visualización | PMTiles/teselas, JSON de consulta y geometrías de barrio | Optimizados para consumo web, no fuente maestra. |
| 6. Productos 3D | LOD1 y recursos/teselas de visualización 3D | Mantener separación entre geometría analítica y representación. |

### 6.2. Formatos propuestos

- **GeoParquet:** formato preferente a evaluar para datasets vectoriales canónicos y enriquecidos de volumen medio/alto; conserva columnas y geometría y facilita consultas analíticas.
- **Parquet:** tablas de correspondencias, relaciones y agregaciones sin geometría.
- **PMTiles / teselas vectoriales:** distribución de capas para visualización a escala municipal, con atributos de interacción seleccionados.
- **GeoJSON:** barrios, límites y conjuntos pequeños/moderados o intercambio sencillo.
- **JSON:** índices, fichas de barrio, indicadores y configuración estática consumida por la aplicación.
- **COG/GeoTIFF:** fuentes ráster y superficies de elevación según su producto original; no convertirlas indiscriminadamente.
- **3D Tiles:** solo cuando la fuente/producto y el motor de visualización lo requieran; no sustituye al LOD1 vectorial de edificios.

No se exige producir todos los formatos para todos los datasets. La distribución se decide por volumen, uso, licencia y consumidor.

### 6.3. DuckDB Spatial

Se propone evaluar DuckDB con su extensión Spatial como motor embebido en el pipeline para:

- Leer GeoParquet, Parquet y formatos vectoriales compatibles.
- Ejecutar JOIN por claves y cruces espaciales.
- Calcular intersecciones, áreas, agregaciones y resúmenes.
- Generar tablas y artefactos estáticos reproducibles.

No se propone desplegar DuckDB como servidor ni incorporarlo al navegador. Su adopción como dependencia de ejecución queda pendiente de una prueba de concepto con datos reales: compatibilidad de formatos/CRS, rendimiento, reproducibilidad en CI, empaquetado de extensión, memoria y portabilidad. No añadir la dependencia hasta aprobar esa evaluación.

### 6.4. Secuencia lógica del pipeline

\`\`\`mermaid
flowchart TD
  A[Fuentes originales y registro curado] --> B[Captura autorizada y procedencia]
  B --> C[Validación de formato, licencia, CRS y calidad]
  C --> D[Normalización a datasets de trabajo]
  D --> E[Registro de entidades e identificadores]
  E --> F[Correspondencias externas]
  D --> G[Relaciones espaciales y territoriales]
  F --> H[Datasets enriquecidos mediante JOIN]
  G --> H
  H --> I[Agregaciones e indicadores por barrio]
  H --> J[Productos cartográficos y 3D]
  I --> K[JSON / Parquet estáticos]
  J --> L[PMTiles / GeoJSON / productos 3D]
  K --> M[Visor territorial]
  L --> M
  B --> N[Metadatos y trazabilidad]
  C --> N
  F --> N
  G --> N
  I --> N
  J --> N
\`\`\`

Cada ejecución registra versión de pipeline, configuración, fecha, entradas exactas y resultados de validación. Un fallo no sustituye la última publicación válida.

### 6.5. Atributos en teselas y consulta de detalle

Las teselas deben contener solo los atributos necesarios para interacción rápida:

- \`building_id\` estable.
- Identificador de parte si la geometría se publica por partes.
- Altura o atributo de extrusión y unidad.
- Categoría principal solo si está validada y es útil para simbolización.
- Identificador de barrio/distrito primario cuando se haya calculado con regla documentada.
- Referencia de versión del producto.

No introducir en las teselas todo el esquema de fuentes. La información detallada se consulta desde productos estáticos independientes, indexados por \`building_id\` o agrupados por ámbito para reducir peticiones. El contrato concreto de consulta queda pendiente del diseño de interfaz y del tamaño real de los datos.

La aplicación no ejecutará JOIN masivos ni agregaciones espaciales. La selección de un barrio carga su geometría, capas publicadas, ficha e indicadores ya calculados.

## 7. Productos analíticos por barrio

### 7.1. Contrato mínimo de un indicador

Cada indicador deberá incluir:

- \`indicator_id\` y nombre.
- Definición y fórmula.
- Valor y unidad.
- Ámbito territorial y código de barrio.
- Fecha de referencia y fecha de generación.
- Fuente(s), versión(es) y licencia.
- Método de cálculo y versión del pipeline.
- Numerador/denominador cuando aplique.
- Cobertura, limitaciones, advertencias y estado de calidad.
- Nivel de agregación y regla territorial.
- Comparabilidad temporal/territorial conocida.

No publicar un valor como cero cuando el dato sea desconocido, no disponible o no evaluado.

### 7.2. Catálogo inicial de indicadores candidatos

| Familia | Indicador candidato | Unidad / observación |
|---|---|---|
| Edificación | Número de edificios | edificios únicos, regla de asignación primaria. |
| Edificación | Superficie de huella | m²; reparto por intersección si procede. |
| Edificación | Distribución de alturas | m, clases o estadísticos; fuente y fecha. |
| Edificación | Distribución de plantas | plantas; solo si hay fuente fiable. |
| Edificación | Distribución por uso/tipología | edificios o superficie; clasificación multietiqueta documentada. |
| Equipamientos | Número por categoría | entidades únicas; geometría e inventario de referencia. |
| Equipamientos | Distribución espacial | entidades y cobertura; no implica suficiencia. |
| Patrimonio | Bienes/elementos inventariados | recuento por categoría/protección. |
| Espacio público | Superficie de zonas verdes | m² y proporción; definición de zona verde. |
| Espacio público | Arbolado y otros elementos | unidades; fuente y fecha. |
| Postal | Distribución de códigos postales | códigos/portales; no equivale a barrio. |
| Demografía | Población y estructura | personas; fecha y unidad espacial original. |
| Accesibilidad | Población a distancia/tiempo de servicio | requiere red, población, capacidad y supuestos. |

### 7.3. Productos estáticos

Se proponen, a modo de contrato lógico:

- Índice municipal de barrios y sus versiones.
- Ficha estática por barrio: identificador, nombre, geometría/referencia, fecha y productos disponibles.
- Resumen de indicadores por barrio.
- Tabla municipal comparativa barrio × indicador.
- Distribuciones estadísticas para histogramas y gráficos.
- Series temporales solo cuando existan observaciones comparables y fechas suficientes.
- Catálogo de metodologías y definiciones de indicadores.
- Relaciones de procedencia entre cada producto y sus entradas.

Los ficheros concretos y sus rutas se definirán en una especificación de implementación posterior.

## 8. Fuentes candidatas y estado de comprobación

La inclusión en esta tabla no equivale a autorización automática de descarga o redistribución. Se aplican ADR 0005, 0009 y 0011 y la comprobación por recurso.

| Dominio | Fuente candidata | Evidencia y utilidad | Limitaciones / comprobaciones |
|---|---|---|---|
| Edificios | Catastro INSPIRE (BU Buildings) | Servicio oficial de descarga WFS de edificios y WMS actualizado. Es la base ya utilizada por el piloto LOD1. | Comprobar cobertura, atributos, granularidad, condiciones de reutilización, cambios y correspondencia entre edificio y referencia catastral. |
| Alturas/terreno | PNOA LiDAR, MDSnE 2,5 m, MDT02 | Productos CNIG disponibles; el MDSnE ofrece alturas normalizadas de edificación y el MDT representa terreno. | Verificar cobertura/cobertura temporal por hoja, datum vertical, resolución, vacíos y licencia/atribución del producto exacto. No asumir precisión uniforme. |
| Límites municipales | CNIG/IGN y DERA | El proyecto ya registra DERA y su capa municipal con código 14021; el CNIG publica límites administrativos oficiales. | Seleccionar una fuente de referencia, fecha y versión. Evitar mezclar geometrías de fuentes distintas sin comparación. |
| Distritos/barrios | Ayuntamiento de Córdoba / CKAN | El registro del proyecto contiene recurso municipal de distritos. El CKAN publica estadísticas de población 2024 desglosadas por barrios y distritos. | La disponibilidad de estadísticas no demuestra que se publique una geometría de barrios reutilizable. Localizar y validar el límite oficial, códigos y vigencia. |
| Zonas verdes | CKAN municipal | Dataset «Zonas verdes por distritos», con GeoJSON, CSV y KML; ya existe en el registro del proyecto. | La ficha consultada no declara licencia a nivel de dataset; revisar aplicación de ADR 0009, fecha y contenido antes de nuevos derivados. |
| Movilidad | CKAN municipal, Recursos Cartográficos | Incluye GeoJSON de bicicletas/carril bici, bus, carga y descarga, motos y aparcamientos. El registro del proyecto ya integra recursos seleccionados. | Revisar cada recurso, atributos, actualización, cobertura y granularidad. |
| Servicios municipales | CKAN municipal | Se han localizado fuentes de ecoparques, fuentes de agua, arbolado, cámaras, espacios culturales y otros inventarios. Algunas ya están en el registro del proyecto. | La disponibilidad varía por recurso y formato. Comprobar geometría, fecha, licencia, duplicados y exhaustividad. |
| Educación | Portal de datos abiertos de Andalucía | Directorio de centros docentes no universitarios, con coordenadas, código, tipo, titularidad y curso 2024/2025; licencia CC BY 4.0 declarada. | Filtrar Córdoba; validar geocodificación, curso, duplicados y vigencia. No asumir correspondencia directa con edificio. |
| Deporte | Censo de instalaciones deportivas de Andalucía | Dataset CSV de instalaciones, con licencia CC BY 4.0 y cobertura andaluza. | La ficha consultada declara actualización 2021; revisar actualidad y precisión espacial antes de usarlo como inventario vigente. |
| Patrimonio | DERA y catálogos oficiales competentes | El manifiesto DERA incluye paquete temático de patrimonio; fuente candidata ya capturada en el proyecto. | Revisar la composición de terceros y riesgos de licencia documentados en ADR 0011. Distinguir inventario geográfico de catálogo legal de protección. |
| Direcciones | CartoCiudad / servicios INSPIRE | Servicios de direcciones y geocodificación; puede apoyar asociación por portal y normalización de direcciones. | Verificar cobertura, atributos, condiciones de uso y servicio concreto. Geocodificación no equivale a identidad del edificio. |
| Códigos postales | CartoCiudad WMS / Correos | CartoCiudad ofrece visualización WMS de direcciones y códigos postales; Correos comercializa una base cartográfica y de datos actualizada. | El CNIG indica que los polígonos postales no están disponibles para descarga desde ese servicio. Correos ofrece el producto bajo licencia comercial. No tratarlo como dato abierto. |
| Demografía | CKAN municipal / IECA / INE | CKAN municipal publica estadísticas de población 2024 por barrios y distritos; fuentes estadísticas oficiales pueden complementar población y estructura. | Revisar licencia, unidad de difusión, confidencialidad, fecha y posibilidad de serie temporal. No interpolar datos a edificios sin metodología. |

### 8.1. Fuentes ya presentes en Qurtuba

Priorizar la reutilización de lo registrado antes de abrir nuevas integraciones:

- CKAN municipal: \`movilidad-cartografia\`, \`zonas-verdes-por-distritos\`, \`fuentes-de-agua-para-beber\` y \`ecoparques\`.
- DERA: manifiesto y paquetes de referencia ya registrados, incluido límite municipal, patrimonio y servicios.
- LOD1: especificación y datos del piloto Noroeste.
- PNOA: fuentes y productos ya considerados en la arquitectura 3D.

La incorporación de nuevas fuentes deberá seguir el registro curado. Los datos con licencia desconocida o permisos no verificados permanecerán como referencia externa o pendientes, según las reglas vigentes.

### 8.2. Referencias externas comprobadas durante el análisis

- [Catastro — Cartografía Catastral INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/index.html): edificios BU y servicios WFS/WMS.
- [CNIG — productos de descarga PNOA LiDAR](https://pnoa.ign.es/web/portal/pnoa-lidar/productos-a-descarga): MDSnE2,5 y productos de elevaciones.
- [CNIG — MDT02 segunda cobertura](https://centrodedescargas.cnig.es/CentroDescargas/https%3A/centrodedescargas.cnig.es/CentroDescargas/modelo-digital-terreno-mdt02-segunda-cobertura): producto de terreno 2 m.
- [CKAN Córdoba — Zonas verdes por distritos](https://datosabiertos.cordoba.es/ckan/dataset/zonas-verdes-por-distritos).
- [CKAN Córdoba — Recursos Cartográficos](https://datosabiertos.cordoba.es/ckan/dataset/movilidad-cartografia).
- [CKAN Córdoba — Estadísticas de población 2024](https://datosabiertos.cordoba.es/ckan/dataset/datosabiertos-cordoba-es-ckan-dataset-estadisticas-de-poblacion-2024).
- [Junta de Andalucía — Directorio de centros docentes](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/directorio-de-centros-docentes-de-andalucia).
- [Junta de Andalucía — Censo de instalaciones deportivas](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/censo-de-instalaciones-deportivas).
- [CartoCiudad — servicios de visualización](https://www.cartociudad.es/web/portal/directorio-de-servicios/visualizacion).
- [Correos — base de datos de códigos postales](https://www.correos.es/es/es/empresas/marketing/identifica-a-tus-clientes-potenciales/base-de-datos-de-codigos-postales).

## 9. Arquitectura funcional del futuro visor por barrios

El visor por barrios será una aplicación de análisis territorial y no una vista 3D aislada. La selección de un barrio coordinará el contexto cartográfico, las capas, las consultas y los productos estadísticos asociados.

### 9.1. Flujo de usuario

1. El usuario accede a un índice/mapa de barrios y selecciona un ámbito.
2. La aplicación carga el límite y el contexto del barrio, manteniendo visible su posición respecto a Córdoba.
3. Se muestran edificios LOD1 y capas temáticas disponibles para ese ámbito.
4. La selección de un edificio consulta sus atributos básicos y sus relaciones disponibles.
5. Los paneles muestran indicadores y gráficos generados previamente para el barrio.
6. El usuario puede comparar los indicadores con otros barrios y con el conjunto municipal, indicando fecha y definición.

### 9.2. Componentes funcionales

- **Selector territorial:** mapa/listado, búsqueda y navegación entre barrios; códigos estables y versión territorial.
- **Mapa 2D/3D:** límites, LOD1, equipamientos, patrimonio, zonas verdes y otras capas publicadas.
- **Consulta de entidades:** ficha de edificio y de elementos asociados; identificación de fuente y nivel de confianza de las relaciones.
- **Panel analítico:** tarjetas de indicadores, distribuciones, gráficos y tablas, con fecha de referencia y metodología.
- **Comparación:** selección de varios barrios y comparación de la misma definición de indicador y fecha.
- **Contexto municipal:** posición del barrio, distritos y resto de Córdoba.
- **Metadatos:** acceso a fuentes, licencias, fecha, calidad y productos derivados.

### 9.3. Diagrama funcional

\`\`\`mermaid
flowchart TD
  U[Usuario] --> S[Índice / selector de barrios]
  S --> B[Identificador y versión del barrio]
  B --> G[Geometría y contexto territorial]
  B --> M[Capas y edificios 2D/3D]
  B --> D[Productos estáticos del barrio]
  M --> Q[Consulta de edificio o elemento]
  Q --> E[Detalle por ID y relaciones]
  D --> P[Panel de indicadores y gráficos]
  P --> C[Comparación entre barrios]
  C --> T[Contexto municipal]
  G --> V[Vista territorial]
  M --> V
  E --> V
  P --> V
  T --> V
\`\`\`

### 9.4. Contrato de carga conceptual

El frontend recibe un identificador de barrio y consume recursos estáticos previamente generados:

- Geometría/identidad territorial del barrio.
- Índice de capas disponibles para ese ámbito.
- Índice de edificios o teselas con \`building_id\`.
- Producto de indicadores y distribuciones.
- Índice o recurso de detalle de entidades.
- Metadatos de procedencia y actualización.

No se fijan rutas, nombres de endpoint ni componentes UI en esta propuesta. Se definirán en una especificación funcional posterior, respetando el diseño visual y la guía de interfaces geoespaciales existentes.

## 10. Procedencia, calidad y trazabilidad

El esquema de procedencia existente en \`docs/specs/metadatos-procedencia.md\` debe reutilizarse. Se propone ampliarlo conceptualmente para que las relaciones derivadas también sean auditables.

Cada dataset debe registrar fuente, productor, identificador externo, licencia/evidencia, atribución, fecha de captura, fecha de referencia, versión, CRS, cobertura, transformaciones, checksum cuando exista y estado de validación.

Cada relación derivada debe registrar como mínimo:

- Entidades y claves implicadas.
- Datasets/recursos y versiones de entrada.
- Método de asociación.
- Parámetros relevantes (umbral, tolerancia, regla geométrica).
- Fecha y versión del proceso.
- Confianza/estado de revisión.
- Advertencias y motivo de rechazo/ambigüedad.

Cada producto analítico debe documentar fórmula, unidad, ámbito, fecha, fuentes, versiones, CRS/unidades si aplica, versión del pipeline, limitaciones y cobertura de entrada.

Distinguir valores declarados por la fuente, valores calculados y valores inferidos. La ausencia de información no se convierte en un valor cero ni en una clasificación por defecto.

## 11. Fases de evolución y dependencias

Las fases iniciales se reorganizan para hacer explícitas las dependencias de identidad, límites y calidad.

| Fase | Objetivo | Entregables conceptuales | Dependencias / salida |
|---|---|---|---|
| 0. Contratos y fuentes | Validar modelo de identidad, límites y fuentes prioritarias | Contrato de entidades, política de correspondencias, inventario de fuentes y pruebas de licencia/cobertura | Revisión y aprobación de esta estrategia; evita ampliar LOD1 con claves inestables. |
| 1. Cobertura LOD1 municipal | Extender el modelo desde el piloto a todo el término municipal | LOD1 municipal, validaciones de geometría/atributos, identificadores persistentes y versionado | Fase 0; cobertura y calidad de Catastro/PNOA; pruebas de CRS y altura. |
| 2. Estructura territorial | Incorporar barrios/distritos y asignaciones | Límites versionados, códigos estables, relación edificio-ámbito y casos ambiguos | Fase 0; fuente de barrios validada; LOD1 suficiente para cruces. Puede avanzar en paralelo al cierre de Fase 1 si los límites están confirmados. |
| 3. Enriquecimiento semántico | Relacionar usos, equipamientos, patrimonio, direcciones y postal | Datasets normalizados independientes, tablas de correspondencia y relaciones N:M | Fases 0 y 2; licencias y granularidad por fuente. Algunos datasets no requieren LOD1. |
| 4. Productos analíticos | Calcular inventarios y estadísticas por barrio | Indicadores, distribuciones, tablas comparativas, fichas y metodología | Fases 2 y 3; definición de denominadores y cobertura. Los indicadores de inventario pueden preceder a suficiencia/accesibilidad. |
| 5. Visor por barrios | Integrar exploración geográfica y análisis | Experiencia funcional, mapas 2D/3D, consulta de entidades, paneles y comparación | Productos estables de fases 1–4; diseño UX y contrato estático específico. |

Las fases 1 y 2 pueden solaparse en tareas de preparación, pero no debe publicarse una asignación territorial como definitiva antes de validar los límites y la regla espacial. La fase 3 puede avanzar por fuentes independientes, sin esperar a que todas las entidades tengan relación con edificios.

## 12. Riesgos y cuestiones pendientes

### 12.1. Identidad

- Definir si la entidad canónica edificio representa edificio físico, unidad catastral o agrupación de partes constructivas.
- Acordar política de creación y conservación de IDs cuando cambien los datos de Catastro.
- Establecer tratamiento de división/agrupación y bajas.
- Evaluar qué claves externas permiten correspondencia inequívoca y cuáles solo aportan evidencia.

### 12.2. Límites territoriales

- Confirmar fuente oficial/municipal de barrios, códigos y vigencia.
- Verificar relación real entre barrios y distritos.
- Resolver si los indicadores de edificio se asignan por punto interior, área dominante o reparto de superficies según familia.
- Definir cómo comparar barrios cuando cambien sus límites.

### 12.3. Fuentes y licencias

- Auditar la ficha y los recursos concretos de cada fuente prioritaria, no solo el portal.
- Revisar las limitaciones de terceros en DERA descritas en ADR 0011.
- Verificar si existen datasets municipales de equipamientos y patrimonio con geometría y actualización adecuadas.
- No tratar el WMS postal como fuente descargable ni la base de Correos como dato abierto.
- Determinar si el directorio educativo y el censo deportivo tienen precisión y actualidad suficientes para indicadores municipales.

### 12.4. Datos y rendimiento

- Medir volumen del LOD1 municipal, tamaño de teselas y distribución estática de fichas.
- Evaluar GeoParquet y DuckDB Spatial con una muestra real y reproducible.
- Definir estrategia de particionado/fragmentación de productos estáticos sin introducir un servicio.
- Medir rendimiento en dispositivos y redes modestos antes de fijar atributos en teselas.

### 12.5. Indicadores

- Definir catálogo priorizado de indicadores, unidades, fórmula y fuentes.
- Separar inventario, cobertura, accesibilidad y suficiencia.
- Determinar disponibilidad de población por barrio y fecha.
- Establecer reglas de comparabilidad y datos ausentes.

## 13. Decisiones propuestas y no decisiones

### Propuestas para revisión

1. Mantener datasets originales independientes y crear entidades maestras con IDs internos persistentes.
2. Tratar las claves catastrales y otras claves externas como correspondencias versionadas.
3. Separar edificio de parte geométrica y conservar el linaje de cambios.
4. Representar equipamientos y patrimonio como entidades independientes con relaciones N:M.
5. Versionar barrios y distritos con códigos internos estables y vigencia.
6. Utilizar reglas territoriales diferenciadas según el indicador: asignación única para recuentos y reparto ponderado para magnitudes de superficie cuando proceda.
7. Ejecutar JOIN y agregaciones en el pipeline; publicar productos estáticos.
8. Evaluar GeoParquet/Parquet y DuckDB Spatial para el procesamiento, sin incorporarlos como dependencia hasta validar.
9. Mantener teselas ligeras y atributos de consulta detallada fuera de ellas.
10. Construir el visor por barrios como experiencia integrada de mapa, consulta y análisis.

### No se propone ni se decide en esta especificación

- Adoptar una base de datos, PostGIS, API dinámica o servidor propio.
- Cambiar MapLibre/deck.gl o añadir Cesium/otro motor.
- Cambiar ADR aceptadas.
- Incorporar DuckDB Spatial como dependencia aprobada.
- Establecer un esquema físico definitivo o rutas de publicación.
- Publicar fuentes cuya licencia o permisos no estén verificados.
- Garantizar una cobertura homogénea o una precisión uniforme del LOD1 en todo el municipio.
- Implementar paneles, gráficos o nuevas pantallas del visor.

## 14. Documentación y siguientes pasos

Esta especificación es la pieza de diseño de la iniciativa y evita duplicar el modelo general de catálogo y procedencia.

Tras su revisión:

1. Acordar el contrato conceptual de edificio/parte de edificio e identificadores.
2. Validar la fuente y versión de barrios/distritos.
3. Seleccionar una muestra de datasets y evaluar correspondencias.
4. Realizar una prueba técnica aislada de GeoParquet y DuckDB Spatial sin integrarla aún en el pipeline productivo.
5. Descomponer la implementación posterior en features L2/L1 con especificaciones propias.
6. Si se aceptan cambios normativos del modelo de dominio, actualizar entonces \`docs/domain-model.md\` y \`CONTEXT.md\`; no hacerlo antes de validar esta propuesta.
7. Crear o actualizar ADR solo si la implementación requiere cambiar una decisión arquitectónica aceptada.

## 15. Referencias internas

- [Modelo de dominio](../domain-model.md)
- [Descubrimiento técnico](../technical-discovery.md)
- [Visión de plataforma](../project-vision.md)
- [ADR 0001 — Arquitectura estática](../adr/0001-arquitectura-estatica-sin-base-de-datos.md)
- [ADR 0002 — MapLibre + deck.gl](../adr/0002-maplibre-deckgl-como-motor-3d.md)
- [ADR 0003 — Fuentes 3D y LOD1](../adr/0003-fuentes-3d-contexto-y-lod1.md)
- [ADR 0005 — Catálogo híbrido](../adr/0005-catalogo-hibrido-registro-y-recolector.md)
- [ADR 0008 — Catálogo enriquecido y observatorio](../adr/0008-catalogo-enriquecido-y-observatorio.md)
- [ADR 0009 — Licencia CKAN municipal](../adr/0009-licencia-datos-abiertos-ckan-municipal.md)
- [ADR 0011 — Ingesta y recorte territorial](../adr/0011-ingesta-fuentes-recorte-territorial.md)
- [LOD1 BuildingPart](./lod1-buildingpart.md)
- [Piloto LOD1 Noroeste](./lod1-noroeste-piloto.md)
- [Catálogo enriquecido y observatorio](./catalogo-enriquecido-observatorio.md)
- [Metadatos de procedencia](./metadatos-procedencia.md)
- [Integración híbrida municipal](./catalogo-integracion-hibrida-municipal.md)
