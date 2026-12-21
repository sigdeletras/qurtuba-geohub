# Feature Implementation Spec: Alta de las capas DERA recortadas en el catálogo y el visor

## Source Feature

- `id`: `alta-catalogo-visor-dera`
- `area`: `datos`
- `depends_on`: `extraccion-capas-dera-cordoba`, `visor-capas-catalogo-gestion`
- `status`: `not_started`
- `source`: `feature_list.json`
- Issue: [#176](https://github.com/sigdeletras/qurtuba-geohub/issues/176)
- Nivel: **L2** (reproyección EPSG:25830 → EPSG:4326, integridad de datos geoespaciales, licencia de terceros y almacenamiento de datos). Unidad 2 de 2 de la iniciativa DERA (unidad 1: `docs/specs/extraccion-capas-dera-cordoba.md`, §11).
- Estado de la spec: **propuesta; no autoriza implementación.** Requiere aprobación del mantenedor de las decisiones de §14, Issue propio y rama propia (la rama `feat/dera-recorte-cordoba` / PR #175 es solo de la unidad 1).
- Relación con `publicar-dataset-estatico` (`in_progress`): no es dependencia; esta unidad usa su propio publicador de derivados territoriales y debe alinear el contrato de metadatos de distribución si esa feature se integra antes.
- Bloqueo de dependencia: `extraccion-capas-dera-cordoba` está `passing`, no `accepted`. Esta unidad no debe implementarse hasta su validación independiente (`feature-validator`) y la integración de la PR #175.

## Goal

Publicar en el catálogo estático y cargar en el visor 2D/3D las capas DERA ya recortadas al término de Córdoba (`data-pipeline/out/dera/`, 203 capas procesadas, 145 con entidades, 34.687 entidades), con metadatos, licencia, atribución, enlace a la fuente y validaciones, reutilizando el catálogo (`public/data/catalogo/index.json`) y el gestor de capas del visor (`visor-capas-catalogo`, `visor-capas-catalogo-gestion`) sin cambiar su contrato.

Entregable: un comando local reproducible que convierte los GeoPackage recortados en GeoJSON WGS84 por capa, valida el resultado contra el manifiesto y el informe de la unidad 1 y genera los metadatos de catálogo; más el ajuste mínimo del generador del índice y de la interfaz para soportar 145 recursos.

## Non-Goals

- Sin nueva extracción ni cambio de reglas de recorte, umbrales o exclusiones (unidad 1).
- Sin servidor, base de datos, nuevas dependencias de frontend ni cambios en el motor del visor (ADR 0001, ADR 0002).
- Sin simplificación geométrica ni generalización de entidades; sin recalcular campos de medida heredados.
- Sin PMTiles, vector tiles ni otros formatos (ver §14.3).
- Sin paquete de toponimia, capas ráster ni `T07_04_Manzana` (fuera de alcance de la unidad 1).
- Sin simbología por atributo ni popup nuevo: se reutilizan los existentes.
- Sin publicar capas excluidas por el mantenedor, ni las `review_required` hasta su decisión (§14.2).
- Sin automatizar la descarga de DERA ni su actualización periódica.

## Job Story

Cuando consulto el catálogo o el visor de Córdoba, quiero cargar capas territoriales de DERA (relieve, hidrografía, transportes, servicios…) ya recortadas al término municipal, con su licencia, atribución y origen visibles, para combinarlas con los datos municipales sin descargar ni recortar nada yo mismo.

## Users And Permissions

- Mantenedor: ejecuta el comando local, revisa el informe y el diff del índice, y decide qué se incorpora a Git.
- Visitante: lectura pública y sin autenticación del catálogo, las fichas, las descargas GeoJSON y las capas en el visor.

## Acceptance Scenarios

### Scenario 1: Conversión y publicación reproducible
Given `out/dera/` con `informe.json` en estado `correcta` y el manifiesto `data-pipeline/sources/dera/manifest.json`
When el mantenedor ejecuta el comando de publicación
Then se genera un GeoJSON WGS84 por capa publicable, un fragmento de metadatos y un informe de publicación; dos ejecuciones con las mismas entradas dan el mismo SHA-256 por fichero; un fallo no sustituye la última publicación válida.

### Scenario 2: Corrección geométrica
Given un GeoPackage de salida en EPSG:25830
When se convierte a GeoJSON
Then el CRS de destino es EPSG:4326 con orden lon/lat, 6 decimales, anillos de polígono con regla de la mano derecha (RFC 7946), mismo número de entidades que `n_salida` del informe, 0 geometrías vacías o inválidas y todas dentro del bbox del término transformado (con tolerancia de 0,001 m en origen); se conservan todos los atributos, `dera_fid` y `dera_recortada`.

### Scenario 3: Catálogo
Given las capas publicadas
When se abre `catalogo.html`
Then aparecen como datasets (uno por paquete DERA, §14.4) con sus recursos, tema, licencia CC-BY-4.0, atribución literal de DERA, enlace a la fuente, fecha de actualización de DERA, geometría, nº de entidades, bbox, tamaño y SHA-256; el filtro por licencia, tema y texto sigue funcionando y la tabla de la ficha sirve de alternativa textual al mapa.

### Scenario 4: Capas OSM y avisos de terceros
Given las 5 capas con datos de OSM y las capas con aviso de terceros
Then la ficha muestra la atribución literal de DERA y el aviso de origen (`source_note`) de forma visible; el riesgo ODbL asumido por el mantenedor queda en la documentación, no oculto en la interfaz.

### Scenario 5: Carga en el visor
Given el visor 2D/3D
When cargo una capa DERA desde «Catálogo» (o con `?catalogo=dataset/recurso`)
Then se dibuja con el color del dataset, aparece en «Capas cargadas», admite visibilidad, orden, color y popup de atributos, y la atribución DERA se añade a las atribuciones del mapa; quitarla no deja fuentes ni capas huérfanas.

### Scenario 6: Capas pesadas y mucha oferta
Given `T02_08_Malla250m` (20.619 polígonos) o `T09_14_RedCarreteras` (3.151 líneas)
When se listan o cargan
Then el listado muestra el tamaño y el nº de entidades antes de cargar y el visor sigue usable a 60 fps de desplazamiento en un portátil medio (medición manual registrada); las capas pesadas no se cargan por defecto (§14.5).

### Scenario 7: Fallo y no regresión
Given un GeoJSON truncado, un CRS distinto de EPSG:25830, un recuento distinto del informe o una capa sin licencia permitida
When se ejecuta la publicación
Then el comando falla de forma accionable sin publicar esa salida, sin modificar los datos municipales ni `index.json`, y deja intacta la última publicación válida.

### Scenario 8: Accesibilidad y responsive
Given 320, 375, 768 y 1280 px
Then el listado de 145 recursos es navegable por teclado, agrupado y con búsqueda; sin desbordes; contraste y `aria-*` conformes con lo existente.

## Repository Research

### Files Inspected

- `docs/specs/extraccion-capas-dera-cordoba.md` (§6, §7, §11, §14, §17) y `docs/adr/0011-ingesta-fuentes-recorte-territorial.md`: decisiones de licencia, formato de salida (GeoPackage EPSG:25830) y unidad 2.
- `data-pipeline/sources/dera/manifest.json`: 228 capas, `license.status`, `source_note`, `risk`, `inclusion`; licencia CC-BY-4.0 con atribución literal.
- `data-pipeline/out/dera/informe.json`: por capa `paquete`, `n_salida`, `tipo_geometria`, `licencia`, `cobertura_termino`; 12 paquetes con salida.
- `docs/specs/catalogo-integracion-hibrida-municipal.md` §5, §6, §9, §10 y `docs/specs/publicar-dataset-estatico.md`: modalidades (derivado local), metadatos por distribución, política de volumen.
- `scripts/catalogo-datos.mjs`: genera hoy `public/data/catalogo/index.json` a mano desde `ayuntamiento-cordoba/source.json` (temas, datasets y recursos curados dentro del script).
- `src/catalogo-data.ts`: tipos `Tema`, `Dataset`, `Recurso` (contrato del índice, `schema_version` 1.0); `src/viewer-catalog-layers.ts`: carga `./${recurso.archivo}`, un GeoJSON por recurso.
- `data-pipeline/src/qurtuba_geohub_data/registry.py`: el esquema es específico de CKAN (`package_id`, `resource_id`).
- `docs/specs/visor-capas-catalogo-gestion.md`: patrones de panel de capas, popup y alternativa textual.

### Existing Patterns To Follow

- Índice y datos estáticos bajo `public/data/catalogo/<dataset>/<recurso>.geojson`; la interfaz solo lee `index.json`.
- Generación local y manual, fuera del build y de la CI; sin red en los tests.
- Escrituras atómicas, SHA-256 y salida determinista (patrón de `territorial/extract.py` y `provenance.py`).
- Tests de Python con datos sintéticos; tests de frontend con Vitest sobre datos mínimos.

### Current Gaps

- `scripts/catalogo-datos.mjs` regenera `index.json` completo y no conoce DERA: hay que definir cómo se fusiona (§Technical Approach).
- El registro curado (`registry.py`) valida solo CKAN; DERA se describe con `manifest.json` y no está en el registro ni en su validación.
- Los 4 temas existentes son municipales; faltan temas para los 12 paquetes.
- No hay medición de rendimiento del visor con más de ~500 entidades por capa ni agrupación en el panel «Catálogo» para ~145 recursos.
- No se ha medido el tamaño real en GeoJSON tras las exclusiones (spike previo: ~36 MB, 34.817 entidades).

## Technical Approach

1. **Publicador Python** (`territorial/publish.py`, subcomando `publish` de `qurtuba-extract-territory` o comando hermano `qurtuba-publish-territory`): lee `informe.json`, el manifiesto y los GeoPackage; selecciona las capas con `inclusion == "included"`, `n_salida > 0` y estado de licencia publicable (§14.2); reproyecta con pyproj (EPSG:25830 → EPSG:4326; ETRS89 y WGS84 coinciden a nivel submétrico para esta aplicación, se documenta como transformación declarada en el recurso, no silenciosa); escribe GeoJSON con 6 decimales, orientación RFC 7946 y propiedades originales intactas; valida recuentos, validez, CRS y contención; calcula bytes y SHA-256; genera un informe de publicación. Atomicidad y «última publicación válida» como en la unidad 1.
2. **Metadatos**: el publicador emite `data-pipeline/sources/dera/catalogo.json` (curado en Git: temas por paquete, títulos de datasets, descripciones breves, color) y el fragmento generado con datasets y recursos en el contrato de `src/catalogo-data.ts`. Cada recurso lleva `modalidad: derivado_local`, la descripción literal de DERA, `url_origen` (ficha DERA/IECA), transformación (`recorte` por intersección con `T13_01_TerminoMunicipal` cod. 14021, `reproyección` a EPSG:4326, versión del pipeline y parámetros) y notas de calidad (comprobación cruzada, astillas descartadas).
3. **Índice**: `scripts/catalogo-datos.mjs` fusiona el fragmento DERA en `index.json` si existe; el flujo municipal queda idéntico y los datos municipales no cambian de bytes. La interfaz sigue leyendo un único `index.json` (sin nuevo cargador).
4. **Interfaz**: ajustes mínimos y retrocompatibles en el listado y el panel «Catálogo» del visor para agrupar por dataset (colapsable) y buscar entre ~145 recursos; indicador de tamaño y de capa pesada; sin cambiar el contrato de `Recurso`/`Dataset` salvo campos opcionales (`transformaciones`, `aviso`, `pesada`).
5. **Documentación**: ficha de procedencia y licencia (CC-BY-4.0, evidencia IECA, condiciones, riesgo ODbL y de excepción DERA aceptados el 2026-12-18), actualización de `PROGRESS.md` y `feature_list.json`.

## Expected File Changes

(Rutas provisionales hasta la aprobación de §14.)

- `data-pipeline/src/qurtuba_geohub_data/territorial/publish.py` — crear; conversión, validación y metadatos.
- `data-pipeline/src/qurtuba_geohub_data/territorial/cli.py`, `data-pipeline/pyproject.toml` — modificar; subcomando/script.
- `data-pipeline/sources/dera/catalogo.json` — crear; metadatos curados (temas, datasets, colores).
- `data-pipeline/tests/test_territorial_publish.py` — crear; pruebas sintéticas.
- `public/data/catalogo/dera/<dataset>/<capa>.geojson` — crear si §14.1 = Git; si no, solo URLs.
- `public/data/catalogo/index.json`, `scripts/catalogo-datos.mjs` — modificar; fusión del fragmento.
- `src/catalogo-data.ts`, `src/catalogo.ts`, `src/viewer-catalog-panels.ts` (+ tests) — modificar; agrupación, búsqueda, avisos.
- `docs/adr/0011-ingesta-fuentes-recorte-territorial.md`, `docs/specs/extraccion-capas-dera-cordoba.md` (§11), `PROGRESS.md`, `feature_list.json`, `CONTEXT.md` si hay términos nuevos.

## Visual Design Impact

- UI involved: sí (listado del catálogo, panel «Catálogo» del visor, ficha).
- Design source: `DESIGN.md` y `docs/design/geospatial-viewer-design.md`; patrones existentes de `visor-capas-catalogo-gestion`.
- Estados: grupo plegado/desplegado, capa pesada, aviso de terceros/OSM, sin resultados.
- Nuevo artefacto de diseño: no; se reutilizan componentes. Colores por dataset deben cumplir contraste sobre los mapas base.

## Durable Documentation Impact

- `ARCHITECTURE.md`: no existe; no necesario.
- `CONSTRAINTS.md`: no existe; no necesario.
- `AGENTS.md`: no necesario.
- ADR 0011: actualizar (almacenamiento de derivados y formato de distribución decididos) o ADR nuevo si §14.1 elige almacenamiento externo.
- `docs/specs/extraccion-capas-dera-cordoba.md` §11/§14: enlazar a esta spec.
- `docs/domain-model.md`: solo si se añade la relación derivado–recurso de origen.

## Implementation Plan

1. Medir tamaños reales en GeoJSON/4326 de las 145 capas y cerrar §14.1, §14.2, §14.4 y §14.5 con el mantenedor.
2. Publicador y pruebas sintéticas (reproyección, orientación, recuento, determinismo, fallo atómico).
3. Metadatos curados y fusión en `index.json` sin alterar los datos municipales.
4. Ajustes de interfaz y pruebas de Vitest.
5. Ejecución real, revisión del informe y del diff, medición manual de rendimiento en el visor.
6. Documentación, evidencias y gates.

## Implementation Tasks

- [ ] Medir tamaño y rendimiento previos y registrar los datos en esta spec.
- [ ] Reproyección y escritura GeoJSON con validaciones de Scenario 2 y fallo de Scenario 7.
- [ ] Selección por manifiesto, licencia y exclusiones; informe de publicación reproducible.
- [ ] Metadatos curados (temas, datasets, `source_note`, transformaciones).
- [ ] Fusión del fragmento en `index.json` y prueba de que lo municipal no cambia.
- [ ] Listado agrupado, búsqueda y avisos; accesibilidad.
- [ ] Prueba manual en visor 2D y 3D con capas ligeras y pesadas.
- [ ] Actualizar ADR, specs, `PROGRESS.md`, `feature_list.json`.

## Verification Plan

- Python: `uv run --directory data-pipeline ruff check src tests`, `ruff format --check src tests`, `mypy src`, `pytest` (nuevas pruebas sintéticas: ida y vuelta de coordenadas con tolerancia, orientación RFC 7946, recuentos, hash determinista, fallo sin sustitución).
- Frontend: `npm run check` y `npm run build`.
- Comparación independiente: leer los GeoJSON publicados y los GeoPackage de origen y comprobar recuentos, validez, CRS y contención (como en la unidad 1).
- Revisión manual: `catalogo.html` y `visor.html` a 320/375/768/1280 px, teclado y lector de pantalla básico; carga de una capa de cada geometría y de las dos pesadas; evidencia de rendimiento.
- `./init.sh` (no iniciar servidores; parar antes cualquier servidor de desarrollo que bloquee `node_modules`).
- Pre-commit: `uv run --directory data-pipeline pre-commit run --all-files`.
- E2E: no hay arnés persistente en el repo; la cobertura es Vitest más la comprobación manual, justificado por la ausencia de arnés.

## Evidence To Capture

- Informe de publicación (recuentos, bytes y SHA-256 por capa, capas omitidas y motivo).
- Tamaño total publicado y su efecto en el tamaño de `dist/`.
- Resultados de los gates y capturas del catálogo y del visor.
- Decisiones de §14 con fecha y quién las tomó.

## Validator Checklist

- [ ] Alcance limitado a esta unidad y a las capas aprobadas.
- [ ] Escenarios 1–8 verificados.
- [ ] Coordenadas, recuentos, validez y contención comprobados de forma independiente.
- [ ] Licencia, atribución literal y avisos de OSM y de terceros presentes; capas excluidas y no resueltas ausentes.
- [ ] Datos municipales y su `index.json` sin cambios de contenido.
- [ ] Gates de `AGENTS.md` y `./init.sh` en verde.
- [ ] `feature_list.json`, `PROGRESS.md` y ADR actualizados; validación L2 en sesión distinta.

## 13. Riesgos

- **Almacenamiento:** ~36 MB de GeoJSON en Git aumenta el historial de forma permanente; ADR 0005 pide volumen asumible.
- **Licencia:** DERA figura como excepción en el aviso legal del IECA y su PDF «Información básica» no se ha podido leer; se aplica la licencia general por decisión del mantenedor. Datos OSM (ODbL) con atribución de DERA: riesgo asumido, a revisar antes de la publicación.
- **Rendimiento:** capas de 20.619 polígonos o con miles de líneas pueden degradar el visor 3D.
- **CRS:** ETRS89 → WGS84 con diferencia submétrica; debe documentarse y no usarse para mediciones; los campos de medida heredados no se recalculan.
- **Calidad heredada:** 10 de 111 capas con discrepancia en la comprobación cruzada y umbral provisional de astillas de línea en 1 m.

## 14. Decisiones pendientes del mantenedor

1. **Almacenamiento de los GeoJSON** (recomendación: Git bajo `public/data/catalogo/dera/` solo si el tamaño medido ≤ ~40 MB y sin GeoPackage; si lo supera o se prefiere, almacenamiento estático externo con URL estable y ADR nuevo).
2. **Capas `review_required`** (14 con entidades: `T08_03_CADE`, `T09_09_ParadaAutobus`, `T09_29_CentrosConservacionCarreteras`, `T10_27_Edar`, `T12_01_CentroSalud`, `T12_02_Hospital_CAE`, `T12_03_SedeDistritoSanidad`, `T12_05_CentroEducativo`, `T12_06_Universidad`, `T12_07_Facultad`, `T12_11_Ayuntamiento`, `T12_18_FPE`, `T12_22_EstablecimientoOcio`, `T12_32_CentrosJuntaAndalucia`): recomendación, no publicarlas hasta revisarlas una a una.
3. **Formato de distribución:** GeoJSON WGS84 únicamente (recomendado); GeoPackage y PMTiles fuera de esta unidad.
4. **Granularidad:** un dataset por paquete DERA (12) y un recurso por capa (recomendado) frente a un dataset único con 145 recursos.
5. **Capas pesadas y de cobertura total (24 capas cubren todo el término):** cargar bajo demanda con aviso, o excluir del visor y dejarlas solo descargables.
6. **Identificadores y temas:** nombres de temas por paquete y correspondencia INSPIRE (propuesta a validar).
7. **Rama y PR:** la spec se versiona en `docs/dera-catalogo-visor`, creada sobre `feat/dera-recorte-cordoba` porque `feature_list.json` solo contiene la unidad 1 allí. La implementación parte de `master` una vez integrada la PR #175.

## 15. Modelo recomendado para la implementación

- Modelo: `sonnet` (`claude-sonnet-5-5`), reasoning effort `medium` para el publicador y la interfaz una vez resueltos los puntos de §14.
- Justificación: diseño cerrado en esta spec; trabajo acotado y comprobable con pruebas.
- Escalar a `high` u `opus` (`claude-opus-5-5`) si aparecen desviaciones de CRS o de recuentos, problemas de rendimiento del visor que exijan rediseñar la carga o conflictos en la fusión del índice.
- La validación independiente se hace con `feature-validator` en otra sesión.
