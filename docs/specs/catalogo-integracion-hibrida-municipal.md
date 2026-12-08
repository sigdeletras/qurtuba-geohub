# Especificación: integración híbrida del catálogo de datos municipales

Estado: propuesta para revisión.  
Fecha: 2026-12-06.  
Relacionado con: ADR 0001, ADR 0005, `docs/domain-model.md` y `docs/technical-discovery.md`.

## 1. Objetivo

Definir cómo Qurtuba Geohub descubre, describe, enlaza, descarga, valida y publica datos procedentes del portal CKAN del Ayuntamiento de Córdoba y, por extensión, de otros catálogos oficiales.

El catálogo de Qurtuba será una capa de descubrimiento y acceso. No será un espejo indiscriminado del portal de origen.

## 2. Decisión funcional

Se adopta un modelo híbrido por recurso:

- **Referencia externa:** Qurtuba conserva metadatos y enlaces al recurso original, sin republicar sus bytes.
- **Copia local:** Qurtuba descarga y publica una copia autorizada del recurso original.
- **Derivado local:** Qurtuba procesa una copia autorizada y publica una o varias distribuciones derivadas, manteniendo la referencia al original y la descripción de las transformaciones.

La modalidad se decide para cada recurso, no necesariamente para todo el conjunto de datos. Un dataset puede contener recursos con modalidades distintas.

La selección de modalidad es curada en Git. El recolector no puede decidir por sí solo que un recurso es redistribuible.

## 3. Restricciones arquitectónicas

La implementación inicial debe respetar:

- Arquitectura estática, sin base de datos ni servidor propio (ADR 0001).
- Registro curado en Git y recolección automatizada (ADR 0005).
- Pipeline Python 3.12+ gestionado con uv.
- Publicación como ficheros estáticos.
- Aplicación pública y de solo lectura.
- No incorporar CKAN, GeoNetwork, GeoNode, PostGIS ni otro servicio persistente como requisito de esta funcionalidad.
- No almacenar grandes binarios geoespaciales en el historial Git. El alojamiento de distribuciones pesadas se resolverá mediante almacenamiento estático compatible o proveedor externo, conservando URL estables.

## 4. Modelo conceptual

Relaciones principales:

- Una **Fuente** publica uno o varios **Datasets**.
- Un **Dataset** agrupa uno o varios **Recursos** de origen.
- Un **Recurso** identifica un elemento publicado por la fuente original.
- Un **Recurso** puede tener una o varias **Distribuciones** publicadas por Qurtuba.
- Una **Distribución** puede ser original, copia local o derivada.
- Cada distribución publicada registra una o varias **Versiones** técnicas.
- El dataset y sus distribuciones documentan **Procedencia**, licencia, atribución y transformaciones.

No se deben confundir recurso y distribución: el recurso identifica el elemento de origen; la distribución es una representación accesible desde Qurtuba.

## 5. Registro curado

El registro debe declarar como mínimo:

### Fuente

- Identificador estable.
- Nombre y organismo responsable.
- Tipo de catálogo (por ejemplo, CKAN).
- URL base y endpoint de API.
- Política/fuente de licencia y atribución.
- Frecuencia de comprobación.
- Estado de integración.

### Dataset y recurso

- Identificador Qurtuba estable.
- Identificadores originales del catálogo (en CKAN: `package_id`, `package_name`, `resource_id`).
- URL de ficha original y URL del recurso.
- Modalidad de integración.
- Licencia SPDX o texto normalizado cuando sea posible, más URL de evidencia.
- Titular y atribución requerida.
- Permisos verificados para descarga, redistribución y transformación.
- Frecuencia prevista de comprobación.
- Formatos y tipos de contenido esperados.
- Límites de tamaño y validaciones aplicables.
- Categoría temática y cobertura territorial.

Los identificadores y URL originales se conservan aunque cambien las URL de descarga. No se debe identificar un recurso exclusivamente por su URL.

## 6. Política de licencia y publicación

No se descargará para republicar ni se publicará una distribución local si no están documentadas la licencia y las condiciones de reutilización aplicables al recurso.

Estados de revisión recomendados:

- `verified`: licencia y permisos comprobados.
- `pending`: evidencia insuficiente; solo ficha/enlace externo si la publicación de metadatos está permitida.
- `restricted`: no se permite la redistribución; enlace a la fuente cuando proceda.
- `unknown`: condiciones no identificadas; no republicar.

La disponibilidad pública de un fichero no implica por sí sola autorización para redistribuirlo o transformarlo.

El ADR 0009 concreta, para la fuente CKAN del Ayuntamiento de Córdoba, una licencia general CC BY 3.0 procedente del aviso legal del portal y el estado `verified_by_general_terms`. Esa política cumple la exigencia de licencia documentada para los recursos no excluidos y no altera las reglas de las demás fuentes. No autoriza copias ni derivados de recursos con datos personales, derechos de terceros o logotipos, escudos, símbolos y marcas sin autorización.

La ficha debe distinguir:
- Licencia del recurso original.
- Licencia o condiciones de la distribución derivada, si puede asignarse legítimamente.
- Atribución exigida por el productor.
- Fuente y fecha de consulta de la evidencia legal.

Los metadatos descriptivos también deben respetar las condiciones del catálogo de origen.

## 7. Flujo de recolección

1. Leer el registro curado.
2. Consultar el catálogo remoto (CKAN inicialmente).
3. Recuperar detalles del dataset y de cada recurso seleccionado.
4. Actualizar metadatos de origen y detectar cambios.
5. Evaluar la política curada de integración y licencia.
6. Para referencia externa, actualizar únicamente metadatos y enlaces.
7. Para copia/derivado autorizado, descargar a un área temporal.
8. Validar respuesta HTTP, tamaño, tipo de contenido, integridad y formato.
9. Calcular SHA-256 del fichero descargado.
10. Procesar, cuando esté declarado, sobre una copia de trabajo; nunca modificar el original capturado.
11. Validar las salidas y producir metadatos de distribución y procedencia.
12. Publicar de forma atómica el catálogo y los recursos.
13. Actualizar el estado de ejecución y la última captura válida.

Una descarga o validación fallida no debe sustituir ni borrar la última versión válida. Las retiradas del origen se reflejan como estado de disponibilidad; no provocan borrado automático del registro histórico.

## 8. Versionado y procedencia

Para cada captura y distribución local se conservarán:

- Identificador de recurso y distribución.
- URL de origen.
- Fecha/hora de captura en UTC.
- Fecha de modificación declarada por el proveedor, si existe.
- Tamaño en bytes.
- SHA-256.
- Tipo de contenido y formato detectado.
- Resultado de validación.
- Versión del pipeline y configuración de procesamiento.
- Fecha de publicación.

La fecha de modificación de CKAN no se considerará equivalente a la fecha de actualización efectiva del fichero.

La política inicial de retención será conservadora: distribución vigente, metadatos de capturas anteriores y, durante una actualización, conservación de la última versión válida anterior. La retención de binarios históricos se concretará según tamaño y utilidad, sin convertir Git en un almacén de versiones de datos.

## 9. Validación geoespacial

Las validaciones se configurarán según el recurso y podrán incluir:

- Formato y estructura legible.
- CRS declarado y coherencia de coordenadas.
- Tipo de geometría esperado.
- Geometrías vacías o inválidas.
- Campos obligatorios y tipos de atributos.
- Duplicados y anomalías evidentes.
- Extensión espacial y tamaño.
- Reglas específicas documentadas para cada dataset.

No se reproyectarán, simplificarán ni corregirán silenciosamente los originales. Las transformaciones se aplicarán a copias de trabajo, quedarán registradas y producirán distribuciones diferenciadas.

Las superficies y otros indicadores derivados deberán indicar método, sistema de referencia y unidades.

## 10. Distribuciones y publicación

Formatos iniciales:

- Conservar el formato original cuando esté autorizado y sea útil.
- GeoJSON para intercambio y consumo web de conjuntos pequeños o moderados.
- GeoPackage para descarga vectorial de uso SIG cuando proceda.
- PMTiles para capas vectoriales destinadas a visualización web, si el caso lo justifica.
- Otros formatos (COG, Parquet, 3D Tiles, etc.) solo cuando exista un caso de uso y una especificación propia.

No se generarán todos los formatos para todos los recursos.

Cada distribución tendrá URL, formato, media type, tamaño, checksum, fecha de generación y relación con el recurso de origen.

El catálogo estático ofrecerá como mínimo:
- Índice JSON para la interfaz.
- Ficha JSON por dataset.
- JSON-LD/DCAT cuando se concrete el perfil de metadatos.
- Enlaces a distribuciones locales y externas.

La adopción de DCAT-AP-ES debe validarse en una especificación de metadatos separada antes de declarar conformidad.

## 11. Piloto técnico

El piloto cubrirá tres escenarios, sujetos a comprobación de disponibilidad y licencia antes de descargar:

1. **Zonas verdes por distritos:** copia local autorizada; validar geometrías poligonales, atributos, CRS y metadatos.
2. **Carriles bici**, como recurso individual del conjunto municipal de Recursos Cartográficos: conservar referencia al paquete CKAN y al resource ID; generar copia y, si aporta valor, una distribución optimizada para el visor.
3. **Un recurso documental municipal:** referencia externa, sin copia local, para validar la ficha y el enlace.

Los nombres son candidatos funcionales. Antes de incorporarlos al registro definitivo se deben resolver los identificadores CKAN y comprobar la licencia, URL, formato y disponibilidad actuales. No se presuponen datos ni permisos ya verificados.

## 12. Seguridad y robustez del recolector

- Aplicar timeout y reintentos limitados con backoff.
- Limitar tamaño descargado y tiempo total de ejecución.
- No confiar exclusivamente en la extensión del fichero ni en el Content-Type.
- Rechazar respuestas HTML/JSON de error cuando se espera un fichero geoespacial.
- Evitar extracción de archivos comprimidos sin controles de rutas y tamaño.
- No ejecutar contenido descargado.
- No registrar secretos ni datos personales innecesarios.
- No publicar rutas temporales ni artefactos parciales.
- Mantener la última publicación válida ante fallos.
- Registrar errores accionables y el estado de cada recurso.

## 13. Estado y observabilidad

El estado de cada recurso debe distinguir al menos:

- pendiente de primera captura;
- disponible y validado;
- disponible con advertencias;
- referencia externa;
- licencia pendiente;
- error de descarga;
- error de validación;
- retirado/no disponible en origen.

La página de estado mostrará última comprobación, última captura válida, última publicación y estado. No presentará una captura antigua como actualizada.

## 14. Criterios de aceptación

- [ ] El registro distingue fuentes, datasets y recursos.
- [ ] Cada recurso conserva sus identificadores CKAN y URL originales.
- [ ] La modalidad se configura por recurso.
- [ ] No se publican copias sin licencia y permisos documentados.
- [ ] El escenario de enlace externo no descarga ni replica el fichero.
- [ ] Las copias se descargan a zona temporal y se validan antes de publicar.
- [ ] Se genera SHA-256 y metadatos de procedencia.
- [ ] Una ejecución fallida no elimina ni sustituye la última publicación válida.
- [ ] Los derivados conservan relación con el original y describen transformaciones.
- [ ] El pipeline es reproducible y dispone de pruebas automatizadas.
- [ ] El catálogo estático permite localizar ficha, origen y distribuciones.
- [ ] El tamaño de los datos publicados se mantiene fuera del historial Git cuando no sea adecuado para versionado como código.

## 15. Fuera de alcance

Esta especificación no implementa todavía:

- Un catálogo CKAN propio ni una base de datos.
- Un API dinámico de consulta.
- Descubrimiento indiscriminado de todos los datasets del portal municipal.
- Descarga automática de recursos cuya licencia no esté verificada.
- Históricos completos de todas las versiones binarias.
- Procesamientos geoespaciales genéricos aplicados a cualquier dataset.
- La interfaz final del catálogo.

## 16. Referencias

- Portal de datos abiertos de Córdoba: https://datosabiertos.cordoba.es/
- CKAN Action API: https://docs.ckan.org/en/latest/api/
- ADR 0001: arquitectura estática sin base de datos.
- ADR 0005: catálogo híbrido, registro curado y recolector.
