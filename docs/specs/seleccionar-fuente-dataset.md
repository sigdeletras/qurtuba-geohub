# Feature Implementation Spec: Seleccionar la fuente abierta inicial

## Source Feature

- `id`: `seleccionar-fuente-dataset`
- `area`: `catalogo`
- `depends_on`: ninguna
- `status`: `accepted`
- `source`: `feature_list.json`
- `issue`: [sigdeletras/qurtuba-geohub#28](https://github.com/sigdeletras/qurtuba-geohub/issues/28)
- `selected_resource`: `2acd72b7-f921-4cd6-a54a-dd716283c0d6`
- `selected_dataset`: `26295d6b-02a8-4a77-93a0-8e8f45bd36fb`

## Goal

Seleccionar y justificar una primera fuente/dataset oficial de Córdoba que pueda registrarse como candidato aprobado para el catálogo de Qurtuba, sin iniciar descarga, transformación ni publicación automática. La selección debe conservar trazabilidad de URL, organismo, licencia, atribución y frecuencia de revisión.

La feature termina con una entrada curada en el registro JSON y con documentación verificable. Puede admitir una referencia externa cuando se permita publicar metadatos y enlace, pero no puede declarar una licencia redistribuible ni permisos locales sin evidencia suficiente.

## Non-Goals

- Descargar el recurso seleccionado.
- Crear un recolector, workflow remoto o proceso automático de actualización.
- Publicar el dataset en la aplicación o en el repositorio.
- Transformar geometrías, convertir formatos o definir distribuciones derivadas.
- Seleccionar el conjunto completo de fuentes o datasets del catálogo.
- Asociar el recurso a áreas demostrativas; la asociación territorial se hará por una feature posterior.
- Resolver validez jurídica o normativa fuera de la revisión documental registrada.

## Job Story

Cuando el mantenedor necesita añadir el primer conjunto municipal al catálogo,
quiero identificar un origen oficial y registrar sus condiciones verificables,
para que el proyecto pueda distinguir referencias permitidas de copias o derivados autorizados.

## Users And Permissions

- Mantenedor: selecciona el recurso, revisa la evidencia legal y añade la entrada curada al registro.
- Desarrolladores y agentes: ejecutan la validación estructural; no pueden aprobar licencias por inferencia.
- Usuarios públicos: no reciben todavía una distribución nueva de esta feature.

## Acceptance Scenarios

### Scenario 1: Primera fuente oficial seleccionada

Given el portal CKAN del Ayuntamiento de Córdoba está disponible y es identificado como fuente oficial
When el mantenedor registra una fuente candidata
Then la entrada declara nombre, organismo, URL base, API, atribución, política por recurso y frecuencia de comprobación
And el registro pasa `validate_registry`.

### Scenario 2: Dataset concreto curado

Given existe un dataset oficial con identificadores CKAN observables
When se incorpora a `sources/ayuntamiento-cordoba/source.json`
Then declara `id`, `package_id`, `package_name`, título, URL original y al menos un recurso seleccionado
And conserva la URL y el identificador original del recurso.

### Scenario 3: Licencia y redistribución comprobadas

Given se pretende permitir una referencia externa, copia local o derivado
When se revisa la licencia y los permisos aplicables
Then se registra el estado preciso, URL de evidencia, fecha de revisión y permisos booleanos
And una copia o derivado solo se registra con licencia verificada y permisos positivos.

### Scenario 4: Licencia no especificada

Given el dataset CKAN declara `license_id=notspecified` o no aporta URL de licencia
When el implementador evalúa el recurso
Then no lo marca como redistribuible ni utiliza `local_copy` o `local_derivative`
And puede usar `external_reference` únicamente si el mantenedor verifica que se permite publicar metadatos y enlace.

### Scenario 5: Evidencia insuficiente

Given no existe evidencia verificable de la licencia o de la redistribución
When se intenta completar la selección
Then la feature permanece bloqueada o pendiente
And la documentación explica que no se aprobó una distribución local.

### Scenario 6: Sin descarga ni publicación

Given se completa la selección documental
When se ejecutan las verificaciones
Then no se crean copias binarias, distribuciones derivadas ni publicaciones estáticas
And no cambia el comportamiento visible de la aplicación.

## Repository Research

### Files Inspected

- `feature_list.json` — identifica la feature, dependencias y criterios de aceptación.
- `docs/adr/0005-catalogo-hibrido-registro-y-recolector.md` — fija la selección curada y prohíbe redistribuir sin permisos.
- `docs/specs/validar-registro-fuentes.md` — define el contrato de dataset, recurso, licencia y permisos.
- `docs/specs/registro-fuentes.md` — describe la fuente CKAN municipal ya registrada.
- `docs/specs/catalogo-integracion-hibrida-municipal.md` — documenta el piloto y sus candidatos.
- `data-pipeline/sources/ayuntamiento-cordoba/source.json` — contiene la fuente municipal actual con `datasets: []`.
- `data-pipeline/src/qurtuba_geohub_data/registry.py` — valida el registro sin consultarlo jurídicamente ni remotamente.
- `data-pipeline/tests/test_registry.py` — cubre licencias, permisos y entradas válidas/inválidas.
- `PROGRESS.md` — confirma que el registro y su validador están aceptados y que los datasets siguen pendientes.
- `docs/risks-and-open-questions.md` — identifica licencias y redistribución como riesgo abierto.
- `docs/build-brief.md` — fija que el catálogo conserva alcance municipal y que la selección inicial está pendiente.

### Existing Patterns To Follow

- Mantener el portal CKAN como fuente registrada en `source.json`.
- Representar licencias y permisos por recurso, no solo por fuente.
- Usar identificadores originales CKAN y un identificador estable de Qurtuba.
- Mantener `automatic_publication: false` y `selection_mode: curated_allowlist`.
- Mantener la validación estructural en el pipeline Python y su suite pytest.
- Registrar la justificación y la evidencia como texto o enlaces versionados.

### Current Gaps

- El registro municipal tiene fuente y política, pero `datasets` está vacío.
- No existe una selección aprobada con licencia verificable y permisos documentados.
- La consulta CKAN realizada durante el análisis encontró el candidato “Zonas verdes por distritos” (`c771b677-cf63-47b9-8390-e93ac77771c6`) con licencia `notspecified`.
- Tampoco existe evidencia remota capturada en el repositorio para atribución específica, frecuencia real del recurso o permisos de redistribución.

### Selección Implementada

Se incorpora como referencia externa el recurso oficial “Zonas de carga y descarga”:

- Dataset CKAN: `26295d6b-02a8-4a77-93a0-8e8f45bd36fb` (`movilidad-cartografia`).
- Recurso CKAN: `2acd72b7-f921-4cd6-a54a-dd716283c0d6`.
- Nombre: Zonas de carga y descarga.
- Formato declarado: GeoJSON.
- URL de origen: URL de descarga CKAN indicada en el registro.
- Modalidad: `external_reference`.
- Licencia: `unknown`, porque el paquete declara `notspecified` y no se encontró una licencia específica verificable.
- Permisos: descarga, redistribución y transformación desactivados.

Esta selección no autoriza descarga para republicar, copia local ni derivado. La ficha puede incluir metadatos y enlaces cuando se permita publicar dichos metadatos.

## Technical Approach

La implementación debe primero seleccionar un recurso concreto y comprobar sus metadatos remotos. Como candidato principal documentado por el repositorio, puede evaluarse “Zonas verdes por distritos”, cuyo paquete CKAN y recursos GeoJSON son observables. También puede considerarse otro recurso municipal si ofrece mejor evidencia y evita ampliar el alcance.

La selección debe registrarse en `source.json` como dataset curado. Si existe una licencia y permisos verificables, puede elegirse `local_copy` o `local_derivative`; si no hay evidencia suficiente, solo puede quedarse como `external_reference` con metadatos permitidos o no incorporarse.

La comprobación humana debe distinguir:

- licencia del paquete y del recurso concreto;
- autorización para descargar y redistribuir;
- autorización para transformar si se eligiera derivado;
- URL y fecha de la evidencia consultada;
- atribución exigida;
- frecuencia declarada o observada de revisión.

No se debe asumir que la disponibilidad pública o la licencia general del portal se aplica al recurso.

## Expected File Changes

- `data-pipeline/sources/ayuntamiento-cordoba/source.json` — modificar; incorporar el dataset y recurso aprobados.
- `docs/specs/seleccionar-fuente-dataset.md` — crear con esta especificación; ya existe tras la ejecución de planning.
- `docs/specs/registro-fuentes.md` — actualizar solo si cambia el estado o el ejemplo principal del registro.
- `docs/specs/catalogo-integracion-hibrida-municipal.md` — actualizar solo si la selección confirma o descarta el candidato de zonas verdes.
- `PROGRESS.md` — actualizar al finalizar la implementación con evidencia y estado de la feature.
- `feature_list.json` — cambiar a `passing` solo después de la propia verificación, no como parte del planning.

No se esperan cambios de frontend ni dependencias para esta feature.

## Visual Design Impact

- UI involved: no
- Design source: no aplica
- Screens or states affected: ninguna
- New design artifact required: no

## Durable Documentation Impact

- `ARCHITECTURE.md`: not needed — no se cambia arquitectura.
- `CONSTRAINTS.md`: not needed — las reglas ya están en ADR 0005 y en las specs existentes.
- `AGENTS.md`: not needed — no cambia el workflow operativo.
- Other docs: `docs/specs/registro-fuentes.md` y `docs/specs/catalogo-integracion-hibrida-municipal.md` solo si se modifica el estado o el candidato.

## Implementation Plan

1. Confirmar el dataset candidato y sus identificadores originales mediante CKAN.
2. Revisar la licencia específica del recurso y las condiciones de reutilización del portal.
3. Registrar atribución, URL de evidencia, fecha de revisión y permisos.
4. Si los permisos son insuficientes, dejar el dataset fuera o documentarlo como referencia externa permitida.
5. Añadir el dataset seleccionado a `source.json` con modalidad y permisos consistentes con el contrato.
6. Ejecutar el validador y las pruebas Python.
7. Actualizar únicamente la documentación afectada y registrar la evidencia.

## Implementation Tasks

- [ ] Elegir el dataset oficial concreto o justificar formalmente por qué se descarta el candidato.
- [ ] Guardar `package_id`, `package_name`, `source_url`, `resource_id` y URL del recurso.
- [ ] Registrar atribución y frecuencia de comprobación para el recurso o confirmar que está pendiente.
- [ ] Revisar licencia, redistribución y transformación; conservar la evidencia URL y fecha.
- [ ] Elegir `external_reference`, `local_copy` o `local_derivative` según evidencia.
- [ ] Añadir el dataset seleccionado a `source.json`.
- [ ] Ejecutar `uv run python -m qurtuba_geohub_data.registry`.
- [ ] Ejecutar pruebas y quality gates del repositorio.
- [ ] Actualizar documentación y registros de progreso sin marcar aceptación independiente.

## Verification Plan

- Consultar CKAN package/resource y comparar IDs y URLs con `source.json`.
- Ejecutar:

```bash
uv run --directory data-pipeline python -m qurtuba_geohub_data.registry
uv run --directory data-pipeline pytest
uv run --directory data-pipeline ruff check src tests
uv run --directory data-pipeline ruff format --check src tests
uv run --directory data-pipeline mypy src
./init.sh
```

- Revisar manualmente que la evidencia de licencia permite la modalidad declarada.
- Confirmar que no se creó una descarga, distribución local ni cambio visual.
- Ejecutar `npm run check` y `npm run build` si `init.sh` no los cubre por el entorno actual.

## Evidence To Capture

- Resultado de la consulta CKAN con package ID, resource ID, título, formato y URL.
- URL y captura o extracto de la licencia o condiciones revisadas.
- Fecha de revisión y atribución requerida.
- Resultado de `validate_registry`.
- Resultado de pytest y gates de calidad.
- Nota explícita de si el recurso quedó como referencia externa, copia autorizada o fue descartado.
- Actualización posterior de `feature_list.json` y `PROGRESS.md`, sin inferir aceptación de validación independiente.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] A source and, if approved, a concrete resource are documented.
- [ ] License, attribution and review evidence are present and not inferred.
- [ ] Redistribution is authorized before declaring `local_copy` or `local_derivative`.
- [ ] `source.json` passes structural and permission validation.
- [ ] No download, transformation or publication was implemented.
- [ ] No frontend or visual behavior was changed.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated catalog or architecture work was added.
