# Especificación: publicación estática de datasets

Estado: propuesta para revisión; no autoriza implementación.  
Feature: `publicar-dataset-estatico`.  
Área: datos.  
Nivel propuesto: L2.  
Issue: #158.  
Fecha: 2026-12-17.  
Dependencias: `recolector-dataset` (accepted), `metadatos-procedencia` (accepted), `licencia-ckan-municipal` (accepted).  
Decisiones relacionadas: ADR 0001, ADR 0005, ADR 0008 y ADR 0009.

## 1. Objetivo

Publicar como artefactos estáticos los datasets y recursos que ya han sido recolectados y cuentan con metadatos de procedencia válidos, para que puedan descubrirse y descargarse mediante URLs estables desde Qurtuba GeoHub.

La feature cierra el flujo técnico:

1. El registro curado determina qué recursos existen, su modalidad y sus permisos.
2. `qurtuba-collect` captura los recursos autorizados y genera el manifiesto de integridad.
3. `qurtuba-provenance` genera los metadatos de procedencia por dataset.
4. El publicador valida las entradas, prepara las distribuciones y genera los metadatos estáticos de publicación.

El publicador no descubre nuevas fuentes, no descarga datos de Internet, no transforma los recursos y no decide permisos.

## 2. Alcance funcional propuesto

### Incluido

- Leer el registro curado, el manifiesto de captura y los JSON de procedencia.
- Validar coherencia entre registro, procedencia y ficheros capturados.
- Publicar copias locales autorizadas, conservando sus bytes.
- Publicar metadatos y enlaces externos para recursos `external_reference` cuando esté permitido publicar sus metadatos.
- Generar un índice JSON del catálogo y una ficha JSON por dataset.
- Registrar en cada distribución su identificador, modalidad, formato, media type cuando esté disponible, URL, tamaño, SHA-256, fecha de captura y fecha de publicación.
- Generar una salida estática autocontenida, reproducible y preparada para integrarse en el artefacto de despliegue.
- Preservar la última publicación válida ante cualquier error.

### No incluido

- Interfaz web de listado, búsqueda, filtros o fichas: corresponde a `catalogo-listado` y `catalogo-metadatos`.
- Experiencia de descarga en la interfaz: corresponde a `catalogo-descarga`; esta feature proporciona los ficheros y sus URLs.
- Perfilado geoespacial, CRS, extensión, topología, calidad o caracterización: corresponde a `caracterizacion-recursos`.
- Productos analíticos y observatorio.
- Descarga o consulta de CKAN, actualización del registro o ejecución del recolector.
- Transformaciones, reproyecciones, simplificaciones, conversión de formatos o derivados.
- Retención de un histórico completo de binarios.
- Adopción o declaración de conformidad con DCAT-AP-ES, JSON-LD o ISO 19115.
- Alta de un nuevo proveedor de almacenamiento, base de datos o servidor.

## 3. Usuarios y permisos

- **Responsable del pipeline:** ejecuta la publicación sobre entradas locales conocidas y revisa el resumen de ejecución.
- **Visitante:** accede en modo lectura al índice, las fichas y las distribuciones que hayan sido publicadas.
- **Sistema de publicación:** solo puede copiar un recurso si el registro y la procedencia confirman autorización de redistribución y ausencia de exclusiones.

La presencia de un fichero en el directorio de capturas no constituye autorización para publicarlo.

## 4. Reglas de autorización y modalidades

La decisión de integración continúa siendo por recurso y procede del registro curado.

### `local_copy`

Solo se publica si se cumplen todas estas condiciones:

- El registro es válido y la fuente está activa.
- La licencia está resuelta y verificada conforme a la política de la fuente.
- `permissions.download` y `permissions.redistribute` son `true`.
- No existe exclusión legal o de contenido.
- `metadata_publication_allowed` es `true`.
- Existe una entrada de captura coherente en el manifiesto y en la procedencia.
- El fichero existe y coincide en tamaño y SHA-256 con los valores registrados.

La distribución conserva exactamente los bytes capturados. No se altera el original ni se infiere que la validación estructural del recolector equivale a validación geoespacial.

### `external_reference`

No se copia ningún byte. Se publica únicamente la ficha y el enlace al recurso original cuando `metadata_publication_allowed` sea `true`.

La distribución se identifica como referencia externa. No se inventan tamaño, checksum, fecha de captura ni disponibilidad actual del recurso.

### `local_derivative`

Se rechaza explícitamente en esta primera versión. Aunque el registro pueda declarar permiso de transformación, todavía no existe un contrato implementado de transformaciones y distribuciones derivadas. No se publicará como si fuera una copia fiel.

### Fallos de autorización

Un recurso no autorizado, excluido, incompleto o incoherente bloquea la publicación de ese conjunto de salida. No se degrada silenciosamente a copia local o referencia externa ni se omite sin dejar un error identificable.

La política municipal CC BY 3.0 se consume desde la resolución de licencia existente. El publicador no vuelve a interpretar el aviso legal ni amplía sus condiciones. Debe conservar la atribución literal, la evidencia y las exclusiones establecidas en ADR 0009.

## 5. Contratos de entrada

Entradas previstas:

- Registro: `data-pipeline/sources/<source_id>/source.json`.
- Manifiesto: `data-pipeline/out/collector/manifest.json`.
- Procedencia: `data-pipeline/out/provenance/<source_id>/<dataset_id>.json`.
- Capturas: rutas relativas declaradas por el manifiesto, resueltas dentro de su directorio de salida.

El registro aporta la selección, modalidad, permisos y licencia vigente. El manifiesto aporta los hechos de captura. La procedencia aporta el contrato consolidado que relaciona dataset, recursos, licencia, atribución, captura e integridad.

El publicador debe contrastar, como mínimo:

- `source_id`, `dataset_id` y `resource_id`.
- URL de origen y modalidad de integración.
- Estado de captura.
- Licencia, atribución, permisos y exclusiones.
- Ruta segura del fichero, existencia, tamaño y SHA-256.
- Versión de esquema admitida.

No debe aceptar rutas absolutas, traversal (`..`), enlaces que escapen del directorio de capturas ni identificadores inseguros en rutas de publicación.

La licencia vigente se obtiene del registro validado y de la función de resolución ya existente; los hechos de captura no se reconstruyen a partir del fichero.

## 6. Contrato de salida propuesto

La salida se generará fuera del árbol versionado y de los directorios servidos directamente durante el desarrollo. Propuesta de directorio de trabajo:

`data-pipeline/out/publication/` (ignorado por Git).

Estructura lógica propuesta:

```text
publication/
├── index.json
└── releases/
    └── <publication_id>/
        ├── datasets/
        │   └── <source_id>/<dataset_id>.json
        └── distributions/
            └── <source_id>/<dataset_id>/<resource_id>/<filename>
```

- `index.json` es el punto de entrada estable del catálogo y enumera los datasets publicados, sus identificadores y la URL de su ficha dentro de la versión publicada.
- Cada ficha JSON describe el dataset, su fuente, URL de origen, licencia, atribución, procedencia y recursos/distribuciones.
- Cada distribución local enlaza a un fichero inmutable dentro de la publicación identificada.
- Cada referencia externa conserva la URL de origen y no apunta a un fichero local.
- `publication_id` debe derivarse del contenido normalizado de la publicación (metadatos relevantes y checksums), no de la hora de ejecución, para que una entrada idéntica produzca el mismo identificador.
- El índice raíz se actualiza al final y actúa como punto de activación de la nueva publicación. Los ficheros de una publicación anterior no se eliminan automáticamente.

Los nombres de propiedades JSON, el versionado de esquema y el perfil interoperable se concretarán en la implementación a partir del modelo de dominio. No se debe declarar conformidad con un estándar que no se haya especificado y validado.

## 7. URLs y estabilidad

Se distinguen dos conceptos:

- **Punto de entrada estable:** URL del índice raíz del catálogo.
- **URL de distribución:** URL de un fichero de una publicación concreta, identificada por su `publication_id`.

Este enfoque evita sobrescribir binarios en uso y permite que una ficha o índice publicado siga apuntando a los mismos bytes. Una nueva captura genera una nueva publicación cuando cambia el contenido. Si no cambia, debe conservarse el identificador y evitar escrituras innecesarias.

La ubicación pública final y la forma de integrar esta salida en GitHub Pages quedan pendientes de decisión explícita (ver sección 12). No se debe asumir que escribir en `public/` equivale a disponer de almacenamiento adecuado ni introducir binarios en el historial Git.

## 8. Atomicidad, reproducibilidad y conservación

- Validar y preparar toda la publicación en un directorio temporal antes de activarla.
- No modificar la publicación activa mientras se validan entradas o se copian ficheros.
- Comprobar de nuevo tamaño y SHA-256 de las copias preparadas.
- Completar primero el directorio inmutable de la nueva publicación y actualizar `index.json` al final mediante escritura temporal y sustitución atómica.
- Si cualquier validación o escritura falla, el índice anterior debe seguir siendo válido y no debe quedar una publicación parcial referenciada.
- Una ejecución con entradas semánticamente idénticas debe ser idempotente: mismo `publication_id`, mismas URLs y ninguna reescritura innecesaria.
- No borrar automáticamente publicaciones anteriores ni capturas válidas.
- Los restos temporales o versiones no referenciadas pueden identificarse en el resumen; su limpieza no forma parte de esta feature.

La atomicidad debe definirse teniendo en cuenta que el directorio de salida puede estar en un sistema de archivos distinto del directorio temporal. No se asumirá que una operación de renombrado entre volúmenes es atómica.

## 9. CLI y comportamiento operativo propuestos

Se propone una entrada CLI de Python, coherente con los comandos existentes, por ejemplo `qurtuba-publish`.

Opciones mínimas:

- `--registry`: ruta del registro curado.
- `--manifest`: manifiesto de captura.
- `--provenance-dir`: directorio de procedencia.
- `--output-dir`: directorio de salida de publicación.
- `--source` y `--dataset`: filtros repetibles opcionales, con semántica explícita y sin permitir selecciones vacías.

La ejecución sin filtros procesa el ámbito seleccionado por el registro y las entradas de procedencia disponibles. La semántica exacta de selección debe evitar publicar accidentalmente datasets ajenos a la fuente solicitada.

El comando debe ofrecer un resumen con datasets, recursos locales, referencias externas, bytes publicados, elementos sin cambios, identificador de publicación y errores. Los errores deben ser accionables y no mostrar tracebacks para entradas inválidas esperables.

El publicador no realizará peticiones HTTP ni dependerá de que CKAN esté disponible.

## 10. Escenarios de aceptación

1. **Publicación inicial completa.** Con el registro municipal vigente, las cuatro procedencias y las seis capturas actuales, se genera un índice y cuatro fichas de dataset; las seis distribuciones locales quedan disponibles con los mismos bytes y SHA-256 que las capturas.
2. **Integridad de salida.** Cada fichero publicado tiene tamaño y SHA-256 coincidentes con la captura y la procedencia. La copia no altera el contenido.
3. **Referencia externa.** Un recurso externo con permiso de publicación de metadatos genera una entrada y un enlace al origen, sin fichero local ni datos de captura inventados.
4. **Permisos insuficientes.** Una copia sin redistribución autorizada, licencia verificada o sin superar exclusiones bloquea la publicación; no se crea una URL descargable.
5. **Derivado no soportado.** Un recurso `local_derivative` produce un error explícito y no se presenta como copia original.
6. **Incoherencia de entradas.** Diferencias de identificadores, URL, modalidad, licencia, ruta, tamaño o checksum entre registro, manifiesto y procedencia impiden activar la publicación.
7. **Fallo durante la preparación.** Si falla una copia, validación o escritura, el índice activo anterior permanece intacto y no referencia la publicación incompleta.
8. **Repetición sin cambios.** Con las mismas entradas y contenido, una segunda ejecución produce el mismo `publication_id`, conserva las URLs y no reescribe innecesariamente los artefactos.
9. **Actualización de un recurso.** Si cambia el contenido de una captura, se crea una publicación identificable distinta; la anterior sigue disponible y el índice estable apunta a la nueva.
10. **Salida estática.** El directorio generado contiene únicamente ficheros estáticos consumibles mediante HTTP(S), sin servidor, base de datos ni proceso de ejecución.
11. **Seguridad de rutas.** Identificadores y rutas maliciosas o fuera de los directorios permitidos son rechazados.
12. **CLI controlada.** Errores de JSON, UTF-8, rutas o argumentos devuelven un código distinto de cero y un mensaje accionable.

## 11. Verificación propuesta

- Pruebas unitarias de autorización, resolución de rutas, construcción de metadatos e identificador determinista.
- Pruebas de integración con el registro municipal, manifiesto y procedencias reales.
- Comprobación byte a byte de las seis distribuciones del conjunto inicial.
- Pruebas de fallo inducido durante copia, escritura y activación del índice.
- Pruebas de idempotencia y actualización de contenido.
- Pruebas CLI con entradas inválidas.
- Inspección del artefacto generado como sitio estático, sin requerir servidor de aplicación.
- Gates Python del repositorio y `./init.sh` en la fase de implementación.
- Validación independiente L2 en una sesión distinta antes de la aceptación final.

La verificación de esta feature no sustituye la caracterización geoespacial posterior ni certifica CRS, topología o calidad temática.

## 12. Decisiones y preguntas pendientes de aprobación

### A. Integración con GitHub Pages y origen de las entradas

El workflow actual de Pages ejecuta `npm run build` y publica `dist/`; no ejecuta el pipeline Python ni dispone de las capturas ignoradas en `data-pipeline/out/`. Por tanto, generar `out/publication/` no basta por sí solo para hacer accesibles los ficheros desde la web.

Hay que decidir, antes de implementar:

- Cómo llegan las capturas y procedencias al runner de despliegue: recolección reproducible en CI, artefactos versionados fuera de Git u otro mecanismo aprobado.
- Cómo se incorpora la salida del publicador al artefacto de Pages sin versionar binarios en Git.
- Si la publicación inicial se limita a GitHub Pages o requiere almacenamiento estático externo.

**Propuesta para evaluar:** mantener el publicador desacoplado del hosting y producir un directorio estático autocontenido; resolver la orquestación del pipeline y el transporte al hosting en el workflow de publicación, con ejecución controlada y sin descargar automáticamente en cada build de frontend. No se considera aprobada esta propuesta.

### B. Retención de publicaciones anteriores

La especificación propone no borrar automáticamente releases anteriores. Falta aprobar una política de retención/limpieza cuando se conozcan los límites del hosting y el volumen de datos. No se incorpora una tarea de garbage collection en esta feature.

### C. Perfil de metadatos

Se propone un JSON propio, versionado y mínimo para el primer corte vertical. DCAT-AP-ES, JSON-LD u otro perfil interoperable se tratarán en una especificación separada.

## 13. Riesgos y límites

- **Licencia:** ADR 0009 documenta que la CC BY 3.0 se deriva de los términos generales del aviso legal municipal y reconoce el riesgo interpretativo. La publicación debe aplicar literalmente la política aceptada y las exclusiones; no amplía su alcance.
- **Almacenamiento:** GitHub Pages y el repositorio tienen límites prácticos. La copia inicial actual suma aproximadamente 4,31 MB, pero ese tamaño no permite inferir la viabilidad del catálogo futuro.
- **Disponibilidad externa:** una referencia externa puede dejar de funcionar; Qurtuba conserva la URL y no garantiza disponibilidad del productor.
- **Atomicidad:** la sustitución del índice debe ser el último paso visible. El despliegue del hosting puede tener sus propias garantías y debe verificarse por separado.
- **Calidad geoespacial:** el publicador comprueba integridad y autorización, no la calidad geométrica o semántica.

## 14. Archivos y componentes previstos (no autorizados todavía)

La implementación podría afectar a:

- Nuevo módulo de publicación en `data-pipeline/src/qurtuba_geohub_data/`.
- Entrada CLI en `data-pipeline/pyproject.toml`.
- Pruebas unitarias e integración en `data-pipeline/tests/`.
- Integración del artefacto estático con el proceso de build/deploy, una vez aprobada la decisión de la sección 12.
- Esta especificación, `feature_list.json` y `PROGRESS.md` para evidencias y estado.

No se prevén cambios en el registro municipal, las capturas, la política de licencia ni los ADR existentes. Si la decisión de hosting requiere modificar un ADR, se tramitará por separado y con aprobación explícita.

## 15. Referencias

- [ADR 0001 — Arquitectura estática sin base de datos](../adr/0001-arquitectura-estatica-sin-base-de-datos.md).
- [ADR 0005 — Catálogo híbrido, registro curado y recolector](../adr/0005-catalogo-hibrido-registro-y-recolector.md).
- [ADR 0008 — Catálogo enriquecido y observatorio](../adr/0008-catalogo-enriquecido-y-observatorio.md).
- [ADR 0009 — Licencia de datos abiertos del CKAN municipal](../adr/0009-licencia-datos-abiertos-ckan-municipal.md).
- [Recolector de datasets](recolector-dataset.md).
- [Metadatos de procedencia](metadatos-procedencia.md).
- [Integración híbrida del catálogo municipal](catalogo-integracion-hibrida-municipal.md).
- [Modelo de dominio](../domain-model.md).
- [Flujo GitHub Issues y SDD](../development/github-issue-workflow.md).
