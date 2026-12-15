# Especificación: metadatos de procedencia de los datasets capturados

Estado: implementada, integrada en `master` mediante la PR #142 (merge `7c52265`, 2026-12-15), corregida mediante las PR #149 (merge `f2c43c3`, 2026-12-15) y #151 (merge `66e82e2`, 2026-12-15), validada de forma independiente en tres ocasiones (tercera con veredicto `accept`) y en estado `accepted` tras la confirmación del mantenedor el 2026-12-15. Issue #136 cerrado.
Feature: `metadatos-procedencia` (área `datos`, `depends_on: ["recolector-dataset"]`, `accepted`, origen `feature_list.json`).
Fecha: 2026-12-14.
Aprobación humana: alcance y especificación aprobados y autorizada la implementación por el mantenedor el 2026-12-15.
Relacionado con: ADR 0001, ADR 0005, ADR 0009, Issue #136, `docs/domain-model.md`, `docs/specs/catalogo-integracion-hibrida-municipal.md`, `docs/specs/recolector-dataset.md` y `docs/specs/licencia-ckan-municipal.md`.

## Objetivo

Generar, a partir del registro curado y del manifiesto del recolector, un fichero JSON de procedencia por dataset en `data-pipeline/out/provenance/<source_id>/<dataset_id>.json` (ignorado por Git y fuera de `public/`). Cada fichero consolida origen, dataset, licencia resuelta, atribución, permisos, hechos de captura o referencia externa, fechas, integridad y transformaciones, con un contrato versionado y validable que consumirá `publicar-dataset-estatico` y la ficha del catálogo.

La feature no publica, no transforma datos y no modifica capturas. Distingue la procedencia de los metadatos de origen de los hechos verificados de captura y no inventa licencias, fechas ni transformaciones.

## No objetivos

- Publicar en `public/` o GitHub Pages, generar índice o interfaz del catálogo (`publicar-dataset-estatico`, `catalogo-listado`, `catalogo-metadatos`).
- Validación geoespacial, CRS, topología o calidad (`caracterizacion-recursos`).
- Transformaciones reales, derivados locales o retención histórica de binarios.
- Cambiar registro, conjunto curado, recolector, capturas o política de licencias.
- Adoptar DCAT-AP-ES, JSON-LD u otro perfil estándar; no se declara conformidad.
- Nuevas dependencias, servidor, base de datos o peticiones HTTP.

## Historia de usuario

Como responsable del catálogo quiero ejecutar un comando tras la recolección que genere un fichero de procedencia por dataset, reproducible y contrastado con las capturas existentes, para que la publicación y la ficha muestren origen, licencia, atribución, fecha y transformaciones sin reinterpretar el registro ni el manifiesto.

## Usuarios y permisos

- Responsable del pipeline: ejecuta `qurtuba-provenance`; lee registro y manifiesto, escribe solo en el directorio de salida local indicado y obtiene errores accionables.
- Publicador y ficha futuros: consumen el JSON sin modificar el registro; los campos de licencia y atribución son obligatorios para mostrar.
- Visitante: no interviene en esta feature; nunca recibe datos de un recurso sin permiso de publicación de metadatos.

## Escenarios de aceptación

1. **Generación completa.** Dado el registro municipal válido con 4 datasets y 6 recursos `local_copy` y el manifiesto real de 6 capturas, cuando se ejecuta `qurtuba-provenance`, entonces se generan 4 JSON en `data-pipeline/out/provenance/ayuntamiento-cordoba-ckan/` con 6 recursos, tamaño y SHA-256 verificados contra los ficheros capturados, licencia CC-BY-3.0 resuelta, atribución literal, evidencia legal, fechas UTC, `transformations: []` y `published_at: null`.
2. **Referencia externa.** Dado un recurso `external_reference` con `metadata_publication_allowed: true` y entrada `external_reference` en el manifiesto, cuando se genera su dataset, entonces su procedencia conserva origen, licencia y enlace, con `capture: null`, sin inventar fecha, tamaño ni checksum.
3. **Metadatos vigentes del registro.** Dado que la licencia o atribución del registro cambia tras la captura sin cambiar URL ni modalidad, cuando se regenera, entonces la procedencia usa la licencia resuelta vigente del registro y conserva los hechos de captura del manifiesto.
4. **Fallo de autorización o integridad.** Dado un registro inválido, un manifiesto ausente, corrupto o con esquema no soportado, una entrada ausente o con URL/modalidad distinta del registro, un recurso local sin licencia verificada, un fichero ausente o un tamaño/SHA-256 que no coincide, o una ruta de fichero insegura, entonces la ejecución falla con `ProvenanceError` y mensaje accionable sin escribir JSON parcial ni sustituir salidas previas.
5. **Derivados fuera de alcance.** Dado un recurso `local_derivative`, cuando se intenta generar procedencia, entonces se rechaza explícitamente para no afirmar que no existen transformaciones.
6. **Reproducibilidad.** Dadas las mismas entradas y reloj, cuando se ejecuta de nuevo, entonces los ficheros no cambian y se conserva `generated_at`; si una salida previa es JSON válido con contenido semántico idéntico, no se reescribe.
7. **CLI controlada.** Dadas rutas inválidas, JSON ilegible, UTF-8 inválido o argumentos erróneos, cuando se ejecuta `qurtuba-provenance`, entonces devuelve código de error y mensaje en stderr sin traceback.

## Hallazgos del repositorio

- `registry.py` y `licenses.py` validan el registro y resuelven la licencia efectiva por recurso; `resolve_license()` es la fuente de verdad para licencia y atribución.
- `collector.py` genera `out/collector/manifest.json` con `schema_version` 1.0 y `pipeline_version` 0.1.0; por recurso guarda identificadores CKAN, URL, modalidad, `status`, `file`, `bytes`, `sha256`, `content_type`, `format_detected` y `captured_at`, además de licencia resuelta en el momento de captura.
- El manifiesto real contiene 6 recursos `captured` (4.310.371 bytes) en 4 datasets; `data-pipeline/out/` está ignorado por Git y `public/` pertenece a la publicación.
- La especificación de `recolector-dataset` delega en esta feature el refresco de metadatos del registro cuando el contenido no cambia.
- No existe aún módulo, contrato ni comando de procedencia; el modelo de `docs/domain-model.md` exige origen, licencia, atribución, fechas de captura/publicación y transformaciones por dataset/distribución.

## Enfoque técnico

- Nuevo módulo `data-pipeline/src/qurtuba_geohub_data/provenance.py` con `generate_provenance()`, `ProvenanceSummary`, `ProvenanceError` y validación del contrato; entrada CLI `qurtuba-provenance` en `data-pipeline/pyproject.toml`, solo biblioteca estándar.
- Opciones CLI: `--registry` (por defecto registro municipal), `--manifest` (por defecto `out/collector/manifest.json`) y `--output-dir` (por defecto `out/provenance`). Sin filtros: procesa todos los datasets del registro.
- Reglas de combinación: el registro validado aporta origen, dataset, recurso, licencia resuelta, atribución, permisos y modalidad vigentes; el manifiesto aporta exclusivamente hechos de captura (`status`, `file`, `bytes`, `sha256`, `content_type`, `format_detected`, `captured_at`) y su `pipeline_version` como `collection_pipeline_version`. Si `source_id`, `dataset_id`, `resource_id`, `url` o `integration_mode` del manifiesto no coinciden con el registro, se falla y se pide reejecutar el recolector; las diferencias solo de licencia, atribución, título o nombre se refrescan desde el registro.
- Esquema JSON 1.0, UTF-8, claves ordenadas, recursos ordenados por `resource_id`:
  - Raíz: `schema_version` (`"1.0"`), `generated_at` (UTC `AAAA-MM-DDTHH:MM:SSZ`), `pipeline_version` (versión del generador), `source` (`id`, `name`, `organization`, `catalog_type`, `base_url`, `api_base_url`, `attribution`, `check_interval_days`), `dataset` (`id`, `title`, `package_id`, `package_name`, `source_url`), `resources`.
  - Cada recurso: `resource_id`, `ckan_resource_id`, `name`, `url`, `format`, `integration_mode`, `metadata_publication_allowed`, `license` (objeto devuelto por `resolve_license`, sin completar campos ausentes), `attribution` (la de la licencia resuelta), `permissions` (`download`, `redistribute`, `transform`), `status`, `source_modified_at` (null si la fuente no lo aporta; nunca inferido de CKAN), `capture`, `transformations` (`[]` en esta feature) y `published_at` (null hasta la publicación estática).
  - `capture` para `local_copy`: `file`, `bytes`, `sha256`, `content_type`, `format_detected`, `captured_at`, `collection_pipeline_version` y `validation` (`status: "passed"`, `integrity_verified: true`, `scope: "collector_structural"`). Refleja la validación estructural del recolector más la comprobación de integridad de esta feature; no equivale a validación geoespacial.
  - `capture` es `null` y `status` es `"external_reference"` para referencias externas; `status` es `"captured"` para copias locales.
- Validación estricta antes de escribir: `load_registry`/`validate_registry`; manifiesto objeto JSON con `schema_version` admitido (`1.0`), `pipeline_version` no vacío y lista `resources` sin entradas duplicadas por `(source_id, resource_id)`; recursos `local_derivative` rechazados; `local_copy` exige licencia verificada sin exclusión, entrada `captured`, ruta relativa POSIX segura dentro del directorio del manifiesto, `bytes` entero positivo, `sha256` hexadecimal de 64 caracteres, `captured_at` UTC válido y fichero real cuyo tamaño y SHA-256 coincidan; `external_reference` exige entrada `external_reference`. Los IDs usados en rutas deben cumplir `^[a-z0-9][a-z0-9._-]*$`.
- Escritura atómica por fichero con temporal y `os.replace`; primero se validan y construyen todos los datasets en memoria y después se crean directorios y se escriben. Cualquier `OSError`, JSON inválido o UTF-8 inválido se convierte en `ProvenanceError` controlado; los temporales se eliminan y un fallo nunca deja JSON parcial. Si el fichero destino existente contiene el mismo contenido salvo `generated_at`, se conserva su `generated_at` y no se reescribe; el resumen distingue escritos y sin cambios.

## Archivos afectados

- `data-pipeline/src/qurtuba_geohub_data/provenance.py` (nuevo): generación, validación, escritura atómica y CLI.
- `data-pipeline/tests/test_provenance.py` (nuevo): pruebas de contrato, integración, errores, CLI y reproducibilidad.
- `data-pipeline/pyproject.toml`: entrada `qurtuba-provenance`.
- `docs/specs/metadatos-procedencia.md`, `feature_list.json` y `PROGRESS.md`: estado, evidencias y continuidad.
- No se modifican `collector.py`, `registry.py`, `licenses.py`, `source.json` ni `public/`.

## Impacto visual

- UI involucrada: no. No hay pantallas ni cambios en `DESIGN.md`; la ficha pública corresponde a `catalogo-metadatos`.

## Impacto documental duradero

- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`: no requieren cambios; se mantiene la arquitectura estática y no hay dependencias ni reglas operativas nuevas.
- ADR: no se requiere ADR nuevo; se aplican ADR 0001, ADR 0005 y ADR 0009.
- `docs/specs/`: nueva especificación de feature; `docs/risks-and-open-questions.md` puede dar por resuelto el modelo al aprobarse.
- `feature_list.json` y `PROGRESS.md`: evidencia de planificación, implementación, verificación y validación.

## Plan de implementación

1. Implementar carga estricta del manifiesto, validación de esquema y construcción del contrato por dataset combinando registro y manifiesto.
2. Implementar verificación de integridad de capturas, escritura atómica, reproducibilidad y CLI `qurtuba-provenance` con errores controlados.
3. Añadir pruebas unitarias, de integración con el registro y manifiesto reales, y de CLI; actualizar documentación, `feature_list.json` y `PROGRESS.md`; ejecutar gates y `./init.sh`.

## Tareas de implementación

- [x] Definir constantes de esquema/versión, `ProvenanceError` y `ProvenanceSummary`.
- [x] Cargar y validar manifiesto (`schema_version`, `pipeline_version`, entradas, duplicados) y contrastarlo con el registro y la licencia resuelta.
- [x] Construir el JSON por dataset con todos los campos obligatorios, referencias externas y rechazo explícito de `local_derivative`.
- [x] Verificar ruta segura, existencia, tamaño y SHA-256 de cada fichero capturado.
- [x] Escribir de forma atómica y reproducible en `out/provenance/<source_id>/<dataset_id>.json`.
- [x] Añadir CLI `qurtuba-provenance` y pruebas de escenarios, errores, CLI y reproducibilidad.
- [x] Actualizar `feature_list.json`, `PROGRESS.md` y la especificación con evidencias.

## Plan de verificación

- `uv run --directory data-pipeline pytest tests/test_provenance.py` y suite completa `pytest`: generación de 4 datasets/6 recursos, campos obligatorios, referencia externa, refresco de licencia, fallos de registro/manifiesto/licencia/integridad/ruta, rechazo de derivados, atomicidad, CLI sin traceback y segunda ejecución sin cambios.
- `uv run --directory data-pipeline ruff check src tests`, `ruff format --check src tests` y `mypy src`.
- `uv run --directory data-pipeline qurtuba-validate-registry sources/ayuntamiento-cordoba/source.json`.
- Ejecución real: `uv run --directory data-pipeline qurtuba-collect` sobre el subconjunto curado y `uv run --directory data-pipeline qurtuba-provenance`; comprobar 4 ficheros, 6 recursos, 4.310.371 bytes, SHA-256 documentados, licencia y evidencia; repetir y confirmar 0 escritos y 4 sin cambios.
- `./init.sh` ejecuta el gate no bloqueante estándar del repositorio, sin iniciar servidores; tras sus comprobaciones puede imprimir el comando manual anterior. En PowerShell se invoca con `& 'C:\Program Files\Git\bin\bash.exe' ./init.sh`.
- No existe suite E2E persistente en el pipeline; la CLI y el contrato se cubren con pruebas de integración y ejecución real. No hay UI que requiera E2E.

## Evidencias esperadas

- Salida de tests, lint, formato, tipos, validador de registro y `./init.sh`.
- Ficheros de procedencia generados (ignorados por Git) y resumen de ejecución: datasets/recursos, bytes totales, SHA-256 y segunda ejecución sin cambios.
- Registro en `feature_list.json` y `PROGRESS.md`; validación independiente L2 en sesión distinta antes de `accepted`.

## Evidencias de implementación

- Implementado `data-pipeline/src/qurtuba_geohub_data/provenance.py` con `generate_provenance()`, `ProvenanceSummary`, `ProvenanceError`, `validate_provenance()` y la entrada CLI `qurtuba-provenance` en `data-pipeline/pyproject.toml`; contrato JSON 1.0 por dataset en `data-pipeline/out/provenance/<source_id>/<dataset_id>.json`, manifiesto validado, verificación de integridad, escritura atómica y reproducibilidad. Solo biblioteca estándar; sin cambios en `collector.py`, `registry.py`, `licenses.py`, `source.json`, capturas ni `public/`.
- Pruebas: `data-pipeline/tests/test_provenance.py` con 53 casos; suite Python completa con 181 tests en verde. Cubren generación local y referencia externa, refresco de licencia/atribución/título/nombre, errores de registro y manifiesto, autorización y derivados, integridad y rutas seguras, escritura previa a fallo y atomicidad, reproducibilidad, CLI controlada y validación del contrato.
- Gates: `ruff check src tests`, `ruff format --check src tests`, `mypy src`, `qurtuba-validate-registry sources/ayuntamiento-cordoba/source.json` y `./init.sh` en verde.
- Ejecución real: `qurtuba-collect` dejó las 6 capturas sin cambios; `qurtuba-provenance` generó 4 JSON con 6 recursos `captured`, 4.310.371 bytes verificados, licencia `CC-BY-3.0` y atribución literal; segunda ejecución con 0 escritos y 4 sin cambios. Los ficheros quedan en `data-pipeline/out/provenance` (ignorado por Git).
- Integración: PR #142 integrada en `master` mediante merge `7c5226586c9cd567729feaad2cfcc5a06b0d7970` (`7c52265`) el `2026-12-15T07:37:03Z`; la documentación de integración se incorporó mediante la PR #144 (merge `cfa0ea1`, 2026-12-15) y la corrección de hallazgos mediante la PR #149 (merge `f2c43c3`, 2026-12-15). La especificación sigue siendo la fuente de verdad del contrato de procedencia; la feature permanece en `passing` y el Issue #136 abierto.
- Validación independiente L2 en sesión distinta (2026-12-15): veredicto `revise` con dos hallazgos medios y uno bajo. Se corrigió la reutilización de salidas existentes para validar el contrato completo y comparar tipos JSON estrictos ignorando solo `generated_at`; se convirtieron en `ProvenanceError` los fallos de parseo JSON (`ValueError`/`RecursionError`), los surrogados sueltos y cualquier error de serialización UTF-8 antes de crear directorios o escribir; y se marcó resuelta la pregunta abierta del modelo en `docs/risks-and-open-questions.md`. Añadidas pruebas de regresión (65 tests en `test_provenance.py`): salida existente con `generated_at` nulo, bytes flotante, booleano entero o intervalo flotante; entero gigante en manifiesto y salida existente; surrogados sueltos en manifiesto y CLI sin traceback ni escrituras parciales.
- Segunda validación independiente L2 en sesión distinta (2026-12-15): veredicto `revise`; las correcciones anteriores se confirmaron resueltas, pero un registro JSON profundamente anidado en `qurtuba-provenance` escapaba como `RecursionError` con traceback. Corregido en la rama `fix/metadatos-procedencia-recursion`: `main()` captura `RecursionError` al cargar el registro sin modificar `registry.py`; añadidas 5 pruebas de regresión para registro, manifiesto y salida existente con JSON profundamente anidado en generación y CLI sin traceback ni escrituras parciales (70 tests en `test_provenance.py`, 198 en la suite Python).
- Tercera validación independiente L2 en sesión distinta (2026-12-15): veredicto `accept` sin hallazgos críticos, altos, medios ni bajos; confirmó la corrección de `RecursionError` en CLI y API sin traceback ni escrituras parciales, el contrato completo, la seguridad y la coherencia documental, con 198 tests y `./init.sh` en verde.
- Integración final: PR #151 integrada en `master` mediante merge `66e82e2c88d7fd6142fd72f94cf295d971359677` (`66e82e2`) el `2026-12-15T13:39:39Z` con CI en verde; el registro documental previo se incorporó mediante la PR #150 (merge `13f7965`, 2026-12-15T13:42:26Z).
- Aceptación: tras la validación independiente L2 aceptada y la confirmación del mantenedor el 2026-12-15, `metadatos-procedencia` pasa a `accepted` y el Issue #136 se cierra. Registro documental de cierre en la rama `docs/metadatos-procedencia-aceptacion`.

## Riesgos y limitaciones

- El esquema es propio y versionado; no declara conformidad con DCAT-AP-ES ni JSON-LD, que requerirán especificación propia.
- La procedencia refleja la validación estructural del recolector y la integridad del fichero; no certifica CRS, topología ni calidad geoespacial.
- La licencia general del CKAN municipal mantiene el riesgo jurídico documentado y aceptado en `licencia-ckan-municipal`.
- Los derivados locales quedan fuera hasta disponer de un pipeline que describa transformaciones reales; no se rellenan con listas vacías engañosas.
- `published_at` y `source_modified_at` quedan nulos mientras no exista publicación o dato aportado por la fuente; no se infieren fechas.

## Lista de comprobación para validación

- [x] Aprobación humana del alcance y de la especificación antes de implementar (L2).
- [x] Implementación dentro del alcance; sin cambios en `public/`, capturas, registro, recolector ni dependencias.
- [x] Escenarios de aceptación y campos obligatorios verificados con pruebas y ejecución real.
- [x] Integridad, rutas seguras, errores controlados y ausencia de JSON parcial verificadas de forma adversarial.
- [x] Reproducibilidad y refresco de metadatos del registro comprobados.
- [x] `pytest`, `ruff check`, `ruff format --check`, `mypy src`, `qurtuba-validate-registry` y `./init.sh` en verde.
- [x] `feature_list.json`, `PROGRESS.md` y especificación actualizados; validación independiente L2 aceptada y confirmada por el mantenedor el 2026-12-15; feature en `accepted` e Issue #136 cerrado.
