# Especificación: recolector reproducible de recursos curados

Estado: `accepted`; validación independiente L2 aceptada y confirmada por el mantenedor el 2026-12-14. Integrada en `master` mediante la PR #134 (merge `f522663`, 2026-12-14).
Feature: `recolector-dataset`.
Fecha: 2026-12-14.
Relacionado con: ADR 0005, ADR 0009, Issue #133, `docs/specs/catalogo-integracion-hibrida-municipal.md`, `docs/specs/licencia-ckan-municipal.md` y `docs/specs/validar-registro-fuentes.md`.

## Objetivo

Obtener una copia local reproducible, validada y trazable de un subconjunto limitado de recursos autorizados del catálogo municipal. La captura se guarda fuera de Git y fuera de `public/`, junto con un manifiesto de integridad y licencia que servirá de base a las siguientes features de procedencia, publicación y desarrollo del catálogo.

El recolector no decide por sí solo qué se puede descargar: aplica la política curada del registro y falla explícitamente ante fuentes no activas, recursos no autorizados, respuestas inválidas o descargas que superan los límites.

## No objetivos

- Publicar recursos en `public/` o en GitHub Pages; corresponde a `metadatos-procedencia` y `publicar-dataset-estatico`.
- Generar la ficha pública, el listado o la descarga del catálogo.
- Descubrir o espejar masivamente el portal municipal.
- Transformar, reproyectar o corregir los ficheros descargados.
- Validación geoespacial avanzada de CRS, topología o calidad; corresponde a `caracterizacion-recursos`.

## Historia de usuario

Como responsable del catálogo quiero ejecutar un comando que descargue solo los recursos curados y autorizados, compruebe su integridad y me indique qué se capturó o qué falló, para poder desarrollar el catálogo sobre datos locales verificables sin replicar todo el portal.

## Escenarios de aceptación

1. **Captura autorizada.** Dado un recurso `local_copy` o `local_derivative` con licencia resuelta, sin exclusión y con `permissions.download=true`, cuando se ejecuta el recolector, entonces se descarga a un temporal, se valida, se calcula su SHA-256 y se guarda en `data-pipeline/out/collector/<source>/<dataset>/<resource>.<ext>` con una entrada en `manifest.json`.
2. **Referencia externa.** Dado un recurso `external_reference`, cuando se ejecuta el recolector, entonces no se realiza ninguna petición HTTP ni se crea fichero de datos; el manifiesto lo marca como `external_reference`.
3. **Reproducibilidad.** Dado un recurso ya capturado con el mismo contenido, cuando se vuelve a ejecutar el recolector, entonces se conservan el fichero y su `captured_at`, se informa como «sin cambios» y el manifiesto no cambia.
4. **Fallo sin pérdida.** Dado un fallo HTTP, una respuesta HTML, un GeoJSON inválido o un exceso de tamaño, cuando existe una captura válida anterior, entonces el fichero y la entrada previos del manifiesto permanecen intactos y no quedan temporales en el directorio de salida.
5. **Autorización.** Dado un registro inválido o una fuente inactiva, cuando se ejecuta el recolector, entonces falla con un error explícito y no descarga ningún recurso.
6. **Subconjunto limitado.** Dadas las opciones repetibles `--resource` y `--source`, cuando se seleccionan identificadores concretos, entonces solo se procesan esos; un identificador inexistente, una selección vacía o un recurso fuera del ámbito de las fuentes seleccionadas produce error explícito. Sin filtros se consideran todas las fuentes y cualquiera inactiva bloquea; con `--source` solo cuentan las fuentes seleccionadas; con `--resource` solo cuentan las fuentes que contienen esos recursos (combinado con `--source`, la intersección).
7. **Respuestas peligrosas o anómalas.** Dados reintentos limitados con backoff para errores transitorios, límites de tamaño y tiempo, y rechazo de HTML inesperado, cuando la respuesta supera el límite o no es válida, entonces se rechaza sin escribir el fichero destino.
8. **Selección curada inicial.** El registro municipal incluye un conjunto limitado de recursos para desarrollar el catálogo; el recolector procesa solo esos recursos y nunca el portal completo.

## Hallazgos del repositorio

- El registro `data-pipeline/sources/ayuntamiento-cordoba/source.json` declaraba una fuente CKAN y un único recurso en modalidad `external_reference` con licencia `verified_by_general_terms`.
- `registry.py` valida estructura, licencias, permisos y exclusiones; `licenses.py` resuelve la licencia efectiva por recurso.
- `data-pipeline/out/` está ignorado por Git; es el lugar adecuado para capturas locales.
- No existía módulo de recolección ni dependencia HTTP declarada; el recolector usa solo la biblioteca estándar.
- `feature_list.json` tenía `recolector-dataset` como primera feature dependency-ready del catálogo tras cerrar la licencia municipal.

## Conjunto curado inicial

Se amplía la selección curada a seis recursos GeoJSON pequeños de cuatro datasets del Ayuntamiento de Córdoba, todos bajo la política general `verified_by_general_terms` y con permisos activos:

| Dataset Qurtuba | Recurso Qurtuba | Resource ID CKAN | Tamaño | SHA-256 de la captura |
|---|---|---|---|---|
| `movilidad-cartografia` | `zonas-carga-descarga-geojson` | `2acd72b7-f921-4cd6-a54a-dd716283c0d6` | 337.697 B | `26771121779be0c7b61d9436e5ae325b8c0b51670489500f9419b311262310bb` |
| `movilidad-cartografia` | `distritos` | `b12bf527-ea7e-4e17-bfdc-2e9e0172e834` | 39.771 B | `c467ff53aae2b12cf97b4908031c3d5ec11616f35a1f121866c192e2cb57176f` |
| `movilidad-cartografia` | `paradas-de-taxi` | `63a97450-8e6b-457f-aca9-7d443cabfb8d` | 28.887 B | `fff43c3078d586593815bacd217022bfd01db58e3c7d57bde0410d86a6b96ba8` |
| `zonas-verdes-por-distritos` | `zonas-verdes-visualizacion` | `cb3e5952-8027-4f46-9547-387ce3026bf5` | 3.458.532 B | `954362db0b52038971ba1cb0a604caed5c5c51ddd24612d391655eaf7829c97c` |
| `fuentes-de-agua-para-beber` | `fuentes-de-agua-visualizacion` | `48ebe3e7-923c-40b4-aba8-140bb8c13579` | 417.638 B | `1bea12e6c4cfc43ffbd9a5144105328064bc4c81e153be28a6e1a4469814f0f2` |
| `ecoparques` | `ecoparques-visualizacion` | `3f71d08b-525c-45c9-ab1c-c15e370be21e` | 27.846 B | `a7eb51477924ae8a7fb5ed1ee4bd14e63230f328cd58bcd87427d42d228dc4ed` |

El dataset `zonas-carga-descarga-cordoba` se alinea con su paquete CKAN `movilidad-cartografia` («Recursos Cartográficos») para poder agrupar varios recursos del mismo paquete sin duplicar `package_id`.

## Enfoque técnico

- Módulo `data-pipeline/src/qurtuba_geohub_data/collector.py` con `collect_registry()`, `CollectionSummary` y errores `CollectorError`.
- Entrada CLI `qurtuba-collect` en `data-pipeline/pyproject.toml`; por defecto lee el registro municipal y escribe en `data-pipeline/out/collector/`.
- Opciones: `--registry`, `--output-dir`, `--source`, `--resource`, `--max-bytes`, `--timeout`, `--max-attempts`, `--retry-backoff`, `--max-seconds`.
- Salida: fichero por recurso en ruta estable `<source_id>/<dataset_id>/<resource_id>.<extensión>` y `manifest.json` con `schema_version`, `pipeline_version` y entradas ordenadas con identificadores CKAN, URL, licencia resuelta, atribución, `status`, `file`, `bytes`, `sha256`, `content_type`, `format_detected` y `captured_at`.
- Preflight de autorización antes de cargar el manifiesto o iniciar descargas: comprueba las selecciones solicitadas, que todas las fuentes aplicables estén activas y que los identificadores de ruta de los recursos locales aplicables a la selección sean seguros; si algo falla, no realiza peticiones HTTP ni escrituras.
- Descarga en streaming con `urllib.request`, límite de bytes, timeout, reintentos limitados con backoff para errores de red, códigos HTTP `408`, `425`, `429`, `500`, `502`, `503` y `504`, y excepciones de protocolo (`http.client.HTTPException`) durante apertura, lectura y cierre de la respuesta; cualquier fallo intenta eliminar el temporal `.part-*` y convierte un fallo de limpieza en error controlado sin enmascarar el error original, incluyendo el aviso de limpieza en el error que recibe la CLI tanto en descarga fallida como en error de cierre y en el fallo de escritura del manifiesto. Se rechaza `text/html` por cabecera o por contenido mediante un escáner en streaming sin prefijo fijo (BOM UTF-8/UTF-16, espacios, comentarios iniciales y prólogo XML antes de `doctype`/`html`/`head`/`body`/`script`/`meta`, incluso si cruzan bloques), se validan JSON y GeoJSON básicos antes de publicar la captura y se sustituye el destino de forma atómica mediante `os.replace`.
- Los parámetros temporales se validan estrictamente: `timeout_seconds` y `max_total_seconds` deben ser finitos y positivos, y `retry_backoff_seconds` finito y no negativo; un valor inválido falla antes de cualquier petición HTTP o escritura. Las URL malformadas que hacen fallar `urlparse` se tratan como registro no válido con error explícito y sin peticiones HTTP ni escrituras.
- La entrada completa del manifiesto (metadatos, hash, tamaño y `captured_at`) y el registro de captura se calculan antes de `os.replace`; si existe una captura previa se conserva un respaldo temporal `.backup-*` antes del reemplazo y el presupuesto total se revalida inmediatamente después, antes de modificar la entrada del manifiesto y de sustituir el destino. La entrada se registra en memoria antes de `os.replace` y, si `os.replace` lanza una excepción, se reconcilia comprobando el SHA-256 del destino: si el reemplazo se aplicó se conserva la entrada nueva; si no, se restaura la anterior. Si la verificación del destino falla por `OSError`, se restaura la captura previa desde el respaldo (o se retira el destino si no existía) y se restaura la entrada anterior para mantener un estado coherente. Los respaldos y temporales se eliminan en todas las rutas y un fallo de limpieza se reporta sin enmascarar el error original. La escritura del manifiesto y las operaciones de fichero por recurso convierten errores `OSError` en errores controlados; si ocurre una excepción inesperada tras capturas previas, el manifiesto actualizado se persiste antes de relanzarla para mantener la coherencia entre ficheros y manifiesto.
- La CLI convierte registros o manifiestos ilegibles, con URL malformada o con codificación UTF-8 inválida en errores controlados sin traceback.
- El presupuesto total `max_total_seconds` (`--max-seconds`) acota el timeout de cada intento y se comprueba antes de cada recurso, durante la lectura por bloques y antes de sustituir el destino; al agotarse detiene la ejecución sin reemplazar la última captura válida ni dejar temporales.
- Manifiesto escrito de forma atómica; si el contenido no cambia se conserva la entrada y el `captured_at` anteriores. Los identificadores usados en rutas se validan contra un patrón seguro.
- Sin dependencias nuevas.

## Archivos afectados

- `data-pipeline/src/qurtuba_geohub_data/collector.py` (nuevo).
- `data-pipeline/tests/test_collector.py` (nuevo).
- `data-pipeline/pyproject.toml` (entrada `qurtuba-collect`).
- `data-pipeline/sources/ayuntamiento-cordoba/source.json` (conjunto curado inicial en `local_copy`).
- `docs/specs/recolector-dataset.md`, `docs/specs/licencia-ckan-municipal.md`, `feature_list.json` y `PROGRESS.md`.

## Impacto documental duradero

- `AGENTS.md`, `ARCHITECTURE.md`, `CONSTRAINTS.md`: no requieren cambios; no hay arquitectura ni dependencias nuevas.
- ADR: no se requiere ADR nuevo; se aplican ADR 0005 y 0009.
- `docs/specs/`: nueva especificación de feature y actualización del estado de la licencia municipal.
- `feature_list.json` y `PROGRESS.md`: evidencias y estados.

## Plan de verificación

- `uv run --directory data-pipeline pytest tests/test_collector.py` y suite completa `pytest`.
- `uv run --directory data-pipeline ruff check src tests`, `ruff format --check src tests` y `mypy src`.
- `uv run --directory data-pipeline qurtuba-validate-registry sources/ayuntamiento-cordoba/source.json`.
- Ejecución real con `uv run --directory data-pipeline qurtuba-collect` dos veces: la primera captura los seis recursos y la segunda los deja sin cambios con los mismos SHA-256.
- `bash ./init.sh` completo.

## Evidencias esperadas

- Resultado de tests, lint, formato, tipos y build.
- Manifiesto de captura real con tamaños, SHA-256 y licencia resuelta (sin versionar los binarios).
- Confirmación de segunda ejecución sin cambios.

## Riesgos y limitaciones

- La validación de formato es estructural y mínima; no sustituye la validación geoespacial de `caracterizacion-recursos`.
- La captura no se publica ni se versiona en Git; el desarrollo del catálogo consumirá el área local o la publicará en la siguiente feature.
- Los recursos pueden cambiar en origen; la re-ejecución detecta el cambio por SHA-256 y actualiza la captura válida. Si el contenido no cambia pero cambian metadatos del registro, se conserva la entrada previa del manifiesto conforme al escenario de reproducibilidad; el refresco de metadatos queda para `metadatos-procedencia`.
- La licencia general del CKAN municipal se acepta por decisión del mantenedor el 2026-12-14 con el riesgo documentado asumido en `licencia-ckan-municipal`.
- El recolector no implementa extracción de archivos comprimidos ni procesamiento de otros formatos; los recursos curados iniciales son GeoJSON.

## Lista de comprobación para validación

- [x] Solo se descargan recursos locales con licencia verificada, sin exclusión y con permiso de descarga.
- [x] Las referencias externas no generan peticiones HTTP ni ficheros.
- [x] La captura valida tamaño, HTML/JSON inválido y formato GeoJSON antes de sustituir el destino.
- [x] Un fallo no borra ni sustituye la última captura válida y no deja temporales.
- [x] La reejecución conserva SHA-256, fichero, manifiesto y `captured_at`.
- [x] El registro curado inicial valida y queda limitado a los seis recursos documentados.
- [x] Tests, gates y `./init.sh` en verde.
- [x] Validación independiente L2 en sesión distinta aceptada y confirmada por el mantenedor el 2026-12-14; PR #134 integrada en `master` (merge `f522663`).
