# Especificación: validación de entradas del registro de fuentes

Estado: implementada y aceptada tras integración del PR #20.  
Feature: `validar-registro-fuentes`.  
Relacionado con: ADR 0005, `docs/specs/registro-fuentes.md` y `docs/specs/catalogo-integracion-hibrida-municipal.md`.

## Objetivo

Impedir que una entrada incompleta o una configuración de publicación insegura se considere válida en el registro curado. La validación cubre la estructura de fuente, dataset y recurso, así como la declaración explícita de licencia, evidencia y permisos.

El validador es una puerta de calidad del registro. No consulta CKAN, no descarga recursos y no certifica jurídicamente las licencias.

## Modelo mínimo del registro

La fuente conserva el contrato de `registro-fuentes`. Su campo `datasets` puede permanecer vacío mientras no se hayan seleccionado conjuntos concretos. Cuando se incorpora un dataset, debe declarar:

- `id`: identificador estable de Qurtuba.
- `package_id` y `package_name`: identificadores del paquete CKAN de origen.
- `title`: título legible.
- `source_url`: URL HTTP(S) de la ficha original.
- `resources`: lista no vacía de recursos seleccionados explícitamente.

Cada recurso debe declarar:

- `id`: identificador estable del recurso en Qurtuba.
- `resource_id`: identificador original del recurso en CKAN.
- `name`, `url` y `format`: nombre, URL de acceso y formato.
- `integration_mode`: `external_reference`, `local_copy` o `local_derivative`.
- `attribution`: atribución que debe mostrarse.
- `metadata_publication_allowed`: confirmación explícita de que se permite publicar los metadatos y el enlace.
- `license`: estado y evidencia de revisión.
- `permissions`: permisos explícitos de descarga, redistribución y transformación.

Los identificadores Qurtuba y los identificadores originales se validan por separado para evitar duplicados dentro de una fuente.

## Contrato de licencia y permisos

El objeto `license` declara:

- `status`: `verified`, `pending`, `restricted`, `unknown` o `verified_by_general_terms`.
- `identifier`: identificador o nombre de licencia cuando esté verificada.
- `evidence_url`: URL de la evidencia consultada cuando esté verificada.
- `reviewed_at`: fecha de revisión en formato ISO `AAAA-MM-DD` cuando esté verificada.

El estado `verified_by_general_terms` se admite solo cuando la fuente declara `license_policy.mode: "general_terms"` con una `general_license` completa. La evidencia, el identificador y la fecha se resuelven desde la política de la fuente y no se duplican en el recurso. El recurso debe repetir la atribución literal de la fuente. Puede declarar una `exclusion` (`personal_data`, `third_party_rights`, `logos_and_coats_of_arms` u `other`) con su `exclusion_reason`; en ese caso la modalidad debe ser `external_reference` y los tres permisos deben ser `false`. El contrato completo se detalla en [licencia-ckan-municipal](licencia-ckan-municipal.md).

El objeto `permissions` declara tres booleanos obligatorios:

- `download`: permiso de descarga.
- `redistribute`: permiso de redistribución.
- `transform`: permiso de transformación.

Reglas de publicación:

| Modalidad | Requisitos |
|---|---|
| `external_reference` | Metadatos y enlace expresamente permitidos. Se admite licencia pendiente, desconocida o restringida, pero el recurso no se copia ni se redistribuye. |
| `local_copy` | Licencia verificada, evidencia URL, fecha de revisión, permiso de descarga y permiso de redistribución. |
| `local_derivative` | Todos los requisitos de copia local y, además, permiso explícito de transformación. |

Una licencia verificada no implica por sí sola que todos los permisos estén concedidos. Los permisos se declaran de forma independiente.

## Comportamiento del validador

- Acumula errores y los presenta indicando la ruta del campo que incumple el contrato.
- Rechaza estructuras incompletas, identificadores duplicados, URLs no HTTP(S), modalidades desconocidas y tipos incorrectos.
- Rechaza recursos cuyo productor no permita publicar sus metadatos o enlaces.
- Rechaza copias y derivados sin evidencia y permisos suficientes.
- Acepta el registro municipal actual con `datasets: []`; no obliga a inventariar datasets antes de su selección.
- Mantiene la validación desde línea de comandos mediante `qurtuba-validate-registry` y `python -m qurtuba_geohub_data.registry`.

## Límites

El validador comprueba que la evidencia y los permisos estén declarados de forma coherente. No verifica que una URL de evidencia exista, no interpreta el texto legal, no comprueba que quien declara los permisos tenga autoridad y no sustituye la revisión humana de cada recurso. Tampoco realiza consultas al portal CKAN ni descarga datos.

La selección de datasets y recursos continúa siendo una allowlist curada en Git. La publicación automática sigue desactivada.

## Criterios de aceptación

- [x] Validar la estructura mínima de datasets y recursos.
- [x] Exigir estado de licencia y declaración explícita de permisos por recurso.
- [x] Impedir copias locales sin licencia verificada y permisos de descarga y redistribución.
- [x] Impedir derivados sin permiso de transformación.
- [x] Permitir referencias externas solo si está permitida la publicación de metadatos y enlaces.
- [x] Detectar identificadores duplicados y recursos incompletos.
- [x] Mantener válido el registro actual sin datasets seleccionados.
- [x] Cubrir escenarios válidos e inválidos mediante pruebas automatizadas.
- [x] Ejecutar los gates completos del repositorio y revisar el resultado de CI (checks `quality`, `build` y `deploy` satisfactorios tras la integración del PR #20).

