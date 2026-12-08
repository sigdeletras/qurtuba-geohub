# ADR 0009: licencia de los datos abiertos del CKAN municipal

- Estado: aceptado por el mantenedor el 2026-12-08 (PR #59, merge `aa7aeee`)
- Fecha: 2026-12-08
- Contexto: ADR 0001, ADR 0005 y ADR 0008
- Alcance: catálogo de datos abiertos y pipeline de datos

## Contexto

El ADR 0005 exige licencia y permisos verificados por recurso antes de publicar una copia local o un derivado, y prohíbe deducir permisos de la mera disponibilidad pública. El registro actual mantiene «Zonas de carga y descarga» como referencia externa, con licencia `unknown` y permisos de descarga, redistribución y transformación desactivados.

La comprobación del portal municipal realizada el 2026-12-08 muestra:

- 155 datasets en el portal; 135 en la organización **AYUNTAMIENTO DE CÓRDOBA**.
- 2.028 recursos en esa organización, con unos 0,72 GB según los tamaños declarados; 41 recursos no declaran tamaño.
- Predominan los PDF (1.702), seguidos de XLS (157), CSV (55), GeoJSON (40), XLSX (22) y ODS (13), además de XML, JSON, KML y HTML.
- Ningún dataset declara una licencia abierta a nivel de conjunto: 83 usan `license_id=notspecified` y 72 no tienen campo de licencia; en la organización municipal son 68 y 67 respectivamente.
- La página institucional de datos abiertos describe la publicación como «abierta, regular y reutilizable» y enlaza al catálogo CKAN.
- El aviso legal del portal licencia bajo **Creative Commons Reconocimiento 3.0 (CC BY 3.0)** los textos sobre los que el Ayuntamiento ostenta derechos de propiedad intelectual, con obligaciones de atribución, no desnaturalización y prohibición de reproducir logotipos, escudos, símbolos y marcas sin autorización.
- No se ha localizado una página específica de «Términos de usos y licencias» del catálogo; el CKAN solo enlaza a protección de datos y accesibilidad.

La consecuencia es que la fuente no declara licencia por recurso, pero sí existe una licencia general aplicable al contenido del portal. Mantener todos los recursos como referencias externas sin licencia impide desarrollar el catálogo y no refleja las condiciones reales de reutilización.

## Decisión

1. **Licencia de la fuente.** Se adopta la CC BY 3.0 del aviso legal del Ayuntamiento como licencia de los contenidos del portal de datos abiertos municipal, con la atribución literal «Información obtenida del Portal del Ayuntamiento de Córdoba» y las condiciones del aviso legal.
2. **Alcance.** Todos los recursos de la organización AYUNTAMIENTO DE CÓRDOBA se catalogan como descargables y reutilizables, salvo las exclusiones del punto 6, con licencia `CC-BY-3.0`, atribución y enlace al origen.
3. **Copia local.** Solo se copian los recursos del subconjunto curado que necesiten el pipeline o el visor. La copia y los derivados conservan la licencia, la atribución y las condiciones; no se altera el sentido de la información y los derivados incluyen la misma obligación de reconocimiento.
4. **Registro.** Cada recurso registra `license.id = "CC-BY-3.0"`, `license.status = "verified_by_general_terms"`, `license.evidence_url`, `license.evidence_checked_at`, la atribución y las condiciones aplicables. Los permisos de descarga, redistribución y transformación se activan cuando no concurra una exclusión.
5. **Validador.** Acepta `verified_by_general_terms` para esta fuente y mantiene la exigencia de licencia individual verificada para las demás. Sigue rechazando copias locales sin licencia.
6. **Exclusiones.** No se copian ni derivan recursos con datos personales, derechos de terceros o logotipos, escudos, símbolos y marcas sin autorización. Se marcan con estado de revisión y se documenta el motivo. Se habilita un procedimiento de retirada.
7. **Ficha pública.** Muestra la licencia, la atribución, el enlace a la evidencia y la fecha de comprobación. No se atribuye a un recurso una licencia que la fuente no declara a nivel de dataset: se indica que la licencia procede de los términos generales del portal.

## Restricciones

- Se mantienen la arquitectura estática del ADR 0001 y el modelo híbrido con registro curado del ADR 0005.
- No se replica el portal completo: el catálogo enlaza al origen y copia solo lo necesario, evitando superar los límites de GitHub Pages.
- La licencia no cubre datos personales, derechos de terceros, logotipos, escudos, símbolos ni marcas.
- CC BY 3.0 exige atribución y no desnaturalización; no es una cesión de derechos ni una garantía del Ayuntamiento.
- Un cambio en el aviso legal o en los términos del catálogo obliga a revisar esta decisión.
- Las cifras, URLs y fechas de evidencia se registran y versionan.

## Consecuencias

### Positivas

- Desbloquea el flujo del catálogo con una base legal documentada.
- Permite publicar fichas, enlaces y copias autorizadas con atribución.
- Mantiene la trazabilidad y la coherencia con el modelo híbrido.

### Costes y riesgos

- El aviso legal se refiere a «textos» y a derechos del Ayuntamiento; extenderlo a todos los ficheros del catálogo es una interpretación que debe revisarse jurídicamente.
- Los recursos con datos personales o derechos de terceros requieren revisión individual.
- La licencia puede cambiar; hay que revisar la evidencia periódicamente.
- El espejo completo no es viable en GitHub Pages; la copia local debe seguir siendo curada.
- Una retirada o reclamación debe atenderse con un procedimiento documentado.

## Criterios de aceptación

- El registro valida `verified_by_general_terms` con `evidence_url`, fecha y atribución.
- La ficha muestra licencia, atribución, enlace y fecha.
- Los recursos excluidos no se copian ni derivan y queda registrado el motivo.
- Las pruebas del validador cubren el nuevo estado, las exclusiones y la ausencia de licencia en otras fuentes.
- La validación independiente L2 confirma la coherencia entre ADR, especificación, registro y pruebas.

## No decidido todavía

- Si existe una página específica de términos del catálogo, su URL y su prevalencia sobre el aviso legal.
- Tratamiento concreto de los recursos con datos personales o contenido sensible.
- Almacenamiento de ficheros grandes y política de retención.
- Formatos derivados que se publicarán y su licencia.
- Frecuencia de revisión de la evidencia legal.

## Referencias

- Aviso legal: <https://www.cordoba.es/aviso-legal>
- Datos abiertos: <https://www.cordoba.es/transparencia/datosabiertos>
- Catálogo CKAN: <https://datosabiertos.cordoba.es/ckan/>
- ADR 0001: arquitectura estática sin base de datos.
- ADR 0005: catálogo híbrido, registro curado y recolector.
- ADR 0008: catálogo enriquecido y observatorio.
- Especificación: [Integración híbrida del catálogo municipal](../specs/catalogo-integracion-hibrida-municipal.md).
