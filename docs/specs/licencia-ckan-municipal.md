# Especificación: licencia general del CKAN municipal

Estado: implementada y aceptada por el mantenedor el 2026-12-14; riesgo jurídico documentado asumido para usar los datos con la licencia general del aviso legal aunque no exista evidencia específica de términos del catálogo.
Feature: `licencia-ckan-municipal`.
Relacionado con: ADR 0009, ADR 0005, Issue #58, `docs/specs/validar-registro-fuentes.md` y `docs/specs/catalogo-integracion-hibrida-municipal.md`.

## Objetivo

Aplicar al registro curado y a su validador la licencia general CC BY 3.0 que el aviso legal del Ayuntamiento de Córdoba declara para los contenidos del portal municipal. La licencia se declara una vez en la fuente, se resuelve por recurso y permite catalogar los recursos del CKAN municipal como descargables y reutilizables, con atribución literal, evidencia y exclusiones explícitas.

La política no replica el portal completo ni autoriza por sí sola una copia local: la copia sigue siendo curada y exige permisos declarados. El validador comprueba coherencia estructural; no interpreta el texto legal ni verifica remotamente la evidencia.

## Evidencia legal

| Elemento | Valor |
|---|---|
| Licencia | Creative Commons Reconocimiento 3.0 (`CC-BY-3.0`) |
| Evidencia | <https://www.cordoba.es/aviso-legal> |
| Fecha de comprobación | 2026-12-08 |
| Atribución literal | «Información obtenida del Portal del Ayuntamiento de Córdoba» |
| Condiciones | Citar la fuente; mantener la misma obligación en los derivados; no desnaturalizar el sentido de la información; no reproducir logotipos, escudos, símbolos ni marcas sin autorización |
| Marco de datos abiertos | <https://www.cordoba.es/transparencia/datosabiertos> |
| Catálogo | <https://datosabiertos.cordoba.es/ckan/> |

La página institucional de datos abiertos describe la publicación como «abierta, regular y reutilizable», pero no contiene el texto de la licencia. El aviso legal es la evidencia aplicable. El catálogo no declara licencia por dataset: en la organización AYUNTAMIENTO DE CÓRDOBA, 68 datasets usan `notspecified` y 67 no tienen campo de licencia. Por eso la licencia se declara como política general de la fuente y no se atribuye al campo de licencia del dataset.

## Alcance

- Fuente CKAN del Ayuntamiento de Córdoba ya registrada (`ayuntamiento-cordoba-ckan`).
- Registro curado en `data-pipeline/sources/ayuntamiento-cordoba/source.json`.
- Validador `qurtuba-validate-registry` y `python -m qurtuba_geohub_data.registry`.
- Resolución de la licencia efectiva de cada recurso para su uso por el publicador y la ficha.
- Pruebas automatizadas, documentación y migración del recurso municipal registrado.

Queda fuera de esta feature descargar o replicar el portal, generar las 2.028 entradas de recursos, implementar la interfaz pública de la ficha y clasificar jurídicamente cada recurso. La representación visual de la licencia se verifica en `catalogo-metadatos`; esta feature deja el contrato y la resolución de datos que esa ficha consumirá.

## Contrato del registro

### Política de la fuente

`license_policy.mode` admite dos valores:

- `per_resource`: comportamiento vigente. Cada recurso debe justificar su propia licencia. Es el modo de las fuentes distintas de la municipal.
- `general_terms`: la fuente declara una licencia general aplicable a los recursos no excluidos. Exige el objeto `general_license`.

Los campos `require_verified_for_local_publication: true` y `unknown_license_mode: "external_reference_only"` se mantienen obligatorios en ambos modos.

`general_license` declara:

- `identifier`: identificador de la licencia, `CC-BY-3.0` en la fuente municipal.
- `name`: nombre legible, «Creative Commons Atribución 3.0».
- `evidence_url`: URL HTTP(S) de la evidencia consultada.
- `evidence_checked_at`: fecha ISO `AAAA-MM-DD` de comprobación.
- `attribution`: atribución literal exigida.
- `conditions`: resumen no vacío de las obligaciones aplicables.

`general_license` solo se admite cuando `mode` es `general_terms`. En `per_resource` su presencia es un error para evitar políticas ambiguas.

Ejemplo de la fuente municipal:

```json
"license_policy": {
  "mode": "general_terms",
  "require_verified_for_local_publication": true,
  "unknown_license_mode": "external_reference_only",
  "general_license": {
    "identifier": "CC-BY-3.0",
    "name": "Creative Commons Atribución 3.0",
    "evidence_url": "https://www.cordoba.es/aviso-legal",
    "evidence_checked_at": "2026-12-08",
    "attribution": "Información obtenida del Portal del Ayuntamiento de Córdoba",
    "conditions": "Citar la fuente, mantener la misma obligación en los derivados, no desnaturalizar la información y no reproducir logotipos, escudos, símbolos ni marcas sin autorización."
  }
}
```

### Licencia del recurso

`license.status` admite un estado nuevo, `verified_by_general_terms`, además de los existentes `verified`, `pending`, `restricted` y `unknown`.

Reglas del estado `verified_by_general_terms`:

- Solo es válido si la fuente declara `license_policy.mode = "general_terms"` y su `general_license` está completa.
- La evidencia no se duplica en el recurso: `identifier`, `evidence_url` y `reviewed_at` no se admiten en este estado. Se resuelven desde `general_license`, que es la única fuente de verdad. Duplicarlos es un error.
- `attribution` del recurso debe coincidir exactamente con `general_license.attribution`.
- `exclusion` es opcional y, si existe, debe ser uno de: `personal_data`, `third_party_rights`, `logos_and_coats_of_arms` u `other`.
- Con `exclusion`, `exclusion_reason` es obligatorio y no vacío; `integration_mode` debe ser `external_reference`; y `permissions.download`, `permissions.redistribute` y `permissions.transform` deben ser `false`.
- Sin `exclusion`, el estado equivale a licencia verificada para las reglas de copia local y derivados, pero los permisos siguen declarándose de forma explícita e independiente.

Ejemplos:

```json
"license": {
  "status": "verified_by_general_terms"
}
```

```json
"license": {
  "status": "verified_by_general_terms",
  "exclusion": "personal_data",
  "exclusion_reason": "El recurso contiene datos personales identificativos."
}
```

Un recurso excluido puede omitirse del catálogo o mantenerse como referencia externa de metadatos, siempre con `metadata_publication_allowed: true` y todos los permisos en `false`. No se copia, no se transforma y no se publica como distribución local.

### Permisos y modalidades

Las reglas de `validar-registro-fuentes` se mantienen:

| Modalidad | Requisitos |
|---|---|
| `external_reference` | Metadatos y enlace permitidos. Admite licencia pendiente, desconocida, restringida o excluida, sin copia ni redistribución. |
| `local_copy` | Licencia `verified` o `verified_by_general_terms` sin exclusión; evidencia resuelta; permiso de descarga y de redistribución. |
| `local_derivative` | Todo lo anterior y permiso explícito de transformación. |

La licencia CC BY 3.0 permite uso comercial y obras derivadas, pero el validador no infiere permisos: el registro debe declararlos. Un recurso con `verified_by_general_terms` y sin exclusión puede autorizar copia y derivado solo si los tres permisos son `true`.

## Resolución de la licencia efectiva

El pipeline expone una función de resolución que, dado un recurso y su fuente, devuelve la licencia efectiva que consumirán el publicador y la ficha:

```json
{
  "identifier": "CC-BY-3.0",
  "name": "Creative Commons Atribución 3.0",
  "evidence_url": "https://www.cordoba.es/aviso-legal",
  "evidence_checked_at": "2026-12-08",
  "attribution": "Información obtenida del Portal del Ayuntamiento de Córdoba",
  "conditions": "Citar la fuente, mantener la misma obligación en los derivados, no desnaturalizar la información y no reproducir logotipos, escudos, símbolos ni marcas sin autorización.",
  "source": "general_terms",
  "exclusion": null
}
```

- Para `verified` devuelve los campos propios del recurso.
- Para `verified_by_general_terms` devuelve los de `general_license` y la exclusión del recurso, si existe.
- Para `pending`, `restricted` o `unknown` no inventa licencia: devuelve el estado y los datos disponibles.
- La resolución falla si la fuente o el recurso incumplen el contrato.

La ficha mostrará el identificador y nombre de la licencia, el enlace a la evidencia, la fecha de comprobación, la atribución literal, un resumen de condiciones y, cuando exista, la exclusión con su motivo. Debe indicar que la licencia procede de los términos generales del portal y no de una declaración del dataset. La obligación de atribución se mantiene en copias y derivados.

## Comportamiento del validador

- Acepta `license_policy.mode` `per_resource` y `general_terms`; rechaza cualquier otro valor.
- Exige `general_license` completa en `general_terms` y la prohíbe en `per_resource`.
- Valida `evidence_url` como HTTP(S) y `evidence_checked_at` como fecha ISO.
- Rechaza `verified_by_general_terms` en fuentes `per_resource`.
- Rechaza la duplicación de evidencia en el recurso y la atribución distinta de la literal.
- Rechaza códigos de exclusión desconocidos, exclusiones sin motivo y exclusiones con permisos activos o modalidad local.
- Mantiene la exigencia de licencia `verified` con evidencia para las demás fuentes.
- Acumula errores con la ruta del campo, como el validador actual.
- Conserva la validación por línea de comandos y no realiza peticiones de red.

## Migración del registro actual

- La fuente `ayuntamiento-cordoba-ckan` pasa a `mode: general_terms` con `general_license` y la evidencia del aviso legal.
- El recurso «Zonas de carga y descarga» pasa a `license.status: verified_by_general_terms` y actualiza su atribución a la literal. Sus permisos se activan si no concurre exclusión y su modalidad sigue siendo `external_reference` hasta que el recolector autorice una copia local.
- Los registros con `per_resource` no cambian y siguen siendo válidos.
- El estado formal de la feature pasa a `passing` tras las verificaciones y a `accepted` cuando el procedimiento L2 lo requiera.

## Límites

- El validador no interpreta el aviso legal ni certifica la licencia de cada recurso; solo comprueba que la política, la evidencia y las exclusiones estén declaradas de forma coherente.
- No se verifica que la URL de evidencia siga publicada ni que su contenido no haya cambiado. La fecha de comprobación y la revisión humana quedan registradas.
- La licencia general no cubre datos personales, derechos de terceros ni logotipos, escudos, símbolos y marcas. La exclusión es una decisión humana documentada.
- No se replica el portal: los 2.028 recursos y 0,72 GB estimados se enlazan al origen. La copia local se limita al subconjunto curado que necesiten el pipeline y el visor, por el límite de GitHub Pages.
- Las cifras y URLs son evidencia fechada; un cambio del aviso legal o de los términos del catálogo obliga a revisar la política.
- La extensión del aviso legal, que habla de «textos» y de derechos del Ayuntamiento, a todos los ficheros del catálogo requiere revisión jurídica y queda como riesgo aceptado en el ADR 0009.

## Criterios de aceptación

- [ ] La fuente municipal declara `mode: general_terms` con licencia, evidencia, fecha, atribución literal y condiciones.
- [ ] El validador acepta `verified_by_general_terms` solo en fuentes con términos generales completos.
- [ ] El validador rechaza `general_license` incompleta, ausente o presente en `per_resource`.
- [ ] El validador rechaza la evidencia duplicada y la atribución distinta de la literal.
- [ ] Las exclusiones exigen motivo, modalidad externa y permisos desactivados.
- [ ] Las copias y derivados solo se autorizan con licencia resuelta y permisos explícitos.
- [ ] Los registros `per_resource` existentes siguen siendo válidos.
- [ ] La licencia efectiva se resuelve con licencia, atribución, evidencia, fecha y exclusión.
- [ ] El registro municipal migrado valida desde línea de comandos.
- [ ] Las pruebas cubren los casos válidos e inválidos y los gates del repositorio pasan en CI.
- [ ] La documentación afectada refleja la política y sus límites.

## Pruebas previstas

1. Fuente `general_terms` completa aceptada.
2. Fuente `general_terms` sin `general_license` rechazada.
3. `general_license` sin `identifier`, `evidence_url`, `evidence_checked_at`, `attribution` o `conditions` rechazada.
4. `evidence_checked_at` con formato inválido rechazada.
5. `general_license` en `per_resource` rechazada.
6. `verified_by_general_terms` en una fuente `per_resource` rechazada.
7. Recurso con `verified_by_general_terms` sin exclusión aceptado en copia local con permisos completos.
8. Copia local con `verified_by_general_terms` y `redistribute: false` rechazada.
9. Derivado con `verified_by_general_terms` y `transform: false` rechazado.
10. Exclusión con modalidad local, permisos activos o sin motivo rechazada.
11. Código de exclusión desconocido rechazado.
12. Atribución del recurso distinta de la literal rechazada.
13. Evidencia duplicada en el recurso rechazada.
14. Recurso excluido como referencia externa con permisos `false` aceptado.
15. Registro `per_resource` existente sin cambios aceptado.
16. Registro municipal migrado y validación por línea de comandos correctos.
17. Resolución de licencia efectiva para recurso incluido y excluido.

## Riesgos

- **Interpretación jurídica:** el aviso legal se refiere a «textos» y a contenidos sobre los que el Ayuntamiento ostenta derechos. La extensión a PDF, hojas de cálculo y datos geográficos es una interpretación que debe revisarse jurídicamente.
- **Derechos de terceros:** convenios, sentencias, planes, cartografías y documentos de empresas municipales pueden incorporar derechos de terceros. La exclusión debe revisarse recurso a recurso.
- **Datos personales:** la CC BY no sustituye la normativa de protección de datos. Los recursos con datos personales deben excluirse de copia y derivado.
- **Atribución en derivados:** las capas y productos derivados deben conservar la atribución literal y la misma obligación.
- **Permisos amplios por defecto:** activar descarga, redistribución y transformación para todos los recursos no excluidos puede ser excesivo si la revisión es incompleta. Se mitiga con exclusión explícita, evidencia fechada y retirada.
- **Cambio de la fuente:** el aviso legal o los términos del catálogo pueden cambiar sin aviso. Hay que revisar la evidencia y actualizar la política.
- **Página de términos no localizada:** no se ha encontrado una página específica de «Términos de usos y licencias» del catálogo; el ADR 0009 la deja como decisión pendiente.
- **Decisión de cierre (2026-12-14):** el mantenedor asume el riesgo anterior y autoriza usar los datos municipales bajo la licencia general CC BY 3.0 del aviso legal aunque no exista evidencia específica adicional; la feature se cierra como aceptada para desbloquear el desarrollo del catálogo.

## Fuera de alcance

- Descarga masiva o espejo local del portal (0,72 GB) y superación del límite de GitHub Pages.
- Generación automática de las 2.028 entradas de recursos.
- Clasificación jurídica automática de recursos o de derechos de terceros.
- Interfaz pública de la ficha de dataset, que corresponde a `catalogo-metadatos`.
- Fuentes distintas de la municipal, que mantienen `per_resource`.
- Cambios en la arquitectura estática, el modelo híbrido o la selección curada.

## Archivos previstos para la implementación

- `data-pipeline/sources/ayuntamiento-cordoba/source.json`.
- `data-pipeline/src/qurtuba_geohub_data/registry.py`.
- `data-pipeline/src/qurtuba_geohub_data/licenses.py` (resolución de la licencia efectiva).
- `data-pipeline/tests/test_registry.py` y `data-pipeline/tests/test_licenses.py`.
- `docs/specs/registro-fuentes.md` (excepción de la fuente municipal).
- `feature_list.json` y `PROGRESS.md`.

## Referencias

- ADR 0009: [licencia de los datos abiertos del CKAN municipal](../adr/0009-licencia-datos-abiertos-ckan-municipal.md).
- ADR 0005: catálogo híbrido, registro curado y recolector.
- `docs/specs/validar-registro-fuentes.md`.
- `docs/specs/catalogo-integracion-hibrida-municipal.md`.
- Issue #58.
