# Especificación: registro curado de fuentes

Estado: implementada; feature `registro-fuentes` aceptada tras CI y revisión.  
Feature: `registro-fuentes`.  
Relacionado con: ADR 0005 y `docs/specs/catalogo-integracion-hibrida-municipal.md`.

## Objetivo

Mantener en Git un inventario legible y validable de los catálogos que Qurtuba Geohub consulta. El registro controla la fuente de descubrimiento, atribución, política de licencia, frecuencia de comprobación y selección curada de datasets.

## Contrato de la fuente

Cada fuente declara:

- Identificador estable.
- Nombre del catálogo y organismo responsable.
- Tipo de catálogo y URL base.
- Endpoint de API.
- Atribución.
- Política de licencia.
- Mecanismo y parámetros de descubrimiento.
- Modo de selección.
- Frecuencia de comprobación.
- Estado.
- Lista de datasets seleccionados.

El registro inicial utiliza JSON para evitar dependencias adicionales en el pipeline y facilitar su lectura y validación con la biblioteca estándar de Python.

## Fuente inicial: Ayuntamiento de Córdoba

Se registra el portal CKAN municipal:

- Base: `https://datosabiertos.cordoba.es/ckan`
- API: `https://datosabiertos.cordoba.es/ckan/api/3/action`
- Acción de descubrimiento: `package_search`
- Filtro: `res_format:GeoJSON`
- Selección: allowlist curada.
- Publicación automática: desactivada.

La consulta de descubrimiento permite inventariar los conjuntos que ofrecen recursos GeoJSON, pero no autoriza a publicarlos. La selección de un dataset y de sus recursos se realiza explícitamente en el registro.

## Política de licencia

La licencia se comprueba por recurso, no se hereda de forma automática desde el portal. La política inicial exige:

- Atribución explícita al organismo.
- Verificación de licencia y condiciones de redistribución antes de una copia local o derivado.
- Si la licencia es desconocida o no está verificada, no se autoriza la publicación local.
- El modo externo solo se habilitará cuando la publicación de metadatos y enlaces esté permitida.

La validación del registro comprueba que la política esté declarada; no certifica por sí misma la legalidad de un recurso ni sustituye la revisión de sus condiciones.

El ADR 0009 establece una excepción para la fuente CKAN del Ayuntamiento de Córdoba: la licencia general CC BY 3.0 del aviso legal del portal se aplica a los recursos no excluidos mediante el estado `verified_by_general_terms`. No se infiere del campo de licencia del dataset, que permanece sin declarar. El contrato se detalla en [licencia-ckan-municipal](licencia-ckan-municipal.md).

## Validación

Desde `data-pipeline/`:

```bash
uv run python -m qurtuba_geohub_data.registry
```

El comando comprueba la estructura de fuentes, datasets y recursos, los identificadores únicos, URLs HTTP(S), atribución, modalidades de integración, estado de licencia, evidencia y permisos. El contrato detallado de datasets y recursos se recoge en [validar-registro-fuentes](validar-registro-fuentes.md).

## Fuera de alcance

Esta feature no descubre todavía recursos en CKAN, no descarga datos y no publica distribuciones. Esas operaciones dependen de la validación del registro y de las features posteriores del recolector.
