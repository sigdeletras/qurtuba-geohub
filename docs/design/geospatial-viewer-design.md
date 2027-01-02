# Guía de diseño de interfaces geoespaciales web

Estado: guía de diseño propuesta; no constituye una decisión de arquitectura (ADR).  
Fecha: 2026-12-07.  
Ámbito: interfaces públicas y de consulta de Qurtuba Geohub.

## 1. Propósito y aplicación

Esta guía adapta patrones contemporáneos de diseño de visores geoespaciales a Qurtuba Geohub. Sirve como referencia para el mantenedor y los agentes de IA cuando diseñen, especifiquen, implementen o revisen interfaces.

No es un catálogo de componentes que deban implementarse en bloque ni una especificación de la interfaz completa. Cada feature debe justificar los patrones que necesita a partir de su caso de uso, sus usuarios, los datos disponibles y las restricciones del proyecto.

Orden de consulta recomendado:

1. Leer `AGENTS.md`, `CONTEXT.md`, `docs/build-brief.md`, `docs/domain-model.md`, `docs/technical-discovery.md` y los ADR relacionados.
2. Identificar la tarea del usuario y el contexto territorial o temático.
3. Elegir el patrón mínimo que resuelva esa tarea.
4. Definir estados, responsive, accesibilidad, carga y alternativa no cartográfica.
5. Concretar el trabajo en una especificación SDD y criterios verificables antes de implementarlo.

## 2. Principios de diseño para Qurtuba Geohub

### 2.1 Diseñar desde la tarea, no desde el catálogo de capas

El árbol de capas y la tabla de atributos son patrones válidos para exploración técnica, pero no deben ser la interfaz predeterminada de todas las experiencias. Una persona que quiere localizar un elemento, consultar un indicador o entender un cambio necesita una interfaz organizada alrededor de esa pregunta.

La estructura de datos no debe trasladarse sin mediación al usuario. Las fichas, indicadores, filtros y resultados deben seleccionar y explicar la información relevante. La tabla completa de atributos puede ofrecerse como consulta avanzada cuando el caso lo justifique.

### 2.2 Una plataforma, distintas experiencias

Qurtuba Geohub tiene una superficie pública de solo lectura y un mantenedor único. No existen roles autenticados ni permisos diferenciados en la v1. Aun así, las interfaces pueden responder a distintos perfiles de uso:

| Perfil de uso | Necesidad | Enfoque |
|---|---|---|
| Visitante / ciudadanía | Localizar y consultar información | Búsqueda, mapa, resultados y fichas claras |
| Persona interesada en un área | Entender qué ofrece un barrio o ámbito | Página o vista del área con capacidades disponibles |
| Técnico / analista | Explorar datos y atributos | Herramientas avanzadas bajo demanda |
| Persona responsable del proyecto | Comprobar frescura y estado de publicación | Página de estado y metadatos de procedencia |

Estas categorías describen tareas, no roles de autorización. No deben introducirse cuentas, autenticación ni permisos en la v1 para materializar esta separación.

### 2.3 La experiencia se organiza por áreas demostrativas y capacidades

El área demostrativa es un ámbito geográfico con geometría y configuración funcional propias. No equivale necesariamente a un barrio administrativo.

- Cada área publica únicamente las capacidades que tenga asignadas y validadas.
- No se exige paridad funcional entre áreas.
- Una capacidad puede aparecer en varias áreas con estados o configuraciones diferentes.
- La ausencia de una capacidad en un área es válida y no debe presentarse como error.
- Las fuentes y datasets de alcance municipal pueden existir en el catálogo general aunque no se representen en todas las áreas.
- La interfaz no debe insinuar cobertura espacial donde no se haya comprobado.

La navegación puede permitir descubrir áreas y consultar sus capacidades, pero no debe crear visores independientes con implementaciones duplicadas. Se priorizan componentes reutilizables y configuración declarativa por área.

Las **capacidades del visor** son la unidad de organización de una tarea dentro del shell compartido. Una capacidad declara sus vistas (2D/3D), herramientas de operación o capas asociadas, ámbito, contenido de ficha y configuración de cámara; no duplica el mapa ni presupone que todas las áreas ofrezcan las mismas capacidades. El 2D/3D es una herramienta de vista, no una capacidad. Las **capas del visor** (por ejemplo teselas 3D PNOA y LOD1 del piloto Noroeste) se activan de forma independiente en el mismo visor, con su propio estado, atribución y picking, sin presuponer co-registro vertical entre fuentes. El estado inicial limpio sin capacidad de operación ni capa opcional activa se denomina **Explorar**; las capacidades y capas se activan desde la barra sin recargar la página.

### 2.4 Progressive disclosure

Mostrar primero la información y las acciones esenciales. Las opciones expertas —árbol de capas, filtros complejos, tabla completa, parámetros técnicos o metadatos extensos— se presentan cuando el usuario las solicita.

En el visor único actual, las herramientas de operación se agrupan en menús desplegables por tarea, como Mediciones, y se filtran por la vista activa; las capas opcionales se agrupan en el menú desplegable Capas y los paneles contextuales, como Edificios o Resumen, solo aparecen cuando la capa correspondiente está activa.

### 2.5 El mapa no es la única interfaz

El mapa es una forma de explorar la información, no el único canal para acceder a ella. Los contenidos esenciales deben poder consultarse mediante listas, fichas, tablas, indicadores o texto estructurado.

## 3. Diagnóstico de patrones

El visor GIS clásico suele combinar árbol de capas, herramientas permanentes, paneles y tabla de atributos. Esa estructura reduce la curva de aprendizaje de perfiles técnicos, pero puede introducir complejidad innecesaria en consultas ciudadanas.

No se considera un antipatrón por sí mismo. Debe reservarse para experiencias de exploración abierta o análisis en las que el usuario necesita controlar las capas y los atributos. Para consultas dirigidas, la interfaz debe centrarse en la pregunta, el objeto o el área.

## 4. Patrones de interfaz

Seleccionar solo los necesarios para cada feature.

### 4.1 Mapa a pantalla completa con controles contextuales

**Uso:** consulta espacial, exploración de un área o aplicación de campo.

- El mapa ocupa la mayor parte del espacio disponible.
- Los controles se agrupan y se mantienen compactos.
- La leyenda y las herramientas secundarias se muestran bajo demanda.
- Se conserva siempre una forma clara de volver a la portada o a la navegación de áreas.
- Los controles no deben tapar elementos relevantes ni atribuciones.

En el visor único actual, este patrón se concreta en una cabecera con solo la marca, sin franja de navegación entre aplicaciones, y en una barra única con buscador, selector 2D/3D, selector de mapa base, menús desplegables Mediciones y Capas y enlace Ficha. Los menús se abren bajo demanda, muestran solo lo disponible para la vista activa, apilan sus paneles bajo la barra sin superponerse y no sustituyen al panel contextual de resultados.

Es un patrón adecuado para evolucionar el visor inicial, pero no implica que todas las páginas de Qurtuba deban ser mapas.

### 4.2 Panel contextual adaptativo / bottom sheet

**Uso:** resultados, ficha de elemento, leyenda, filtros o información del área.

- En escritorio puede presentarse como panel lateral o flotante.
- En móvil puede adoptar un bottom sheet con estados compacto, intermedio y expandido.
- El contenido y el modelo de estado deben ser comunes; cambia la presentación según el espacio disponible.
- Debe existir una alternativa a gestos de arrastre, por ejemplo botones para expandir, contraer y cerrar.
- El panel no debe impedir acceder a controles esenciales del mapa.

La implementación concreta se decidirá al especificar la feature. No se incorpora una dependencia de interfaz hasta justificarla.

### 4.3 Búsqueda universal

**Uso:** cuando el volumen de áreas, lugares, datasets o acciones haga difícil navegar mediante menús.

Una única entrada puede agrupar resultados por categorías: áreas, lugares, datasets y acciones disponibles. En escritorio puede añadirse un atajo como Ctrl/Cmd+K, siempre con alternativa visible y accesible.

La búsqueda universal es una propuesta de evolución, no una funcionalidad existente ni una dependencia aprobada. Su alcance dependerá de los índices y fuentes estáticas disponibles. No debe prometer búsqueda de capas o acciones que no estén registradas.

### 4.4 Inspector contextual y fichas curadas

**Uso:** selección de edificios LOD1, elementos de datasets, sensores o entidades representadas.

- Presentar los atributos útiles para la tarea, con etiquetas comprensibles y unidades.
- Incorporar gráficos, imágenes, fechas, procedencia o acciones solo cuando existan datos fiables.
- Definir la presentación por tipo de entidad o configuración, evitando lógica duplicada en cada pantalla.
- Ofrecer los atributos completos como opción secundaria cuando sea útil.
- Distinguir ausencia de dato, dato no disponible y valor cero.

El inspector es una evolución propuesta para datasets y sensores. El visor actual sí incorpora la ficha catastral de 14 campos y la selección de edificios LOD1 del piloto Noroeste; no debe describirse como si ya dispusiera de fichas para otros datasets, sensores o entidades.

### 4.5 Línea temporal

**Uso:** observaciones IoT, series temporales, evolución de indicadores, cambios históricos o simulaciones.

- El control temporal gobierna de forma coherente mapa, gráficos y visualización 3D.
- Debe diferenciar modo actual, histórico y reproducción.
- Se muestra la fecha/hora de los datos y su latencia.
- La interfaz no debe sugerir tiempo real si trabaja con instantáneas periódicas.

En la v1, la arquitectura utiliza instantáneas estáticas para IoT y consulta directa solo cuando el feed lo permite (ADR 0004). Una línea temporal histórica requiere datos temporales publicados y una feature específica; no se presupone que exista un motor temporal global.

### 4.6 Comparación espacial o temporal

**Uso:** antes/después, dos fechas, dos escenarios o dos fuentes comparables.

Opciones: deslizador de cortina (swipe), vistas divididas sincronizadas o comparación tabular/gráfica.

Debe mantenerse sincronizada la extensión espacial cuando la comparación use dos mapas. En móvil puede ser preferible alternar vistas en lugar de renderizarlas simultáneamente. La solución debe medir el coste de duplicar mapas y capas.

La librería `@maplibre/maplibre-gl-compare` puede evaluarse si se implementa este patrón; no forma parte del stack aprobado actualmente.

### 4.7 Scrollytelling

**Uso:** comunicar un análisis territorial, una transformación urbana o una explicación temática a ciudadanía o dirección.

El texto se organiza por capítulos y cada capítulo actualiza cámara, capas o resaltados del mapa. Debe existir una versión textual completa que no dependa del scroll ni del mapa.

Puede encajar en el Laboratorio de ideas o en piezas editoriales. No debe convertirse en la navegación general del visor. Scrollama o una implementación con IntersectionObserver son alternativas a evaluar, no dependencias aprobadas.

### 4.8 Dashboard con mapa enlazado

**Uso:** monitorización e interpretación de indicadores con dimensión espacial.

- Indicadores, gráficos, filtros y mapa comparten un estado de selección coherente.
- La selección en un gráfico puede actualizar el mapa y viceversa.
- Priorizar filtros cacheables y conjuntos estáticos publicados.
- Evitar consultas costosas por cada movimiento del viewport.
- Explicar el universo de datos, fecha de actualización y cobertura.

La arquitectura estática de la v1 no ofrece consultas dinámicas de servidor ni cruces complejos (ADR 0001). Los dashboards iniciales deben trabajar con agregados o distribuciones generadas previamente. No introducir una API, base de datos o motor analítico en tiempo de ejecución sin revisar la arquitectura mediante ADR.

**Excepción (spec `gemelo-ambito-analisis`, #263):** el Gemelo urbano calcula en el navegador recuentos y medianas por ámbito sobre los edificios LOD1 ya descargados. No cubre otros datos, cruces ni consultas, salvo los filtros del Gemelo. Se revisa si los edificios publicados superan 10.000 o si el cálculo tarda más de 50 ms en un móvil de gama media (umbrales orientativos, sin medición previa).

**Filtros enlazados (spec `gemelo-filtros`, #269):** los gráficos del Gemelo urbano filtran los edificios. Dentro de un gráfico las categorías se suman; entre gráficos se cruzan. Indicadores y mapa aplican todos los filtros; cada gráfico, todos menos el suyo, para poder añadir categorías. Los edificios que no cumplen se atenúan, no se ocultan, y «N de M edificios» queda siempre a la vista. La zona dibujada se cruza con todos los gráficos: entran los edificios cuyo centroide, ponderado por área y calculado en EPSG:25830, está dentro. Se dibuja solo en 2D, con ratón, toque o teclado, y se ve en 2D y 3D.

### 4.9 Dashboard territorial 3D con indicadores y dimensión temporal

**Uso:** monitorizar o interpretar un ámbito urbano cuando la forma, la distribución espacial o la evolución temporal de los datos aporten contexto relevante. Es una composición especializada del dashboard con mapa enlazado (4.8) y la vista 3D (4.11), no una plantilla general para todas las áreas.

**Composición de referencia:**

- Mapa 3D como superficie principal, con controles de cámara y navegación discretos.
- Panel contextual de indicadores agregados, gráficos y filtros temáticos.
- Navegación por dominios o modos de consulta (por ejemplo, movilidad, edificación o medio ambiente), limitada a las capacidades disponibles en el área.
- Controles temporales para seleccionar fecha o periodo y, cuando tenga sentido, reproducir una secuencia.
- Fichas o resaltados contextuales al seleccionar una entidad representada.

**Comportamiento e interacción:**

- Indicadores, gráficos, filtros y mapa comparten un estado de selección coherente; seleccionar una categoría puede actualizar el mapa y los demás indicadores.
- La selección temporal debe gobernar conjuntamente las vistas que representan el mismo fenómeno: mapa, gráficos, indicadores y objetos 3D.
- Diferenciar el tiempo del dato (fecha de observación o periodo analizado) del tiempo de escena (por ejemplo, iluminación según hora solar). Son variables distintas y no deben compartir un control si no existe una relación funcional explícita.
- Mostrar siempre periodo, fecha de actualización, cobertura espacial, unidades y procedencia de los indicadores.
- Distinguir valores cero, datos ausentes y datos no disponibles; no representar la ausencia como cero.
- En móvil, convertir el panel de indicadores en una superficie contextual adaptativa o bottom sheet; priorizar el mapa y un panel cada vez, sin superponer controles esenciales.

**Restricciones para Qurtuba Geohub:**

- La arquitectura estática de la v1 requiere que los indicadores y agregados se preparen en el pipeline y se publiquen como ficheros estáticos. El patrón no habilita consultas dinámicas, una API, una base de datos ni un motor analítico en navegador. La única excepción es la descrita en 4.8 (recuentos y medianas por ámbito del Gemelo urbano).
- La geometría, los indicadores y las capas solo se muestran en las áreas donde la capacidad correspondiente esté asignada y su cobertura validada. No se presupone que todas las áreas dispongan de la misma temática.
- El modo 3D utiliza el stack aceptado MapLibre GL JS + deck.gl (ADR 0002). La referencia visual no justifica incorporar CesiumJS ni sustituir el motor aprobado.
- La línea temporal solo puede ofrecer periodos para los que existan observaciones o agregados publicados. Las instantáneas periódicas no deben presentarse como histórico continuo ni como tiempo real.
- En móvil y para accesibilidad, ofrecer una alternativa textual o tabular a los indicadores y a los elementos esenciales del mapa.

**Primera aplicación (spec `gemelo-dashboard`, #268):** el Gemelo urbano reúne indicadores, gráficos y mapa por ámbito. Los gráficos filtran por uso, inmuebles residenciales y décadas de construcción, y se puede filtrar además por una zona dibujada (regla del centroide, 4.8). Límites actuales: una sola zona, sin huecos ni edición de vértices, y no hay dimensión temporal ni comparación entre ámbitos. Con 740 px o menos usa un panel inferior con dos vistas y dos estados, sin gestos de arrastre.

Fuera de ese caso, este patrón queda como **propuesta de diseño**. No está aprobado como composición predeterminada. Su adopción debe justificarse en una feature SDD concreta, según la capacidad y los datos disponibles en el área demostrativa.

### 4.10 Asistencia conversacional y agentes

**Uso potencial:** preguntas en lenguaje natural que se traducen en navegación, filtros, consulta de datos o análisis.

No es una funcionalidad aprobada ni implementada en la v1. Cualquier propuesta deberá resolver primero:

- Qué operaciones concretas puede ejecutar el asistente.
- Qué datos puede consultar y cómo se controla su ámbito.
- Cómo se valida que la respuesta espacial y estadística es correcta.
- Cómo se informa al usuario de las herramientas, filtros y fuentes utilizados.
- Cómo se mantiene el modo de solo lectura.
- Cómo se evitan secretos, credenciales y datos sensibles en prompts o herramientas.

Si se investiga, priorizar herramientas acotadas, de solo lectura y con resultados reproducibles. Los flujos de trabajo aprobados y auditables son preferibles a consultas libres generadas por el modelo. Un posible uso de MCP requiere una especificación de seguridad, trazabilidad y límites; no se debe añadir un servidor ni una API a la v1 por anticipado.

### 4.11 Vista 2.5D, 3D y globo

**Uso:** contexto vertical, edificios, volumetría, visibilidad o gemelo digital.

El 3D es un modo de visualización que se activa cuando aporta valor; no debe desplazar automáticamente a la vista 2D.

Decisiones vigentes:

- MapLibre GL JS + deck.gl es el motor de visualización aceptado (ADR 0002).
- Las teselas PNOA/LiDAR aportan contexto visual y el LOD1 derivado de Catastro INSPIRE aporta objetos interactivos y analíticos (ADR 0003).
- El visor único actual implementa ortofotografía PNOA 2D, mapas base alternativos, teselas 3D PNOA bajo demanda y el piloto LOD1 de Noroeste (zona piloto) y otros dos ámbitos como capa independiente en 2D/3D. PNOA 3D y LOD1 pueden activarse a la vez como contexto visual, sin declarar co-registro vertical ni habilitar mediciones combinadas; IoT y análisis siguen sin implementarse.

CesiumJS, el globo completo y otras alternativas no sustituyen el stack aprobado. Si una necesidad temporal o de 3D Tiles dinámicos demuestra que el stack actual no es suficiente, se documentará una evaluación y, si procede, un ADR antes de cambiarlo.

## 5. Composición recomendada según la tarea

No hay una plantilla universal. Como punto de partida:

| Tarea | Composición inicial | Elementos secundarios |
|---|---|---|
| Consultar un lugar o entidad | Mapa + búsqueda + inspector | Atributos completos |
| Descubrir un área demostrativa | Página del área + mapa + capacidades disponibles | Fuentes y metadatos |
| Consultar catálogo municipal | Listado + filtros + ficha de dataset | Vista espacial cuando aporte valor |
| Monitorizar indicadores | Dashboard + mapa enlazado | Tabla de observaciones |
| Monitorizar un ámbito urbano en 3D y en el tiempo | Dashboard territorial 3D + indicadores + controles temporales | Fichas contextuales y alternativa tabular |
| Explorar libremente | Mapa + capas + tabla | Herramientas expertas |
| Comunicar un análisis | Scrollytelling + mapa | Datos descargables |
| Consultar IoT temporal | Indicador/gráfico + mapa + referencia temporal | Histórico y reproducción |

La combinación mapa completo + panel contextual adaptativo + búsqueda + inspector puede ser una buena base para un visor de consulta, pero no se adopta como plantilla obligatoria para el catálogo, la portada, el laboratorio o la página de estado.

## 6. Requisitos transversales

### 6.1 Responsive y mobile-first

- Diseñar primero para pantallas estrechas y ampliar progresivamente.
- Usar CSS Grid, Flexbox y container queries cuando permitan que los componentes respondan al espacio real disponible.
- Mantener objetivos táctiles de referencia de al menos 44 × 44 CSS px.
- No depender exclusivamente del arrastre sobre el mapa; ofrecer botones, controles y alternativas de navegación.
- Evitar capturar el scroll de la página de forma que impida leer o desplazarse.
- Adaptar leyendas, paneles, gráficos y fichas al ancho disponible.
- En móvil, priorizar una vista o panel cada vez; evitar mapas duales y dashboards densos si no son legibles.
- Comprobar al menos móvil, tablet y escritorio, incluyendo zoom de navegador y orientación.

Los breakpoints deben responder al contenido y no imponerse como valores universales. Container queries son una herramienta recomendada, no un requisito que justifique complejidad innecesaria.

### 6.2 Accesibilidad

Objetivo de diseño: conformidad con WCAG 2.1 AA como referencia inicial, pendiente de concretar los requisitos normativos aplicables a cada superficie pública.

- Navegación por teclado y foco visible en todos los controles de la interfaz.
- Etiquetas accesibles y estados comunicados mediante texto y atributos semánticos.
- Contraste suficiente y paletas aptas para daltonismo; no codificar información solo por color.
- Preferencia de movimiento reducido y respeto a `prefers-reduced-motion`.
- Respeto a `prefers-contrast` y `prefers-reduced-motion`. La dirección vigente es de superficie clara única y no incluye tema oscuro; si se aborda, será una decisión nueva con contraste verificado.
- Regiones dinámicas anunciadas de forma no intrusiva.
- Alternativa textual, tabular o de listado para toda información esencial representada en el mapa.
- Los controles de mapa y las fichas deben poder utilizarse sin gestos complejos.

La interacción propia de un motor cartográfico puede tener limitaciones de accesibilidad. Deben documentarse y compensarse con controles DOM, listados y fichas accesibles. No declarar accesible el visor únicamente porque sus botones tengan etiquetas ARIA.

### 6.3 Rendimiento

- Cargar capas y módulos bajo demanda.
- Evitar descargar o renderizar datos fuera del ámbito y nivel de detalle necesarios.
- Usar vector tiles, PMTiles, agregación, clusters o H3 cuando el volumen y el caso de uso lo justifiquen.
- Simplificar geometrías y adaptar simbología a escala y dispositivo.
- Evitar duplicar instancias de mapa o capas pesadas sin medir el impacto.
- Aprovechar ficheros estáticos, compresión, caché y agregados precalculados.
- Medir tamaño de bundles, tiempo de carga y fluidez en dispositivos modestos.

La optimización debe apoyarse en mediciones y en la estructura de datos disponible; no introducir H3, clustering o una nueva infraestructura por defecto.

### 6.4 Procedencia y confianza

Cuando se presenten datos, debe quedar claro qué representan, de dónde proceden y cuándo se actualizaron. Las fichas y dashboards deben enlazar a la procedencia y mostrar atribución y licencia conforme al registro de fuentes. Una visualización atractiva no sustituye la validación geométrica, semántica ni jurídica del dataset.

## 7. Stack y límites tecnológicos

| Necesidad | Estado en Qurtuba Geohub |
|---|---|
| Frontend | Vite + TypeScript sin framework (ADR 0007) |
| Mapa 2D y motor 3D | MapLibre GL JS 5.x + deck.gl 9.4 (ADR 0002) |
| Contexto 3D | Teselas PNOA/LiDAR cuando cobertura y condiciones lo permitan |
| Objetos 3D analíticos | LOD1 desde Catastro INSPIRE (ADR 0003) |
| Publicación | Ficheros estáticos; GitHub Pages como hosting inicial revisable |
| Datos espaciales | Procesamiento en pipeline Python; dependencias geoespaciales según cada feature |
| Persistencia de v1 | Sin base de datos ni servidor propio (ADR 0001) |
| IoT | Instantáneas periódicas y consulta directa solo cuando el feed lo permita (ADR 0004) |
| Dashboard territorial 3D | Composición propuesta; agregados estáticos, MapLibre + deck.gl y controles temporales solo si hay datos publicados |
| Comparación, scrollytelling, timeline | Patrones a evaluar por feature; sin librería aprobada |
| Asistencia con IA / MCP | Investigación futura; no implementada ni aprobada como capacidad del producto |

Las propuestas de librerías no modifican por sí solas los ADR. Cualquier cambio de motor, arquitectura de publicación o incorporación de servicios dinámicos debe seguir el proceso de decisión del repositorio.

## 8. Antipatrones

- Usar árbol de capas y tabla de atributos como interfaz pública predeterminada.
- Mostrar capacidades que no están implementadas o cuya cobertura no se ha validado.
- Repetir visores completos por barrio en vez de configurar áreas sobre componentes comunes.
- Presentar todas las funcionalidades como disponibles en todas las áreas.
- Exponer directamente el esquema de datos sin fichas o etiquetas comprensibles.
- Hacer del mapa la única vía para consultar información.
- Mantener paneles permanentes que oculten el mapa o bloqueen el contenido en móvil.
- Usar el color como único canal para comunicar categorías o estados.
- Cargar todas las capas y módulos al iniciar la página.
- Simular tiempo real con instantáneas sin mostrar su fecha y latencia.
- Ejecutar consultas por cada movimiento del viewport en dashboards públicos sin control de carga.
- Añadir un agente con acceso libre o escritura sobre datos sin trazabilidad y límites.
- Introducir CesiumJS u otra librería 3D en contradicción con ADR 0002 sin evaluación y decisión explícita.
- Añadir todos los patrones por modernidad, sin una necesidad de usuario demostrable.

## 9. Checklist de revisión para agentes

Antes de entregar una feature con interfaz:

- [ ] Se ha identificado la tarea principal y el perfil de uso.
- [ ] El patrón responde a esa tarea y no se ha añadido un catálogo de componentes innecesario.
- [ ] Se han consultado los ADR y se respeta la arquitectura estática.
- [ ] La experiencia refleja las capacidades realmente asignadas y disponibles en el área correspondiente.
- [ ] Se distingue lo implementado de lo propuesto y de lo pendiente.
- [ ] El diseño funciona en móvil, tablet y escritorio.
- [ ] Los controles táctiles tienen tamaño suficiente y hay alternativas al arrastre.
- [ ] La navegación por teclado, el foco y las etiquetas son verificables.
- [ ] Existe una alternativa textual o tabular para la información esencial del mapa.
- [ ] La información no depende solo del color y respeta movimiento reducido.
- [ ] Las capas y módulos se cargan bajo demanda cuando procede.
- [ ] Las fichas muestran unidades, fechas, procedencia y estados de ausencia de datos cuando corresponda.
- [ ] Los datos temporales muestran su fecha de observación y latencia.
- [ ] Se han comprobado errores de carga, ausencia de datos y estados vacíos.
- [ ] Se han ejecutado los checks definidos en `AGENTS.md` y se ha actualizado la documentación afectada.

Si un requisito no puede cumplirse, la especificación de la feature debe documentar la excepción, su causa, el impacto y la alternativa compensatoria.

## 10. Referentes y recursos para evaluación

Estos enlaces son material de consulta, no dependencias ni decisiones aprobadas:

- [Felt](https://felt.com/platform/web-gis) y [Felt AI](https://felt.com/platform/felt-ai): GIS colaborativo y exploración asistida.
- [ArcGIS Experience Builder](https://www.esri.com/en-us/arcgis/products/arcgis-experience-builder/overview) y [ArcGIS agentic apps](https://developers.arcgis.com/javascript/latest/agentic-apps/ai-introduction/): composición de aplicaciones y experiencias asistidas.
- [CARTO widgets](https://docs.carto.com/carto-user-manual/maps/widgets) y [CARTO for Agents](https://docs.carto.com/carto-for-agents/carto-for-agents.md): dashboards y herramientas MCP.
- [MapLibre Storymap](https://github.com/digidem/maplibre-storymap): patrón de narrativa cartográfica.
- [Ejemplo de MapLibre basado en scroll](https://maplibre.org/maplibre-gl-js/docs/examples/fly-to-a-location-based-on-scroll-position/).
- [MapLibre GL Compare](https://www.npmjs.com/package/@maplibre/maplibre-gl-compare): comparación de dos mapas.
- [Cesium Stories](https://cesium.com/learn/cesium-stories/): referencia de narrativas temporales 3D, no propuesta de sustitución del motor.
- [WCAG 2.1](https://www.w3.org/TR/WCAG21/) y [EN 301 549](https://www.etsi.org/standards#page=1&search=EN%20301%20549): referencias para accesibilidad.

Las capacidades comerciales, betas, condiciones de publicación y documentación de terceros cambian. Verificar la documentación vigente y probar el comportamiento antes de convertir una referencia en requisito.

## 11. Estado y evolución de esta guía

Esta guía contiene criterios de diseño y propuestas. No declara implementados los patrones descritos ni modifica decisiones de arquitectura.

- Los cambios de interfaz se concretan en especificaciones SDD y features.
- Las decisiones que alteren arquitectura, motor de visualización o publicación requieren ADR.
- Las referencias externas sirven para evaluar patrones, no para copiar funcionalidades sin validar su encaje.
- Las excepciones y aprendizajes de implementación deben reflejarse en la especificación correspondiente y, cuando sean reutilizables, en esta guía.
