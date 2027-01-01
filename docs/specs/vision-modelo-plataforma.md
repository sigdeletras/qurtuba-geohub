# Especificación: visión, modelo de plataforma y origen profesional de Qurtuba GeoHub

- Feature: `vision-modelo-plataforma`
- Issue: [#103](https://github.com/sigdeletras/qurtuba-geohub/issues/103)
- Nivel: L2
- Estado: implementación completada en la rama `feat/vision-modelo-plataforma`; pendiente de validación independiente L2 y aprobación del mantenedor.
- Rama documental previa: `docs/vision-modelo-plataforma`, integrada en la PR #104.
- Rama de implementación: `feat/vision-modelo-plataforma`.
- Estrategia: una única iniciativa, una única rama de implementación y una única PR.
- Documento conceptual: [`docs/project-vision.md`](../project-vision.md)
- Fecha: 2026-12-12

## 1. Objetivo

Alinear visión, modelo conceptual, documentación, landing, Cuaderno y comunicación visual. La plataforma debe explicar su propósito territorial y tecnológico, y ofrecer información sobre el origen profesional y comunitario de su impulsor en una página secundaria, sin convertirse en una web personal ni en un producto corporativo de Geoinnova.

La IA aplicada a SIG y desarrollo se incorpora como línea transversal de experimentación, aprendizaje y transferencia profesional.

## 2. Decisiones de producto acordadas

1. Qurtuba GeoHub es una iniciativa abierta sobre Córdoba, impulsada desde la experiencia profesional y comunitaria de Patricio Soriano Castro.
2. Es un proyecto propio y no oficial; no debe atribuirse a Geoinnova ni al Ayuntamiento de Córdoba.
3. El modelo de comunicación se organiza en cinco ámbitos: **Datos, Explorar, Analizar, Laboratorio y Cuaderno**.
4. **Gemelo digital urbano** es un concepto transversal y un objetivo evolutivo, no una sexta sección ni sinónimo de visor 3D.
5. **IA aplicada a SIG y desarrollo** es una línea transversal de Laboratorio y Cuaderno, no una funcionalidad de producción que se pueda dar por existente.
6. Cuaderno es una sección editorial y de memoria técnica; no es un blog corporativo ni un diario de commits.
7. La dirección visual «archivo y estratos» se mantiene. El perfil del impulsor no se convierte en marca personal ni altera la cabecera con firma, fotografía o logotipo personal.
8. El origen profesional se desarrolla en una página secundaria (`origen.html`), accesible desde la navegación y el pie. La portada conserva únicamente una referencia breve y de bajo impacto, integrada en el texto del proyecto.
9. El trabajo de implementación se realizará en una única rama y una PR, respetando las PR abiertas y las dependencias actuales.

## 3. Fuentes y evidencia profesional

La selección de hitos y enlaces está recogida en [`docs/project-vision.md`](../project-vision.md), apartado 10. Fuentes principales:

| Aspecto                     | Evidencia pública                                                                                                                                      | Uso                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Cargo actual                | [Geoinnova — equipo](https://geoinnova.org/quienes-somos/)                                                                                             | Responsable del área de Sistemas de Información Geográfica y Desarrollo.                      |
| Perfil y comunidades        | [Jornadas de Geodatos](https://geojornadas.madrid.es/ponentes/patricio-soriano-castro/)                                                                | Dirección de proyectos, open source, Geoinquietos Córdoba, OSGeo, OSM y divulgación.          |
| Trayectoria y publicaciones | [LinkedIn](https://es.linkedin.com/in/patriciosorianocastro)                                                                                           | Perfil y actividad profesional; contenido dinámico.                                           |
| Proyectos y perfil          | [SIGdeletras — Sobre mí](https://sigdeletras.com/sobre-mi/)                                                                                            | Geografía, desarrollo full-stack, proyectos SIG, ciudad, administración pública y patrimonio. |
| Formación                   | [SIGdeletras — Formación](https://sigdeletras.com/formacion/)                                                                                          | Formación QGIS, SIG, servicios OGC, bases de datos y análisis territorial.                    |
| Ponencias                   | [SIGdeletras — Presentaciones](https://sigdeletras.com/presentaciones/)                                                                                | Congresos, talleres y encuentros.                                                             |
| Código abierto              | [GitHub](https://github.com/sigdeletras) y [Spanish INSPIRE Catastral Downloader](https://github.com/sigdeletras/Spanish_Inspire_Catastral_Downloader) | Evidencia de herramientas y código publicado.                                                 |
| IA y SIG                    | Publicaciones 2024 y artículos Geoinnova de 2026                                                                                                       | Evolución desde pruebas con ráster/vector hasta prompting y conexión MCP/PostGIS.             |

Hitos que pueden destacarse sin convertir la sección en un CV exhaustivo:

- Más de quince años de experiencia en proyectos SIG, análisis territorial, implantación y desarrollo.
- Responsable actual del Área de SIG y Desarrollo de Geoinnova.
- Organizador/dinamizador de Geoinquietos Córdoba y miembro de OSGeo; vinculación con QGIS y OpenStreetMap.
- Complemento QGIS _Spanish INSPIRE Catastral Downloader_, publicado en GitHub y en el repositorio de complementos de QGIS.
- Proyectos de SIG corporativo, urbanismo, vivienda, patrimonio y visores cartográficos recogidos en SIGdeletras.
- Formación para profesionales y organizaciones, con ejemplos publicados de IGEAR y CSIC/Estación Biológica de Doñana.
- Participación en Geocamp ES, Geoinquietos, Python Córdoba, Congreso RESCATE y Jornadas de Geodatos.
- Publicaciones sobre IA aplicada a ortoimágenes, datos vectoriales, aprendizaje profesional, prompt engineering y conexión de asistentes con PostgreSQL/PostGIS mediante MCP.

No presentar la lista como exhaustiva. La condición de cordobés se recoge como información declarada por el impulsor; las fuentes públicas consultadas acreditan el vínculo profesional con Córdoba, pero no deben utilizarse para afirmar por sí solas el lugar de nacimiento.

## 4. Alcance de implementación

### 4.1 Documento de visión

Mantener `docs/project-vision.md` como referencia conceptual. No duplicar especificaciones funcionales, contratos técnicos o decisiones de arquitectura.

### 4.2 README

Actualizar la presentación inicial para:

- Explicar que el proyecto es una iniciativa abierta sobre Córdoba.
- Resumir su propósito: datos territoriales, exploración, análisis y experimentación.
- Identificar brevemente a Patricio Soriano Castro como impulsor y enlazar la página de origen.
- Explicar el contexto profesional del impulsor sin presentar el proyecto como producto de Geoinnova.
- Enlazar `docs/project-vision.md`.
- Mantener estados reales de capacidades y documentación técnica.

### 4.3 Build brief

Alinear problema, proyecto e impulsor:

- Describirlo como iniciativa propia de carácter abierto.
- Evitar que «escaparate de los desarrollos e ideas del autor» sea el objetivo dominante.
- Reconocer que la experiencia del impulsor aporta contexto y capacidad de desarrollo.
- Mantener objetivos, MVP, arquitectura estática y no-metas vigentes.
- No ampliar el MVP para incluir IA, simulación o integraciones futuras.

### 4.4 Vocabulario y modelo conceptual

Revisar `CONTEXT.md` y `docs/domain-model.md`:

- Introducir o normalizar Datos, Explorar, Analizar, Laboratorio y Cuaderno.
- Diferenciar el gemelo digital como concepto transversal.
- Mantener las definiciones de Aplicación del visor y Herramienta del visor.
- Evitar contradicciones con áreas demostrativas y capacidades.
- No convertir etiquetas editoriales en entidades de dominio sin necesidad.

### 4.5 Landing

Reorganizar la portada en una jerarquía editorial, sin convertirla en dashboard ni página comercial:

1. Cabecera y navegación.
2. Hero con propósito y acceso principal al visor.
3. Índice de capítulos persistente con enlaces ancla que permite saltar a cualquier bloque sin volver al hero.
4. **01 Proyecto**: datos abiertos, conocimiento territorial y gemelo digital como horizonte.
5. **02 Modelo**: Datos, Explorar, Analizar, Laboratorio y Cuaderno, con estados reales.
6. **03 Laboratorio**: IA aplicada a SIG y desarrollo como línea transversal de experimentación, aprendizaje y transferencia, en burdeos y texto claro.
7. **04 Capacidades**: capacidades disponibles o previstas, aplicaciones del visor, áreas demostrativas y estado de lo pendiente, sin inventar cobertura.
8. **05 Cuaderno**: acceso a Cuaderno y publicaciones disponibles.
9. **06 Principios**: apertura, interoperabilidad, trazabilidad y reutilización.
10. Pie editorial con misión, estado, repositorio, fuentes, licencias y referencias.

Los capítulos alternan fondo papel y niebla, salvo Laboratorio en el burdeos de dominio y el cierre de Principios en verde profundo. Cada uno abre con antetítulo, sin prefijo numeral duplicado; la numeración se mantiene en el índice y como marca de fondo decorativa. El índice es una franja sticky de seis columnas en escritorio que pasa a desplazamiento horizontal en móvil; usa `aria-current="location"` para señalar el capítulo en lectura y no repite el motivo de líneas apiladas. El pie comparte estructura con la ficha de aplicación y concentra los enlaces externos del proyecto.

La portada no incluye un bloque biográfico ni una ficha del impulsor. El origen profesional se enlaza desde la navegación y el pie, y se menciona una sola vez dentro del texto del proyecto con una referencia breve y natural.

> Nota (2027-01-01, #321): por decisión del mantenedor, esa referencia es una frase que nombra a Patricio Soriano Castro, con enlace a Origen y sin foto. El pie lo nombra también con enlace a Origen. Siguen sin haber sección propia ni ficha en la portada, y Geoinnova solo se menciona en Origen.

Texto de hero orientativo:

> **Comprender Córdoba a través de sus (geo)datos.**
>
> Una plataforma abierta para explorar, analizar y experimentar con información geoespacial de Córdoba. Un laboratorio de datos territoriales y desarrollo progresivo del gemelo digital urbano.

CTA principal: **Explorar Córdoba**, con acceso al visor.

### 4.6 Página de origen

El origen profesional y comunitario se desarrolla en una página secundaria, `origen.html`, con una extensión contenida y un tono positivo:

> **Una iniciativa abierta sobre Córdoba.**
>
> Qurtuba GeoHub nace del interés por comprender Córdoba a través de sus datos y de la experiencia profesional y comunitaria de su impulsor, Patricio Soriano Castro, geógrafo y desarrollador especializado en tecnologías de información geográfica. Su trayectoria en implantación de SIG, desarrollo de soluciones geoespaciales open source y dirección de proyectos se combina con la participación en Geoinquietos Córdoba y OSGeo, la formación y la divulgación técnica.
>
> Desde su responsabilidad actual en el Área de SIG y Desarrollo de Geoinnova, y a través de su actividad profesional y de SIGdeletras, impulsa un espacio para explorar el territorio, compartir conocimiento y experimentar con tecnologías geoespaciales abiertas y con la aplicación práctica de la IA a los SIG y al desarrollo de software.

Los enlaces profesionales se integran en el propio texto, sin una lista independiente de enlaces: LinkedIn, Geoinnova, GitHub, SIGdeletras, OSGeo, Geoinquietos Córdoba, formación y ponencias, con URLs verificadas.

Reglas:

- No añadir fotografía, firma ni logotipo personal a la cabecera.
- No dedicar una sección de la portada al impulsor ni usar el burdeos como identificación personal.
- No incluir currículum completo, cronología exhaustiva, contadores de seguidores o métricas efímeras.
- No formular la página desde negaciones defensivas ni desde comparaciones con un CV o un portafolio.
- El origen cordobés se expresa con naturalidad, sin iconografía turística ni folclórica.
- La presentación debe poder mantenerse si se incorporan colaboradores.

> Nota (2027-01-01, #321): por decisión del mantenedor, la página se escribe en primera persona (el texto orientativo anterior, en tercera persona, queda superado en ese punto). Incluye una única foto circular del autor en Trayectoria, integrada en el párrafo de presentación. Sigue sin firma, logotipo personal ni currículum.

### 4.7 Laboratorio e IA

Explicar la IA como línea de experimentación profesional:

- Análisis y preparación de datos ráster/vectoriales.
- Desarrollo asistido, automatización, pruebas y agentes especializados.
- Integración controlada con PostGIS, servicios y herramientas geoespaciales mediante protocolos como MCP.
- Evaluación de modelos y herramientas abiertas.
- Formación, divulgación y transferencia.

No crear en esta iniciativa una herramienta de IA ni una integración funcional. No afirmar que los ejemplos publicados por el impulsor ya forman parte de Qurtuba GeoHub.

### 4.8 Cuaderno

Revisar `docs/specs/cuaderno.md` y la implementación:

- Mantener Cuaderno como sección editorial.
- Permitir una presentación del autor/impulsor y enlaces de perfil sin convertir cada artículo en una ficha curricular.
- Dar cabida a metodologías, experiencias profesionales, decisiones, desarrollos, formación y aplicación de IA a SIG.
- Mantener autoría, referencias, fuentes, fecha y estado editorial.
- No publicar automáticamente desde LinkedIn ni copiar artículos completos sin revisar derechos y edición.
- No convertir Cuaderno en registro de commits, bitácora automática ni blog corporativo.

### 4.9 Diseño visual

Alinear `DESIGN.md`, `docs/design/brand-brief.md` y la interfaz con «archivo y estratos»:

- Mantener fondo blanco, cromo mínimo, verde de señal y burdeos de dominio.
- La identidad sigue siendo Qurtuba GeoHub; no crear marca personal.
- El mapa y el dato son protagonistas.
- La página de origen será una ficha editorial sobria, con enlaces integrados en el texto y sin protagonismo en la portada.
- La portada podrá usar una trama de curvas de nivel como textura territorial sutil, con los tokens existentes, incluido el acento burdeos, oculta a tecnologías de asistencia y sin presentarla como un mapa o como datos reales.
- El símbolo de marca es una Q blanca con cola y punto verde sobre caja verde redondeada, compartida por el wordmark, el visor, Cuaderno y el favicon; debe sostenerse a 16 px.
- No repetir líneas apiladas decorativas en separadores, tarjetas o cabeceras. La profundidad se construye con la trama del hero, la numeración y la jerarquía tipográfica.
- Los números gigantes de capítulo son decoración tipográfica generada con pseudoelementos CSS; no forman parte del contenido accesible.
- El burdeos identifica Laboratorio/experimentos, no al impulsor.
- No incorporar imágenes de smart city, ilustraciones futuristas ni fotografía de autor como decoración.
- Reutilizar tokens existentes; no añadir paletas ni tipografías.
- Comprobar responsive, contraste, teclado, foco y lectura en móvil.

> Nota (2027-01-01, #321): como excepción decidida por el mantenedor, `origen.html` incluye una foto circular del autor (§4.6). No hay foto en la cabecera ni en la portada, ni firma o logotipo personal.

### 4.10 Referencias de gemelos digitales

Revisar `docs/resources/digital-twins.md` y ampliar la ficha de datos.gob.es:

- Gobierno del dato y calidad.
- Datos abiertos como infraestructura habilitadora.
- Interoperabilidad y estándares.
- Trazabilidad, reutilización y colaboración.
- Diferencia entre visualización 3D, modelo urbano y gemelo digital con dimensión temporal o comportamiento.

Mantener las observaciones como análisis documental, no como decisión tecnológica. No reabrir ADR por una síntesis conceptual.

## 5. Fuera de alcance

- Nuevas funcionalidades de catálogo, observatorio o analítica.
- Despliegue de modelos de IA, agentes o servidores MCP.
- Nuevos servicios OGC, CityGML/CityJSON o cambios de arquitectura.
- Nuevas áreas demostrativas, datos, sensores o feeds.
- Simulación urbana, predicción o gemelo digital operacional.
- Rehacer el visor o cambiar sus interacciones.
- Crear una web personal o un portafolio independiente.
- Modificar o aprobar ADR técnicos sin contradicción concreta y autorización expresa.

## 6. Archivos que previsiblemente se revisarán

Confirmar rutas y estado antes de editar:

- `README.md`, `docs/project-vision.md`, `docs/build-brief.md`, `CONTEXT.md`, `docs/domain-model.md`, `DESIGN.md`.
- `docs/design/brand-brief.md`, `docs/specs/cuaderno.md`, `docs/resources/digital-twins.md`.
- `src/app.ts`, `src/style.css` o módulos reales de portada.
- `origen.html`, `src/origen.ts` y `src/origen-main.ts`.
- `vite.config.ts`, `package.json` y `.pre-commit-config.yaml` si se añade una página.
- Pruebas de contenido/landing existentes y pruebas de la página de origen.
- `feature_list.json`.
- `PROGRESS.md` solo conforme a la regla de actualización posterior a integración.

No modificar todos los archivos por obligación: cada cambio debe tener justificación y mantener una única fuente de verdad.

## 7. Plan de trabajo para la nueva sesión

1. Leer `AGENTS.md`, `docs/development/change-planning.md`, esta especificación, `docs/project-vision.md`, `CONTEXT.md`, `docs/build-brief.md`, `DESIGN.md`, `docs/design/brand-brief.md`, `docs/specs/cuaderno.md` y ADR pertinentes.
2. Comprobar estado de `master`, PR abiertas e Issues #103, #97 y #100, y cambios posteriores a esta especificación.
3. Partir del `master` actualizado. Mantener una única rama de implementación para la iniciativa; no crear ramas por archivo o fase.
4. Revisar evidencia pública y enlaces. Si una URL cambia o no se comprueba, documentarlo; no sustituirla por una URL supuesta.
5. Revisar estado de landing, Cuaderno y tokens para no duplicar trabajo ya integrado.
6. Implementar documentación, vocabulario, landing y presentación editorial con estados veraces.
7. Alinear Cuaderno y Laboratorio con la línea de IA aplicada, sin crear funcionalidades de IA.
8. Actualizar pruebas de contenido y ejecutar `npm run check`, `npm run build` y `./init.sh` conforme a las reglas del repositorio.
9. Revisar escritorio y móvil (320, 375, 768 y escritorio), zoom al 200 %, teclado, foco, contraste y enlaces.
10. Revisar diff, enlaces, ortografía, atribuciones y contradicciones con ADR y especificaciones.
11. Actualizar `feature_list.json` a `passing` solo tras verificaciones del implementador. No actualizar `PROGRESS.md` como si estuviera integrado; dejarlo para el cierre post-merge.
12. Abrir una única PR hacia `master`, enlazar Issue #103 y documentar pruebas, capturas, limitaciones y comprobaciones pendientes.
13. No aprobar ni integrar la PR. La decisión final corresponde al mantenedor.

## 8. Criterios de aceptación

- [ ] Visión y vocabulario alineados con el documento conceptual.
- [ ] README explica el proyecto y enlaza su visión.
- [ ] Build brief reconoce el origen profesional sin convertirlo en portafolio.
- [ ] Vocabulario distingue Datos, Explorar, Analizar, Laboratorio y Cuaderno.
- [ ] Gemelo digital se presenta como concepto transversal, no como sinónimo de 3D.
- [ ] Landing comunica propósito, componentes y estados reales.
- [ ] La portada permite saltar a cualquiera de sus seis capítulos mediante un índice persistente, sin volver al hero.
- [ ] El pie editorial es legible, coherente con la identidad y compartido con la ficha de aplicación.
- [ ] El símbolo Q y el favicon se aplican de forma coherente en portada, visor y Cuaderno, y se sostienen a 16 px.
- [ ] Página de origen breve y verificable, enlazada desde la navegación y el pie, sin bloque biográfico en la portada.
- [ ] Trayectoria, comunidades, desarrollos open source, formación y ponencias enlazados a fuentes públicas dentro del texto.
- [ ] IA aplicada a SIG y desarrollo descrita como experimentación y transferencia, sin funcionalidades ficticias.
- [ ] Cuaderno mantiene función editorial y trazabilidad.
- [ ] Diseño respeta «archivo y estratos» y no crea una marca personal.
- [ ] Referencias de datos.gob.es integradas sin alterar decisiones técnicas.
- [ ] No se modifican ADR técnicos ni arquitectura sin justificación y autorización.
- [ ] No se presentan capacidades pendientes como implementadas.
- [ ] Checks técnicos, responsive, accesibilidad y revisión editorial documentados.
- [ ] Una única PR enlaza Issue #103.
- [ ] Sin commits directos a `master`, merge ni aprobación automática.

## 9. Verificaciones

Automáticas:

- `npm run check`
- `npm run build`
- `./init.sh` (si el entorno está preparado y conforme a `AGENTS.md`).
- Lighthouse sobre la compilación de producción: accesibilidad, buenas prácticas y SEO.

Manuales:

- Landing en escritorio y móvil.
- Navegación al visor y a Cuaderno.
- Enlaces externos y rutas canónicas.
- Estados disponibles/en desarrollo/propuestos.
- Contraste, teclado, foco y zoom.
- Consistencia editorial y atribución de organizaciones.
- Revisión de que la página de origen no compite con el propósito territorial y de que la portada mantiene una sola referencia breve.
- Capturas de portada actualizadas en `docs/design/screens/portada-editorial-escritorio.png` y `docs/design/screens/portada-editorial-movil.png`, de página completa a 1440 y 375 px.

La CI verde no sustituye la revisión visual ni la verificación de las afirmaciones biográficas.

## 10. Estado y trazabilidad

- Issue: #103; PR documental integrada: #104.
- Feature: `vision-modelo-plataforma`, `passing` tras las verificaciones del implementador.
- La validación independiente L2 y la aprobación corresponden al mantenedor; `passing` no equivale a `accepted`.
- No registrar la implementación como integrada ni actualizar `PROGRESS.md` hasta que la PR de implementación se integre.
- Comprobaciones pendientes: contraste sobre PNOA y LOD1 reales encendidos y revisión del símbolo Q y del favicon en el ADR 0010.

## 11. Evolución editorial posterior (Issue #109)

Tras la integración de esta especificación, se ha precisado la jerarquía de comunicación de la inteligencia artificial en Qurtuba GeoHub:

- El **desarrollo agéntico** es la metodología efectiva de construcción de la plataforma y se explica en una página secundaria propia.
- La **IA aplicada a SIG y al análisis geográfico** es una línea diferenciada de experimentación y transferencia profesional.
- La **IA integrada en la plataforma** queda como posibilidad de investigación, sin compromiso funcional ni asistente conversacional previsto para el visor.

Esta precisión evita presentar la metodología de desarrollo como una funcionalidad del Laboratorio. La landing mantiene un lenguaje general y centrado en el propósito geoespacial; los detalles del método se desarrollan en `docs/specs/como-se-construye-qurtuba.md`. La decisión se tramita mediante el Issue [#109](https://github.com/sigdeletras/qurtuba-geohub/issues/109) y no altera retrospectivamente el alcance de la implementación del Issue #103.
