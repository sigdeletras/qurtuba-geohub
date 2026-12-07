# Especificación: caracterización y observatorio del catálogo

Estado: alcance aprobado; especificación funcional inicial.  
Fecha: 2026-12-07.  
Decisión: ADR 0008.  
Relacionado con: ADR 0001, ADR 0005, `docs/build-brief.md`, `docs/domain-model.md` y `docs/specs/catalogo-integracion-hibrida-municipal.md`.

## Objetivo

Convertir el catálogo municipal en un inventario enriquecido que permita descubrir recursos por su contenido, comprender su modelo de datos y consultar estadísticas agregadas sobre la información territorial disponible en Córdoba. La analítica se publicará también como productos de datos reutilizables.

## Componentes funcionales

### 1. Perfil técnico del recurso

El perfil se genera por recurso/distribución y registra:

- Identificador del recurso y distribución analizada.
- Fecha, versión de pipeline y estado del análisis.
- Formato y tipo de contenido detectados.
- Esquema de datos y tipos de campo.
- CRS, extensión y tipo de geometría cuando proceda.
- Conteos, cardinalidades, valores nulos y dominios cuando sea viable.
- Controles ejecutados, resultados y advertencias.
- Limitaciones, muestreo aplicado y campos no evaluados.

El perfil no reemplaza los metadatos del productor: distingue los valores declarados por la fuente de los observados por Qurtuba.

### 2. Clasificación semántica

Cada asignación temática debe contener al menos vocabulario, URI o identificador del concepto, etiqueta, idioma, tipo de correspondencia, método de asignación, confianza si procede y revisión humana.

Vocabularios de referencia iniciales: INSPIRE, GEMET y vocabulario Qurtuba. La taxonomía local tendrá categorías y conceptos versionados. Las etiquetas automáticas serán sugerencias hasta su validación cuando afecten a la navegación o a indicadores oficiales del observatorio.

### 3. Evaluación de calidad

Se utilizarán dimensiones inspiradas en ISO 19157 cuando correspondan: completitud, consistencia lógica, exactitud posicional, exactitud temática y calidad temporal. Cada resultado describirá método, ámbito, unidad, fecha y evidencia.

No se calculará una nota universal de calidad mezclando dimensiones no comparables. Los resultados desconocidos o no evaluados se representarán explícitamente.

### 4. Productos analíticos

Productos iniciales previstos:

- Inventario normalizado de datasets, recursos y distribuciones.
- Estadísticas por fuente, tema, formato y tipo de recurso.
- Estado de caracterización y controles de calidad.
- Cobertura territorial agregada o huellas espaciales, si la geometría y licencia lo permiten.
- Relaciones y correspondencias temáticas entre recursos.
- Evolución temporal del catálogo a partir de capturas comparables.

Formatos: JSON y CSV para tablas/indicadores; GeoJSON para resultados vectoriales de tamaño apropiado. Otros formatos requerirán justificación.

Cada producto incluirá identificador, descripción, fecha de generación, versión, metodología, fuentes de entrada, limitaciones, licencia/condiciones y checksum cuando se publique como fichero.

### 5. Observatorio

Vistas mínimas:

- Resumen del inventario.
- Distribución temática y por vocabulario.
- Distribución por organismo, formato y tipo de recurso.
- Estado de perfilado y calidad conocida.
- Cobertura territorial.
- Evolución temporal y actualización.

Los gráficos y mapas tendrán alternativas tabulares o textuales y filtros que permitan llegar a los recursos subyacentes. El panel indicará fecha de corte, número de recursos incluidos y exclusiones.

## Secuencia de implantación

1. Terminar el flujo básico: seleccionar fuentes y recursos, recolectar, generar procedencia y publicar distribuciones.
2. Caracterizar inicialmente los recursos vectoriales y tabulares del primer conjunto de datasets publicados.
3. Incorporar clasificación híbrida y revisión de etiquetas.
4. Publicar los perfiles y productos estadísticos estáticos.
5. Implementar el observatorio cuando haya un inventario caracterizado suficiente para ofrecer indicadores útiles.
6. Ampliar progresivamente los perfiles a ráster, documental y 3D.

## Dependencias y condiciones de entrada

- `publicar-dataset-estatico`: disponer de recursos y distribuciones publicados.
- `metadatos-procedencia`: mantener identificación y trazabilidad de los recursos.
- `catalogo-listado` y `catalogo-metadatos`: integrar perfiles y productos en la experiencia de descubrimiento.
- Permisos de acceso y procesamiento verificados para cada recurso.

La caracterización básica podrá ejecutarse durante el pipeline de publicación, pero su feature se mantiene separada para evitar bloquear el primer dataset publicado.

## Criterios de aceptación iniciales

- Un recurso vectorial de prueba genera un perfil verificable con CRS, geometría, extensión, recuento y esquema de atributos.
- Se distingue dato declarado por la fuente de dato medido por el pipeline.
- Las etiquetas identifican su vocabulario y concepto.
- Las métricas incluyen método y estado de evaluación.
- Se generan al menos un inventario JSON y un conjunto de estadísticas descargables.
- Los productos analíticos conservan procedencia y fecha de generación.
- El observatorio presenta indicadores agregados y permite acceder a los recursos que los sustentan.
- Los controles de calidad y las pruebas se ejecutan en CI.

## Fuera de alcance de la primera entrega

- Clasificación semántica totalmente automática sin revisión.
- Certificación oficial de calidad de los datasets.
- Perfilado exhaustivo de todos los formatos desde el primer despliegue.
- Analítica avanzada, inferencia causal o modelos predictivos.
- Servicios dinámicos de consulta o base de datos propia.
