# Especificación de diseño: sistema de interacción e iconografía

## Trazabilidad

- Issue: [#302 — Definir sistema compartido de interacción e iconografía para las aplicaciones](https://github.com/sigdeletras/qurtuba-geohub/issues/302)
- Nivel inicial: L2 (impacto transversal potencial).
- Estado: propuesta de diseño; pendiente de revisión y aprobación del mantenedor.
- Alcance de esta entrega: especificación documental. No implementa componentes ni modifica el comportamiento de las aplicaciones.
- Referencia de inspiración: [QGIS Ribbon](https://github.com/8snv5d5zcy-glitch/qgis-ribbon). Se estudian sus patrones de organización, iconografía y contextualización, no se adopta su interfaz ni su catálogo gráfico.

## 1. Objetivo

Definir un lenguaje compartido para representar y organizar acciones en Qurtuba GeoHub, de modo que el visor, el gemelo urbano y las futuras aplicaciones temáticas puedan reutilizar convenciones de interacción e iconos sin imponerles una interfaz idéntica.

El sistema debe facilitar que una persona descubra las acciones disponibles para su tarea, comprenda su función y acceda a ellas con el mínimo de controles permanentes. El mapa y los datos deben conservar la prioridad visual.

La primera aplicación piloto será el visor geográfico existente. El piloto valida convenciones y componentes sobre una superficie real; no implica rediseñar ni ampliar sus capacidades actuales.

## 2. Estado de las decisiones

### 2.1. Decisiones y restricciones vigentes

- La dirección visual es «archivo y estratos»: papel blanco, cromo mínimo, líneas finas, verde de señal y burdeos reservado al ámbito de laboratorio/experimentos.
- Los tokens de interfaz definidos en `docs/specs/identidad-visual-global.md` son la fuente de verdad. No se introducen colores de marca literales en componentes.
- El mapa es la superficie dominante. Se aplica progressive disclosure y se diseña desde la tarea, no desde el catálogo de capas.
- El frontend de v1 utiliza Vite y TypeScript sin framework, MapLibre GL JS y deck.gl. No se añaden frameworks, servicios, backend ni dependencias por razones estéticas.
- El visor único dispone de una barra compacta, controles de vista, menús desplegables y paneles contextuales. Las capacidades y capas se declaran de forma diferenciada; 2D/3D es una herramienta de vista.
- Las capacidades disponibles dependen del área y de la configuración real. La interfaz no debe insinuar herramientas, datos ni cobertura que no estén disponibles.
- Accesibilidad objetivo: WCAG 2.1 AA, foco visible, estados no dependientes solo del color y objetivos táctiles de al menos 44 × 44 CSS px.

Estas restricciones se apoyan en `DESIGN.md`, `docs/design/brand-brief.md`, `docs/design/geospatial-viewer-design.md`, `docs/specs/identidad-visual-global.md`, `docs/specs/visor-toolbar.md` y la especificación vigente del visor único.

### 2.2. Propuestas de esta especificación

- Mantener un catálogo semántico de iconos SVG de Qurtuba, independiente de las pantallas que los consumen.
- Describir las acciones mediante identificadores estables y metadatos de presentación y accesibilidad.
- Reutilizar patrones de barra compacta, menú desplegable y acción contextual según la tarea.
- Mostrar herramientas según la vista, capacidad, capa y selección realmente activas.
- Empezar por una auditoría y normalización de iconos del visor antes de ampliar el catálogo.

### 2.3. No decidido

- Si el catálogo SVG se mantendrá como módulos TypeScript, ficheros SVG independientes o una combinación. Se elegirá la opción más sencilla tras inspeccionar el uso y el empaquetado actuales.
- Si se necesita un registro genérico de comandos compartido entre aplicaciones. No se presupone que el registro actual de capacidades del visor deba generalizarse.
- Si se incorporará búsqueda de acciones. Solo se justificará cuando el número de comandos y las tareas reales lo requieran.
- Si se habilitarán preferencias de usuario o personalización de barras. No se incluye en el primer alcance.
- Si se adopta una cuadrícula de 24 × 24 como contrato definitivo. Es una base de diseño propuesta que debe probarse con los iconos actuales.

## 3. Aprendizajes de QGIS Ribbon

Se consideran transferibles estos patrones:

1. **Agrupación por tarea:** comandos relacionados se presentan juntos y con nombres comprensibles.
2. **Jerarquía de acciones:** las operaciones principales tienen más presencia que las secundarias o avanzadas.
3. **Menús bajo demanda:** las opciones de una familia se despliegan cuando el usuario las necesita.
4. **Contexto:** las acciones disponibles responden al objeto, capa, vista o modo de trabajo activo.
5. **Iconografía consistente:** los símbolos comparten reglas geométricas y de representación.
6. **Separación entre definición y presentación:** los comandos y sus metadatos no dependen de una posición concreta en una barra.

No se trasladan:

- La cinta de pestañas de escritorio como patrón general de Qurtuba.
- La densidad de comandos propia de un SIG profesional de escritorio.
- La personalización libre de la interfaz como requisito inicial.
- La dependencia de una biblioteca de iconos de terceros o la copia de los SVG de QGIS Ribbon/Kontur.
- Una correspondencia literal entre las pestañas de QGIS y las secciones de Qurtuba.

Qurtuba es una plataforma pública de consulta y exploración, no una réplica web de QGIS. Debe mostrar menos controles permanentes y contextualizar las herramientas.

## 4. Modelo conceptual

Se distinguen cuatro conceptos. No son necesariamente cuatro módulos de software.

| Concepto | Definición | Ejemplo |
|---|---|---|
| Acción | Operación concreta que puede ejecutar la interfaz | Activar medición de distancia |
| Grupo | Conjunto de acciones relacionadas por tarea | Mediciones |
| Superficie de presentación | Patrón que muestra acciones o grupos | Barra compacta o menú desplegable |
| Contexto | Estado que determina la disponibilidad | Vista 2D, capa LOD1 activa o edificio seleccionado |

Una acción debe tener un identificador estable y no depender de su etiqueta, icono o posición en el menú. Un grupo tampoco debe crear capacidades que no existan: solo organiza acciones disponibles.

### 4.1. Metadatos mínimos de una acción

Cuando se formalice una implementación, cada acción debería poder describirse con:

- `id`: identificador técnico estable.
- `label`: etiqueta visible, breve y en español.
- `accessibleName`: nombre accesible inequívoco cuando la etiqueta no baste.
- `icon`: identificador del catálogo, si procede.
- `description`: explicación breve opcional para ayuda o ficha.
- `availability`: condición de disponibilidad basada en el estado real de la aplicación.
- `group`: agrupación funcional opcional.
- `presentation`: patrón de presentación, sin convertirlo en parte de la identidad de la acción.
- `state`: estado de interacción aplicable (por ejemplo, seleccionado, expandido o deshabilitado).
- `shortcut`: atajo opcional, solo si está implementado y documentado.

No se exige introducir ahora un tipo genérico ni migrar los modelos existentes. En el visor se debe reutilizar el registro actual de capacidades, capas, menús y herramientas, ampliándolo solo si se demuestra una carencia concreta.

### 4.2. Disponibilidad y estados

La disponibilidad debe ser explícita y derivarse del estado funcional. No se debe inferir de la mera presencia de un botón.

Distinguir:

- **Disponible:** la acción se puede ejecutar en el contexto actual.
- **No disponible en este contexto:** la acción existe en la aplicación, pero no corresponde a la vista, capa o selección activa. Preferir ocultarla cuando no aporte explicación.
- **Deshabilitada temporalmente:** la acción es pertinente, pero falta una condición recuperable. Explicar el motivo.
- **En ejecución:** solo para operaciones que tengan duración perceptible y un estado real de progreso.
- **Activa/seleccionada:** la herramienta o modo está en uso.
- **Expandida:** el menú o panel asociado está abierto.

No presentar como disponible una acción planificada, experimental o sin datos suficientes.

## 5. Patrones de presentación

No se define una cinta Ribbon única. Se selecciona el patrón mínimo adecuado a cada tarea.

### 5.1. Barra compacta

Uso preferente en el visor para controles globales y acciones frecuentes.

- Una sola fila cuando el ancho lo permita.
- Agrupación visual discreta y separación por líneas o espacio.
- Etiqueta visible para acciones ambiguas; icono solo cuando su significado sea reconocible.
- El control 2D/3D conserva su identidad de selector de vista, no se mezcla semánticamente con herramientas de análisis.
- No se añaden pestañas horizontales que consuman superficie cartográfica.
- Los controles secundarios pasan a menús o paneles bajo demanda.

### 5.2. Menú desplegable por grupo

Adecuado cuando varias acciones comparten una intención, pero no necesitan permanecer todas visibles.

- El botón de grupo muestra icono y etiqueta.
- Usa el patrón disclosure: `aria-expanded` y `aria-controls`.
- El panel contiene solo acciones válidas para el contexto actual.
- Elegir una acción cierra el menú cuando la interacción lo permita y conserva visible el estado de la herramienta o sus resultados en el panel contextual correspondiente.
- `Escape` cierra el menú y devuelve el foco al control que lo abrió.
- Clic fuera puede cerrar el menú sin provocar pérdida de estado de la operación.

### 5.3. Acciones contextuales

Se muestran junto al panel o inspector que representa el objeto o ámbito activo, no como una segunda barra global.

Ejemplos de contexto futuro, sujetos a disponibilidad real:

| Contexto | Acciones potenciales |
|---|---|
| Vista 2D | Coordenadas y mediciones planimétricas disponibles |
| Vista 3D PNOA | Consulta de intersección disponible; no inferir altitud o datum |
| Capa LOD1 activa | Temáticas y resumen que ya soporte el visor |
| Barrio/ámbito seleccionado | Indicadores o comparaciones únicamente si existen datos y cálculo validados |
| Edificio seleccionado | Ficha y atributos realmente publicados |

La selección de un objeto no debe provocar que aparezca una colección indiscriminada de herramientas. Se priorizan las acciones directamente relacionadas con la tarea y se conserva la consulta de información como función principal.

### 5.4. Panel de herramientas configurables

Se reserva para operaciones con parámetros, filtros o resultados. No sustituye a la barra compacta ni se usa para comandos de un solo clic.

En escritorio puede ser lateral o contextual; en móvil puede adaptarse a un panel inferior. El modelo de estado debe ser coherente y los controles de expandir, contraer y cerrar deben estar disponibles sin depender de gestos.

### 5.5. Búsqueda de acciones

Queda fuera del piloto. Podrá evaluarse cuando exista un catálogo suficientemente amplio y evidencia de que los usuarios no encuentran las acciones por navegación. No se introduce búsqueda conversacional ni se promete interpretar lenguaje natural.

## 6. Sistema de iconografía

### 6.1. Principios

- Diseñar un lenguaje gráfico propio, sobrio y funcional, coherente con «archivo y estratos».
- Priorizar reconocimiento semántico y consistencia sobre detalle ornamental.
- Usar SVG vectorial, con trazos y proporciones consistentes.
- Mantener los iconos monocromos por defecto mediante `currentColor`; el color comunica estado a través de los tokens, no significado temático arbitrario.
- No codificar información solo mediante color.
- No incorporar logotipos, iconos de marca ajenos ni símbolos decorativos patrimoniales.
- No copiar el catálogo Kontur/QGIS Ribbon. Los iconos se diseñan o seleccionan con licencia compatible y procedencia registrada.

### 6.2. Geometría propuesta

Base de trabajo para prototipos:

- ViewBox de 24 × 24 unidades.
- Zona óptica coherente, sin exigir que todos los trazos ocupen el límite exterior.
- Trazo nominal de 1.7–2 unidades, con extremos y uniones redondeados cuando corresponda.
- Rellenos limitados a formas que mejoren la lectura; evitar mezclar estilos de relleno y contorno sin criterio.
- Alineación óptica y peso visual revisados a 16, 20 y 24 CSS px.

Estos valores son una convención inicial a validar con una muestra representativa. No constituyen aún un contrato cerrado para todos los iconos.

### 6.3. Tamaños y uso

| Contexto | Tamaño visual de referencia | Regla |
|---|---:|---|
| Barra compacta | 18–20 px | Etiqueta visible preferente |
| Menú | 18–20 px | Alineación común con el texto |
| Acción de panel | 16–18 px | No desplazar la jerarquía del contenido |
| Control táctil | 18–24 px | El objetivo interactivo completo mide al menos 44 × 44 px |
| Estado o dato | Según componente | No usar icono sin texto cuando el significado no sea inequívoco |

El tamaño del dibujo no equivale al área táctil del control.

### 6.4. Familias semánticas iniciales

El catálogo se organiza por familias para facilitar búsqueda y evitar duplicidades:

| Familia | Ejemplos de conceptos |
|---|---|
| Navegación | localizar, extensión, orientación, volver |
| Vista | 2D, 3D, mapa base, cámara |
| Capas y datos | capas, leyenda, tabla, metadatos, descarga |
| Selección | punto, rectángulo, polígono, limpiar selección |
| Medición | coordenada, distancia, longitud, superficie |
| Análisis | proximidad, intersección, estadísticas, comparación |
| Edificios y territorio | edificio, barrio, equipamiento, uso |
| Tiempo | fecha, intervalo, serie temporal |
| Resultados | gráfico, tabla, informe, exportación |
| Sistema | ayuda, información, configuración, cerrar |

La familia no impone que todas esas acciones existan. El catálogo inicial solo contendrá iconos que correspondan a acciones implementadas o a componentes generales ya presentes.

### 6.5. Identificadores y accesibilidad

- Usar identificadores semánticos, estables y en kebab-case (por ejemplo, `map-layers`, `measure-distance`).
- No utilizar el nombre de una biblioteca externa como identificador público.
- Los iconos decorativos dentro de un botón se ocultan a tecnologías de asistencia (`aria-hidden="true"`, `focusable="false"`).
- El botón conserva nombre accesible mediante texto visible o `aria-label`.
- Un icono aislado no puede ser el único nombre de una acción.
- Los estados activo, expandido y deshabilitado se expresan mediante atributos semánticos y texto cuando corresponda, además de la señal visual.
- El foco debe ser visible sobre fondos de interfaz y sobre el mapa.

### 6.6. Estados visuales

El catálogo define el dibujo, no un color fijo por estado. Los componentes aplican los tokens existentes:

- Normal: tinta o color secundario según jerarquía.
- Hover: superficie y señal de interacción conforme a los tokens.
- Foco: indicador de foco accesible y claramente visible.
- Activo/seleccionado: señal verde y atributo semántico apropiado (`aria-pressed` o equivalente).
- Deshabilitado: contraste suficiente para identificar el control y estado accesible; no depender solo de opacidad.
- Error/aviso: icono y texto con los tokens de estado existentes; nunca usar el burdeos de dominio como error.

No se crea una variante de color por familia temática ni un tema oscuro.

### 6.7. Procedencia y licencias

Cada recurso de terceros que se incorpore deberá registrar origen, licencia y atribución exigible. La licencia de QGIS Ribbon no se extiende automáticamente a los recursos de otros paquetes o catálogos que el repositorio pueda incluir.

La opción preferente es crear SVG propios tomando como referencia principios de consistencia. Si se reutiliza un recurso externo, se revisará su licencia individual y la compatibilidad con la distribución del proyecto antes de incorporarlo.

### 6.8. Convención adoptada en los controles del visor

Adoptada con el Issue [#304](https://github.com/sigdeletras/qurtuba-geohub/issues/304) ([especificación](../specs/iconografia-visor.md)). Concreta las propuestas de los apartados 6.2, 6.3 y 6.5 para los controles existentes; no aprueba el resto de este documento.

- Formato: módulo TypeScript `src/viewer-icons.ts`, con SVG propios en línea. `icono(id, clase)` devuelve el SVG y `IconoId` reúne los identificadores semánticos en kebab-case.
- Geometría: `viewBox` de 24 × 24, sin relleno, `stroke="currentColor"`, trazo de 2 y extremos y uniones redondeados.
- Accesibilidad: `aria-hidden="true"` y `focusable="false"`; el nombre accesible lo aporta el botón.
- Tamaño: lo fija la clase CSS, sin atributos `width` ni `height`. 18 px en barra, paneles y buscador; 16 px en filas del catálogo y tabla; 20 px en «Centrar».
- Un dibujo por concepto: `src/viewer-icons.test.ts` comprueba la convención, que no haya trazados repetidos y que los módulos del visor no definan SVG propios.

Excepciones, fuera del catálogo:

- el icono «Herramientas» del Gemelo urbano, propio de su composición;
- las formas y muestras de simbología, que son leyenda cartográfica (`viewBox` de 16);
- los glifos de texto «?» de la ayuda del buscador y «⌖» de sus sugerencias;
- los controles nativos de MapLibre;
- los iconos editoriales de las páginas que no son del visor.

## 7. Configuración y reutilización

### 7.1. Principio

Separar los datos de presentación de la composición visual, sin construir un motor de interfaz genérico.

- Las capacidades y herramientas siguen siendo declaradas en los modelos que ya las gobiernan.
- Los componentes de presentación reciben acciones válidas y estado derivado.
- El catálogo de iconos resuelve identificadores a SVG.
- Los menús y grupos no duplican las reglas de disponibilidad.
- Cada aplicación compone solo los patrones que necesita.

### 7.2. Límites

No se propone:

- Crear un framework de comandos o plugins.
- Introducir carga dinámica de módulos por nombre arbitrario.
- Permitir que una configuración externa ejecute código.
- Incorporar personalización persistente por usuario.
- Unificar a la fuerza el modelo de aplicaciones temáticas, dashboards y visor antes de conocer sus necesidades.
- Crear un registro de acciones paralelo al registro actual de capacidades y herramientas.

Una futura capa compartida deberá ser pequeña y tipada, con validación en tiempo de compilación o pruebas. La configuración no debe convertirse en una fuente de ejecución no controlada.

## 8. Aplicación piloto: visor geográfico

### 8.1. Alcance

La primera fase se limita a auditar y normalizar la iconografía y presentación de los controles ya existentes en el visor. No añade acciones ni cambia su disponibilidad o lógica.

Elementos a revisar:

- buscador y localización;
- selector 2D/3D;
- mapa base;
- menús de Mediciones y Capas;
- controles de Edificios y Resumen cuando corresponda;
- cierre de paneles y acciones auxiliares;
- iconos de herramientas y estados.

### 8.2. Resultado esperado

- Inventario de iconos actuales con identificador, ubicación, función y duplicidades.
- Muestra de iconos normalizados en tamaños de 16, 20 y 24 px.
- Convenciones documentadas para SVG inline o recurso estático.
- Mapeo entre iconos actuales e identificadores semánticos.
- Propuesta de ajustes de etiquetas y jerarquía, sin alterar el comportamiento.
- Evidencia visual en escritorio y móvil sobre mapas reales o capturas representativas.

### 8.3. Fuera del piloto

- Nuevas mediciones o análisis.
- Nuevas capas, fuentes de datos o áreas demostrativas.
- Cambios en selección, picking, cálculos, CRS, datum, precisión o estado de URL.
- Rediseño integral del panel Resumen o del gemelo urbano.
- Editor de barras, personalización o atajos nuevos.
- Búsqueda universal de acciones.
- Refactor transversal de todas las aplicaciones.

## 9. Responsive y accesibilidad

Criterios mínimos para cualquier implementación derivada:

1. Comprobar anchos de 320, 375, 768 y 1280 px, además de zoom al 200 %.
2. No producir desbordamiento horizontal de la página.
3. Mantener objetivos táctiles de al menos 44 × 44 CSS px.
4. Permitir operación completa por teclado; `Escape` cierra menús y paneles cuando corresponda.
5. Mantener orden de foco coherente con el orden visual y devolver el foco al disparador al cerrar un disclosure.
6. Exponer nombres accesibles y estados mediante HTML semántico y ARIA apropiado.
7. No atrapar el foco en menús desplegables simples.
8. Respetar contraste WCAG 2.1 AA: 4.5:1 para texto normal y 3:1 para componentes gráficos y foco.
9. No usar el color como único indicador de selección, disponibilidad o error.
10. Comprobar controles sobre ortofotografía PNOA clara y oscura y sobre el LOD1; el fondo blanco del tablero no basta.
11. Evitar que la barra o los menús oculten atribuciones, escala, navegación o elementos cartográficos relevantes.
12. En móvil, priorizar el acceso a la tarea y el mapa; no reproducir una barra de escritorio comprimida.

## 10. Fases de adopción propuestas

| Fase | Entrega | Dependencia / condición |
|---|---|---|
| 0. Inventario | Auditoría de controles e iconos del visor | Aprobación de esta dirección |
| 1. Catálogo base | Convención SVG e identificadores; primera familia de iconos | Inventario y revisión de licencias |
| 2. Piloto de visor | Normalización visual de controles existentes | Sin cambios funcionales |
| 3. Patrones compartidos | Componentes pequeños de botón, grupo y disclosure si se confirma duplicación real | Evidencia del piloto |
| 4. Gemelo urbano | Aplicación selectiva de acciones contextuales | Especificación propia del gemelo y datos/capacidades disponibles |
| 5. Aplicaciones temáticas | Reutilización de patrones según tarea | Cada aplicación define su experiencia |
| 6. Evaluación | Decidir si se necesita búsqueda o personalización | Evidencia de uso y complejidad real |

Cada fase de implementación tendrá su propio alcance, Issue, especificación de feature cuando corresponda, verificaciones y PR. La aprobación de este documento no autoriza automáticamente las fases posteriores.

## 11. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Convertir la interfaz en una cinta densa | Mantener barra compacta y progressive disclosure |
| Duplicar el registro de capacidades | Reutilizar los modelos actuales y derivar la presentación |
| Catálogo excesivo de iconos | Empezar por inventario y acciones existentes; evitar iconos sin uso |
| Significados ambiguos | Etiquetas visibles, nombres accesibles y pruebas con usuarios/tareas |
| Inconsistencia entre SVG | Convenciones geométricas y revisión visual por familia |
| Conflicto con la identidad | Tokens existentes; verde interactivo y burdeos solo de dominio |
| Dependencia o licencia inadecuada | Sin paquetes por defecto; registrar procedencia y licencia |
| Regresión en el visor | Separar cambios visuales de comportamiento y conservar tests |
| Controles que tapan el mapa | Límites de anchura, responsive y comprobación con cartografía real |
| Generalización prematura | Validar primero en visor; compartir solo lo que se repita |

## 12. Criterios de aceptación de esta especificación

1. Diferencia claramente iconografía, modelo de acciones y patrones de presentación.
2. Distingue restricciones vigentes, propuestas y cuestiones no decididas.
3. Explica qué patrones de QGIS Ribbon se aprovechan y cuáles se descartan.
4. Respeta la identidad «archivo y estratos» y los tokens actuales.
5. Reutiliza el modelo declarativo vigente del visor y evita proponer registros paralelos.
6. Define un piloto acotado al tratamiento de controles existentes, sin añadir funcionalidad.
7. Incluye requisitos verificables de responsive, teclado, contraste y nombres accesibles.
8. Identifica riesgos, exclusiones y fases que requieren aprobación independiente.
9. No introduce dependencias, servicios, frameworks, cambios de arquitectura ni modificaciones funcionales.

## 13. Referencias

### Documentación del proyecto

- [DESIGN.md](../../DESIGN.md)
- [Brief de identidad visual](../design/brand-brief.md)
- [Guía de diseño de interfaces geoespaciales web](../design/geospatial-viewer-design.md)
- [Especificación de identidad visual global](identidad-visual-global.md)
- [Especificación de la botonera del visor](visor-toolbar.md)
- [Especificación de navegación compacta](visor-navegacion-compacta.md)
- [Instrucciones para agentes](../../AGENTS.md)
- [Planificación y gestión de cambios](../development/change-planning.md)

### Referencia externa

- [QGIS Ribbon — repositorio](https://github.com/8snv5d5zcy-glitch/qgis-ribbon)

