# Especificación: descripciones del catálogo más claras, con contexto y posibles usos

## Feature de origen

- id: `catalogo-descripciones`
- Origen: `ideas.md`, ID-020. Issue: [#371](https://github.com/sigdeletras/qurtuba-geohub/issues/371)
- area: `catalogo`
- depends_on: [`catalogo-ficha-busqueda`]
- status: `accepted` (2027-01-02, PR #376)
- nivel: L1 (textos y presentación de una página existente; sin cambios de datos, índice, pipeline, dependencias ni arquitectura)
- estado de especificación: propuesta; las decisiones y los textos del anexo se aprueban con la integración de su PR
- skill: `feature-spec`

## Objetivo

Quien abre un conjunto de datos entiende, sin conocimientos técnicos, qué contiene y para qué puede servir. En los recursos municipales sabe además qué representa cada punto, línea o superficie.

Es la primera entrega de ID-020: los 29 conjuntos y los 36 recursos municipales.

## No objetivos

- Reescribir los recursos de DERA, CDAU, ESPAND y OPEN RTA. Las capas principales de DERA serán otra entrega.
- Cambiar `index.json`, los GeoJSON, `scripts/` o `data-pipeline/`.
- Recursos relacionados y propuestas de uso por temática (ID-028).
- Ficha propia del catálogo (#354), orden de la ficha o regla de coincidencia (#357).
- Mostrar los textos nuevos en el panel Catálogo de los visores, que no enseña descripciones.

**Parada:** si hace falta añadir un campo al índice o cambiar un generador, detenerse y revisar el nivel.

## Job story

Cuando encuentro un conjunto de datos, quiero saber en una frase qué hay dentro y para qué me vale, para no tener que descargarlo y abrirlo.

Visitante anónimo, sin cuentas ni almacenamiento.

## Diseño

### 1. Textos

Los textos están en el anexo y se copian literalmente. Se han contrastado con `index.json` y con los atributos de los GeoJSON municipales el 2027-01-02. Reglas, también para futuras altas:

- Una idea por frase y 25 palabras como máximo por frase, sin siglas sin explicar.
- Describen lo que hay en los datos. No afirman vigencia, cobertura, exhaustividad ni calidad.
- Sin cifras que cambien con una actualización.
- El uso empieza por infinitivo y es una posibilidad, no una recomendación.

### 2. Dónde se ven

| Lugar | Hoy | Después |
|---|---|---|
| Listado | Descripción del conjunto | Descripción nueva. Sin el uso, para no alargar la tarjeta |
| Ficha, cabecera | Descripción del conjunto | Descripción nueva y «Puede servir para <uso>.» |
| Ficha, recurso municipal | Descripción del recurso | Descripción nueva |
| Ficha, resto de recursos | Descripción de la fuente, resumida y desplegable | Igual |

Los textos actuales de los conjuntos y de los recursos municipales los escribió el proyecto en `scripts/catalogo-datos.mjs` y en las listas curadas: no son del productor, y se pueden sustituir. El texto de la fuente solo está en los recursos de DERA y CDAU, que no cambian.

### 3. Advertencias que se conservan

Tres textos actuales contienen advertencias o procedencia. Se muestran completos, visibles, debajo del texto nuevo:

- Conjunto `openrta-cordoba`: inscripción, posición, registros sin coordenadas y solape con DERA. Solo en la ficha.
- Recurso `contenedores-papeleras-visualizacion`: puntos fuera del término y entidades sin geometría.
- Recurso `ecoparques-puntos`: conjunto del que procede y su fecha.

### 4. Ámbito de DERA

De las 137 descripciones de recursos de DERA, 131 mencionan Andalucía y 2, Córdoba, aunque los datos están recortados al municipio. En las 13 fichas `dera-*`, antes de la lista de recursos, aparece este aviso:

> «Las descripciones de los recursos son de la fuente y pueden hablar de toda Andalucía. Los datos publicados aquí son solo del término municipal de Córdoba.»

### 5. Búsqueda

- Se busca en los textos actuales **y** en las descripciones nuevas: ninguna búsqueda que hoy da resultado deja de darlo.
- Los usos **no** cuentan: «farmacias» no debe llevar a un conjunto que solo la cite como ejemplo de uso.
- `recursosCoincidentes` también tiene en cuenta la descripción nueva del recurso. Su regla no cambia.
- El cambio afecta al panel Catálogo de los visores, que usa la misma búsqueda.

Simulación con el índice actual: «farmacia», «farmacias córdoba», «farmacias dera», «museo», «paradas de taxi», «parada autobús», «agua» y «dera» dan exactamente lo mismo que hoy. «Horario» pasa de uno a cuatro conjuntos y señala «Zona Azul», «Oficinas de Atención al Público» y «Ecoparques (puntos)».

## Criterios de aceptación

1. **Conjuntos.** Given cualquiera de los 29 conjuntos, Then el listado muestra su descripción del anexo, y la ficha, además, «Puede servir para <uso>.».
2. **Recursos municipales.** Given cualquiera de los 36, Then su tarjeta muestra la descripción del anexo.
3. **Cobertura.** Un test falla si un conjunto o un recurso municipal del índice no tiene texto, o si hay un texto para un identificador que no existe.
4. **Redacción.** Un test comprueba el máximo de 25 palabras por frase y que ninguna descripción repite sin más el nombre del recurso.
5. **Advertencias.** Los tres textos del apartado 3 se ven completos en la ficha, sin desplegar.
6. **Texto de la fuente.** Las descripciones de los recursos de DERA, CDAU, ESPAND y OPEN RTA se muestran como hoy.
7. **Ámbito.** El aviso aparece en las 13 fichas de DERA y en ninguna otra.
8. **Búsqueda.** Given las ocho búsquedas sin cambios del apartado 5, Then los conjuntos y los recursos señalados son los mismos que en `master`. Given una palabra que solo está en un uso, Then no da resultado.
9. **Sin texto registrado.** Given un conjunto o recurso sin entrada, Then se muestra su descripción del índice y la página funciona.
10. **Datos intactos.** `git diff` no toca `public/data/`, `scripts/` ni `data-pipeline/`.
11. **Accesibilidad y anchos.** Jerarquía de encabezados sin saltos, teclado y foco visible. Sin desbordamiento horizontal a 320, 375, 768 y 1280 px, ni errores en consola.
12. **Comandos.** `npm run check`, `npm run build` y `./init.sh` terminan bien.

## Investigación del repositorio

Inspeccionado en `master` (`0f7a810`):

- `src/catalogo-data.ts`: `textoBuscable` y `recursosCoincidentes` leen las descripciones. Los visores usan `filtrarDatasets`.
- `src/catalogo.ts`: `renderTarjetaDataset`, `renderRecurso`, `renderDescripcion` y `renderFichaDataset`.
- `src/catalogo-fechas.ts` y su test: precedente de textos por conjunto fuera del índice, con cobertura comprobada.
- `src/catalogo.test.ts`: la prueba de contenedores exige que su descripción actual se vea sin desplegar; se mantiene.
- `scripts/catalogo-datos.mjs` y `data-pipeline/sources/`: origen de los textos actuales. `datos/openrta` sustituye la entrada de OPEN RTA en cada despliegue: un texto en el índice se perdería.
- No hay E2E persistente: se cubre con Vitest y comprobación manual en navegador.

Hallazgos en los textos actuales:

- «Puntos de los ecoparques.» describe un recurso que contiene superficies, no puntos.
- «Líneas y puntos de la cartografía municipal de autobús.» no dice que son tramos de calle. La fuente no aclara si son carriles reservados, y el texto nuevo lo indica.
- «Localización de centros educativos.» no dice que son centros públicos.

## Enfoque técnico

1. **`src/catalogo-textos.ts` (nuevo):** textos del anexo y funciones puras `textoConjunto(id)`, que devuelve `{ texto, uso } | null`, y `textoRecurso(datasetId, recursoId)`, que devuelve `string | null`. Un conjunto de referencias marca las tres descripciones que se conservan debajo.
2. **Búsqueda:** `textoBuscable` y `recursosCoincidentes` añaden el texto nuevo al actual. `cargarCatalogo` no modifica los datos.
3. **Presentación:** `catalogo.ts` usa el texto nuevo y, si no existe, el del índice.
4. **Aviso de DERA:** se decide por el prefijo `dera-`, como la fecha.

## Cambios previstos

| Archivo | Cambio |
|---|---|
| `src/catalogo-textos.ts` y su test | Nuevo: anexo y criterios 3, 4 y 9 |
| `src/catalogo-data.ts` | Búsqueda con los textos nuevos |
| `src/catalogo.ts` | Listado, ficha, advertencias y aviso de DERA |
| `src/catalogo.test.ts` | Criterios 1, 2 y 5 a 8 |
| `src/style.css` | Solo si el uso o el aviso lo necesitan |

## Impacto visual

Hay interfaz, según `DESIGN.md`: se reutilizan `.hero-copy` y `.cat-note`, sin colores nuevos ni maqueta previa.

## Documentación duradera

- `DESIGN.md`: reglas de redacción de las descripciones y dónde se registran.
- `ideas.md`: ID-020 pasa a «Parcial» al integrar.
- `docs/specs/ficha-catalogo.md` (#354): cita ID-020 en «En estudio». Si esta feature se integra antes, hay que añadirla a su historial y limitar la idea a los recursos pendientes.
- `AGENTS.md`, `CONTEXT.md`, `README.md` y ADR: no necesario.
- `PROGRESS.md` y `feature_list.json`: estado y evidencias.

## Tareas de implementación

- [ ] 1. Ejecutar `./init.sh` y comprobar que los 29 conjuntos y los 36 recursos siguen vigentes.
- [ ] 2. Crear `catalogo-textos.ts` con el anexo y su test (criterios 3, 4 y 9).
- [ ] 3. Ampliar la búsqueda y fijar sus resultados (criterio 8).
- [ ] 4. Cambiar listado y ficha, con advertencias y aviso de DERA (criterios 1, 2, 5, 6 y 7).
- [ ] 5. Navegador, documentación y evidencias (criterios 10, 11 y 12).

## Verificación

- Vitest para los criterios 1 a 9.
- Navegador, con `npm run preview`: listado, «Movilidad y aparcamiento», «Contenedores / papeleras», «DERA · Servicios» y OPEN RTA, a los cuatro anchos.
- Panel Catálogo de un visor: «farmacia» devuelve lo mismo que en `master`.
- `npm run check`, `npm run build` y `./init.sh`.
- El mantenedor lee los textos en la PR.
- Validación independiente: no obligatoria por ser L1.

## Evidencias

Nombres de pruebas por criterio, salida de los comandos y capturas del listado y de «Movilidad y aparcamiento» a 375 y 1280 px.

## Riesgos

- **Decir algo que el dato no sostiene (medio).** Los textos municipales se han contrastado con los atributos, y los de DERA, con los nombres de sus capas y una revisión parcial. El mantenedor los revisa en la PR.
- **Textos desactualizados (medio).** Si cambia el contenido de un conjunto, su texto no cambia solo. Lo limitan la ausencia de cifras y el test de cobertura.
- **Dos sitios con textos (bajo).** El índice conserva los antiguos, que siguen contando en la búsqueda. Unificarlos exige cambiar los generadores.
- **Más resultados en búsquedas generales (bajo).** Solo se añaden; los que coinciden por nombre siguen delante.

## Decisiones

Aceptadas por el mantenedor el 2027-01-02, al encargar la especificación:

- **P1.** Textos en un módulo aparte, sin cambiar el índice.
- **P2.** Primera entrega: 29 conjuntos y 36 recursos municipales.
- **P3.** OPEN RTA entra solo con la descripción del conjunto.
- **P4.** Se aplica la regla de 25 palabras y lenguaje llano de `fichas-aplicaciones.md`.

Propuestas, que se aprueban al integrar la PR:

- **P5.** Los textos del anexo.
- **P6.** El aviso sobre el ámbito en las fichas de DERA.
- **P7.** Los usos no cuentan en la búsqueda y solo se ven en la ficha.

## Modelo recomendado para implementar

`sonnet` (`claude-sonnet-5-6`), effort `low`: los textos están escritos y hay un precedente directo en `catalogo-fechas.ts`. Subir a effort `medium` si cambian los resultados de las búsquedas fijadas, y a `opus` (`claude-opus-5-6`), effort `medium`, si sigue sin resolverse tras una corrección.

## Lista del validador

- [ ] Los 12 criterios se cumplen y tienen evidencia.
- [ ] Los textos publicados coinciden literalmente con el anexo.
- [ ] No se ha perdido ninguna advertencia.
- [ ] `git diff` no toca `public/data/`, `scripts/`, `data-pipeline/`, `docs/adr/` ni `package*.json`.
- [ ] Sin alcance añadido.

## Anexo: textos

### Conjuntos de datos

| Conjunto | Descripción | «Puede servir para…» |
|---|---|---|
| `movilidad-aparcamiento` | Dónde aparcar, recargar un vehículo eléctrico, tomar un taxi o cargar mercancías en Córdoba, según la cartografía municipal. | localizar plazas reservadas o comparar los servicios de movilidad de varias zonas |
| `patrimonio-cultura` | Monumentos, museos, iglesias, palacios, patios, esculturas y otros lugares de interés cultural de la cartografía municipal. | preparar un recorrido o estudiar cómo se reparte el patrimonio por la ciudad |
| `equipamientos-municipales` | Colegios, oficinas de atención, centros de mayores, servicios sociales y otras dependencias de la cartografía municipal. | encontrar un servicio público o ver qué equipamientos hay en cada zona |
| `distritos-municipales` | Límites de los distritos de la ciudad, de las zonas periurbanas y de varias zonas industriales. | agrupar otros datos por distrito o saber a cuál pertenece un lugar |
| `zonas-verdes-por-distritos` | Superficies ajardinadas de Córdoba, delimitadas una a una: parques, jardines, parterres y medianas. | ver cómo se reparten las zonas verdes o qué hay cerca de un punto |
| `fuentes-de-agua-para-beber` | Fuentes de agua para beber en el espacio público de Córdoba. | buscar una fuente cercana o comprobar qué zonas tienen menos |
| `ecoparques` | Instalaciones municipales de recogida de residuos, como superficie y como punto con dirección y horario. | encontrar el ecoparque más cercano |
| `red-municipal-de-bibliotecas` | Bibliotecas de la red municipal de Córdoba. | localizar una biblioteca o ver qué zonas cubre la red |
| `ecopuntos` | Ecopuntos de Córdoba, con su nombre y su número. | localizar el ecopunto más cercano |
| `contenedores-papeleras` | Contenedores de Córdoba por tipo de residuo: orgánica, inerte, vidrio y papel o cartón. | ver cómo se reparten los contenedores o encontrar los más próximos |
| `zonas-esparcimiento-canino-zec` | Espacios destinados al esparcimiento de perros en Córdoba. | encontrar una zona cercana o ver qué barrios no tienen ninguna |
| `camaras-de-trafico` | Situación de las cámaras de tráfico de Córdoba. No incluye sus imágenes. | saber en qué cruces y avenidas hay cámaras |
| `transporte-taxi` | Paradas de taxi de Córdoba, según el conjunto de datos municipal dedicado al taxi. | encontrar una parada cercana |
| `dera-relieve` | Curvas de nivel y puertos de montaña del término municipal de Córdoba, del repertorio cartográfico andaluz DERA. | reconocer las zonas llanas y las de sierra |
| `dera-infraestructura-geografica` | Puntos de referencia que se usan para medir y situar con precisión en el término municipal de Córdoba. | localizar un vértice geodésico o una estación de posicionamiento |
| `dera-hidrografia` | Ríos, embalses, manantiales, canales y otras obras relacionadas con el agua en el término municipal de Córdoba. | conocer la red de ríos o localizar infraestructuras hidráulicas |
| `dera-medio-fisico` | Rocas, acuíferos, formas del terreno y clima del término municipal de Córdoba. | entender sobre qué terreno se asienta un lugar y su clima |
| `dera-usos-suelo` | A qué se dedica el suelo y qué tipos de paisaje hay en el término municipal de Córdoba. | distinguir las zonas urbanas, agrícolas y forestales |
| `dera-sistema-urbano` | Núcleos urbanos, poblaciones y edificaciones aisladas del término municipal de Córdoba. | situar las barriadas y los núcleos alejados de la ciudad |
| `dera-zonas-verdes` | Parques, jardines y plazas del término municipal de Córdoba, según la cartografía autonómica. | compararlas con las zonas verdes que publica el Ayuntamiento |
| `dera-tejido-economico-productivo` | Espacios productivos, industria agroalimentaria, minas y canteras, y centros de apoyo a empresas del término municipal de Córdoba. | localizar la actividad industrial y los servicios para empresas |
| `dera-transportes-comunicaciones` | Carreteras, caminos, ferrocarril, carril bici, estaciones, paradas de autobús y gasolineras del término municipal de Córdoba. | estudiar cómo se comunica una zona o qué transporte tiene cerca |
| `dera-infraestructuras-energeticas-medioambientales` | Plantas solares, líneas eléctricas, gasoductos, depuradoras y tratamiento de residuos en el término municipal de Córdoba. | saber qué infraestructuras de energía, agua o residuos hay en una zona |
| `dera-patrimonio` | Espacios naturales protegidos, montes, bienes protegidos y Patrimonio Mundial en el término municipal de Córdoba. | consultar qué protecciones figuran en un lugar, sin sustituir a la información oficial |
| `dera-servicios` | Sanidad, educación, comercio, deporte, seguridad y administración en el término municipal de Córdoba. | ver qué servicios hay en un barrio o comparar varias zonas |
| `dera-limites-administrativos` | Término municipal, barrios, secciones censales y otras divisiones de Córdoba. | agrupar otros datos por barrio o sección censal |
| `cdau-callejero` | Callejero digital de Andalucía en el municipio de Córdoba: calles, sus tramos y los números de portal. | situar direcciones en el mapa |
| `espand-cordoba` | Parcelas y establecimientos de empresas situados en polígonos y otros espacios productivos de Córdoba. | conocer qué actividad hay en un polígono y cómo se usa su suelo |
| `openrta-cordoba` | Alojamientos y servicios turísticos de Córdoba inscritos en el Registro de Turismo de Andalucía, por categoría. La inscripción no demuestra actividad. | ver en qué zonas se concentran las viviendas turísticas y los hoteles |

### Recursos municipales

| Recurso | Descripción |
|---|---|
| `movilidad-aparcamiento/zonas-carga-descarga-geojson` | Cada punto es una zona reservada para cargar y descargar mercancías, con la calle en la que está. |
| `movilidad-aparcamiento/paradas-de-taxi` | Cada punto es una parada de taxi de la cartografía municipal, con su calle. |
| `movilidad-aparcamiento/bicicletas` | Cada punto es un aparcamiento para bicicletas, con su calle y su número de plazas. |
| `movilidad-aparcamiento/bus` | Tramos de calle relacionados con el autobús, con su calle, sentido y longitud. La fuente no aclara si son carriles reservados. |
| `movilidad-aparcamiento/motos` | Cada punto es un aparcamiento para motos, con su calle y su número de plazas. |
| `movilidad-aparcamiento/parking` | Cada punto es un aparcamiento, con su dirección y su número de plazas. |
| `movilidad-aparcamiento/puntos-de-recarga` | Cada punto es un lugar donde recargar un vehículo eléctrico, a menudo en un hotel o un aparcamiento. |
| `movilidad-aparcamiento/zonas-pmr` | Cada punto indica plazas de aparcamiento reservadas para personas con movilidad reducida, con su calle y número. |
| `movilidad-aparcamiento/zona-azul` | Calles con estacionamiento regulado. Los puntos indican la calle, las plazas y el horario. |
| `patrimonio-cultura/banos-arabes` | Los dos baños árabes de la cartografía municipal, con su dirección. |
| `patrimonio-cultura/casas-y-palacios` | Casas y palacios de interés, con su dirección. La mitad incluye una breve descripción. |
| `patrimonio-cultura/esculturas` | Esculturas y conjuntos monumentales de la ciudad, con su dirección. Algunas incluyen una breve descripción. |
| `patrimonio-cultura/iglesias-fernandinas` | Iglesias fernandinas de la ciudad, con su dirección. |
| `patrimonio-cultura/monumentos` | Monumentos como la Mezquita-Catedral, con su dirección y una descripción. |
| `patrimonio-cultura/puertas-y-murallas` | Puertas, arcos, torres y tramos de la antigua muralla, con su dirección. |
| `patrimonio-cultura/museos` | Museos y centros expositivos, con su dirección y una descripción. |
| `patrimonio-cultura/teatros` | Teatros de la ciudad, con su dirección. |
| `patrimonio-cultura/patios-2023` | Patios del año 2023, con su dirección y su zona. No refleja las ediciones posteriores. |
| `patrimonio-cultura/fuentes-y-jardines` | Fuentes y jardines destacados de la ciudad, con su nombre. Las fuentes para beber están en otro conjunto de datos. |
| `equipamientos-municipales/colegios` | Centros públicos de enseñanza, sobre todo colegios y escuelas infantiles, con su nombre. |
| `equipamientos-municipales/oficinas-de-atencion` | Oficinas municipales de atención al público, con dirección, horario y teléfono. |
| `equipamientos-municipales/dependencias-municipales` | Edificios y servicios municipales, como el Archivo Municipal o los bomberos, con su dirección. |
| `equipamientos-municipales/cpa-mayores` | Centros de participación activa para personas mayores, con dirección y teléfono. |
| `equipamientos-municipales/centros-servicios-sociales` | Centros de servicios sociales comunitarios, con su nombre. |
| `equipamientos-municipales/ayuntamiento` | Sede del Ayuntamiento de Córdoba, en la calle Capitulares. |
| `distritos-municipales/distritos` | Cada polígono es un distrito, una zona periurbana o una zona industrial. Un mismo distrito puede estar dividido en varios. |
| `zonas-verdes-por-distritos/zonas-verdes-visualizacion` | Cada polígono es una parte de una zona verde, con su nombre. Una misma zona verde puede tener muchos. |
| `fuentes-de-agua-para-beber/fuentes-de-agua-visualizacion` | Cada punto es una fuente, con su código, su nombre y una descripción. |
| `ecoparques/ecoparques-visualizacion` | Superficie que ocupa cada ecoparque, con su nombre y su número. |
| `ecoparques/ecoparques-puntos` | Cada punto es un ecoparque, con dirección, horario y teléfono. |
| `red-municipal-de-bibliotecas/bibliotecas-visualizacion` | Cada punto es una biblioteca municipal, con su nombre. |
| `ecopuntos/ecopuntos-visualizacion` | Cada punto es un ecopunto, con su nombre y su número. |
| `contenedores-papeleras/contenedores-papeleras-visualizacion` | Cada punto es un contenedor, con el tipo de residuo, su capacidad en litros y, casi siempre, su calle. |
| `zonas-esparcimiento-canino-zec/zec-visualizacion` | Cada punto es una zona de esparcimiento canino, con su nombre. |
| `camaras-de-trafico/camaras-de-trafico-visualizacion` | Cada punto es una cámara, con el cruce o la avenida donde está. |
| `transporte-taxi/paradas-de-taxi-visualizacion` | Cada punto es una parada de taxi, con su nombre. |
