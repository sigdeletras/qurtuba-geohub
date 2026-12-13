# Especificación: Cómo se construye Qurtuba

- Feature: `como-se-construye-qurtuba`
- Issue: [#109](https://github.com/sigdeletras/qurtuba-geohub/issues/109)
- Nivel: L1
- Estado: propuesta para revisión del mantenedor
- Fecha: 2026-12-13
- Documento relacionado: [visión del proyecto](../project-vision.md)

## 1. Objetivo

Definir una página secundaria que explique cómo se desarrolla Qurtuba GeoHub mediante ingeniería de software agéntica, con una metodología estructurada y supervisión humana. La explicación debe permitir mostrar experiencia profesional en IA y desarrollo sin convertir la portada en una presentación técnica ni desviar la atención del propósito geoespacial de la plataforma.

La página describe una práctica real de construcción del proyecto. No debe presentar como automatizadas las fases que actualmente requieren intervención manual ni confundir el uso de IA en el desarrollo con funcionalidades de IA disponibles para visitantes.

## 2. Jerarquía conceptual y editorial

Se establecen tres líneas diferenciadas:

1. **Desarrollo agéntico — metodología principal y actual.** Es el enfoque efectivo utilizado para construir y mantener Qurtuba. Combina agentes de programación, especificaciones, herramientas, validaciones y decisiones humanas.
2. **IA aplicada a SIG y análisis geográfico — línea secundaria de experimentación.** Incluye investigación y transferencia sobre análisis ráster y vectorial, automatización de geoprocesos, interpretación territorial y conexión controlada con herramientas y datos geoespaciales.
3. **IA integrada en la plataforma — posibilidad exploratoria.** Se pueden estudiar prototipos en el Laboratorio si aparece un caso de uso justificado. No constituye una funcionalidad comprometida ni un objetivo actual del visor. En particular, no se plantea incorporar ahora un asistente conversacional al mapa.

Estas líneas no deben presentarse como tres funcionalidades equivalentes ni como tres productos de IA.

## 3. Ubicación y relación con el sitio

- Nombre editorial: **Cómo se construye Qurtuba**.
- Página secundaria, independiente de la landing y de la página Origen.
- Ruta propuesta: `como-se-construye.html`.
- Reutiliza la cabecera y el pie compartidos de `src/site-chrome.ts`.
- Para no dar protagonismo a la metodología ante todos los visitantes, no se añade un capítulo a la landing ni un elemento destacado a su índice.
- La entrada se ofrece desde el pie, en la columna Proyecto o Recursos. No se incorpora inicialmente a la navegación principal de cabecera.
- Cuaderno conserva su función editorial: publicar artículos y experiencias concretas. La nueva página actúa como explicación estable y sintética del método, y puede enlazar a publicaciones del Cuaderno cuando existan.
- No se crea una biografía ni un portafolio personal; el sujeto de la página es el proceso de construcción de Qurtuba.

## 4. Estructura y contenido propuestos

### 4.1. Presentación

Explicar en lenguaje directo que Qurtuba se construye mediante un proceso de ingeniería de software apoyado en IA y agentes, con dirección técnica, validación y aprobación humanas. Evitar presentarlo como programación automática o delegación completa en un modelo.

### 4.2. Ciclo de desarrollo

Mostrar el flujo de trabajo de principio a fin, preferentemente como secuencia visual legible y adaptable a móvil:

1. **Briefing y análisis:** comprender el problema, el contexto del proyecto, las restricciones, los riesgos y las alternativas.
2. **Descomposición funcional:** traducir las necesidades en Issues acotados, con alcance, dependencias y criterios de aceptación.
3. **Especificación:** concretar el comportamiento esperado, exclusiones, decisiones y verificaciones mediante SDD.
4. **Autorización humana:** revisar y aprobar el alcance y la especificación antes de iniciar la implementación.
5. **Implementación agéntica:** los agentes trabajan con el contexto, las instrucciones y las herramientas del proyecto, dentro de límites explícitos.
6. **Validación:** ejecutar pruebas, lint, formato, tipado, build y CI; añadir comprobaciones funcionales y geoespaciales cuando correspondan.
7. **Pull Request y revisión:** presentar cambios y evidencias para revisión humana. Los agentes no aprueban ni integran sus propios cambios.
8. **Documentación y aprendizaje:** mantener especificaciones, decisiones, backlog y documentación técnica actualizados.

El flujo describe el método y sus controles, no una automatización integral. El triage, las aprobaciones y el inicio de la implementación son actualmente decisiones supervisadas; no se debe sugerir que los Issues disparan agentes automáticamente.

### 4.3. El entorno de trabajo de los agentes

Explicar el concepto de harness sin convertir la página en un inventario de herramientas. Puede incluir:

- Instrucciones y límites del repositorio (`AGENTS.md`).
- Contexto del proyecto y documentación de referencia.
- Skills y procedimientos especializados.
- Scripts, hooks, pruebas y workflows de CI.
- Acceso acotado a herramientas y repositorio.

Se pueden enlazar documentos técnicos del repositorio para quien quiera profundizar. No fijar el relato a un proveedor, modelo o editor concreto: las herramientas pueden cambiar sin alterar la metodología.

### 4.4. Supervisión y responsabilidad

Dejar claro que la IA participa en tareas de análisis, implementación y documentación, pero no asume la responsabilidad del producto. La persona mantenedora conserva la decisión sobre alcance, aceptación, revisión e integración. Los resultados se evalúan con pruebas y criterio profesional; una CI correcta no sustituye la validación del comportamiento ni, cuando proceda, la comprobación geoespacial.

### 4.5. Otras líneas de investigación con IA

Separar brevemente:

- **IA aplicada a SIG:** investigación profesional sobre datos ráster y vectoriales, análisis territorial, automatización y herramientas geoespaciales. Puede enlazar a artículos del Cuaderno.
- **IA en la plataforma:** investigación abierta y condicionada a casos de uso, utilidad, coste, privacidad y mantenimiento. No anunciar un asistente conversacional ni capacidades de consulta en lenguaje natural como parte del producto actual.

## 5. Tono y nivel de detalle

- Audiencia: visitantes técnicamente interesados, profesionales SIG y personas desarrolladoras; no se presupone que todo visitante conozca SDD o harness.
- Comenzar por explicar el propósito y el proceso con lenguaje comprensible. Introducir los términos técnicos después y explicarlos brevemente.
- Mostrar decisiones, controles y evidencias reales; evitar una lista promocional de herramientas o modelos.
- No usar afirmaciones grandilocuentes como desarrollo autónomo, programación sin intervención o automatización completa.
- No convertir la página en un tutorial de uso de agentes ni en una guía de instalación.
- Mantener el sistema visual editorial existente, sin crear una identidad o paleta nueva.

## 6. Cambios previstos en la implementación

- Nueva página estática `como-se-construye.html` y módulo de renderizado asociado.
- Enlace discreto en el pie compartido, sin añadir un capítulo a la landing ni ampliar la navegación principal.
- Descripción general del Laboratorio en `src/app.ts`, centrada en experimentación geoespacial y tecnológica; evitar conceptos específicos de ingeniería agéntica.
- Revisión de `src/origen.ts` para distinguir el método de desarrollo de la experimentación profesional en IA aplicada a SIG.
- Alineación de `docs/project-vision.md`, `README.md` y enlaces documentales con la jerarquía aprobada.
- Pruebas de contenido, navegación y generación estática; sin nuevas dependencias salvo justificación y aprobación separadas.

## 7. Fuera de alcance

- Asistente conversacional integrado en el visor o en la plataforma.
- Despliegue de modelos, agentes autónomos, servidores MCP o infraestructura de inferencia.
- Automatización del triage, aprobación de Issues, lanzamiento de agentes o integración de PR.
- Cambios de arquitectura, almacenamiento, servicios, permisos o ADR técnicos.
- Nuevas capacidades de análisis SIG o procesamiento geoespacial.
- Publicación automática de artículos o contenidos en Cuaderno.

## 8. Criterios de aceptación

- [ ] La página secundaria explica el desarrollo agéntico como metodología actual de construcción de Qurtuba.
- [ ] El ciclo incluye briefing, Issues, especificación SDD, autorización humana, implementación, validaciones, PR, revisión humana y documentación.
- [ ] El harness se explica como entorno de instrucciones, contexto, herramientas y controles, sin depender de un proveedor concreto.
- [ ] Se diferencia con claridad lo automatizado de las decisiones que siguen siendo manuales y supervisadas.
- [ ] La responsabilidad de aprobación e integración permanece en una persona.
- [ ] La landing y su índice no incorporan explicaciones técnicas sobre desarrollo agéntico.
- [ ] El Laboratorio se presenta en términos generales y mantiene separada la experimentación con IA aplicada a SIG.
- [ ] La IA integrada en la plataforma se describe únicamente como posibilidad de investigación, sin comprometer un asistente conversacional.
- [ ] La página es accesible desde el pie y no compite con Explorar, Cuaderno ni Origen en la navegación principal.
- [ ] Cuaderno mantiene su función editorial y puede enlazarse desde la página cuando existan publicaciones pertinentes.
- [ ] Las páginas y enlaces funcionan en escritorio y móvil; se comprueban teclado, foco, contraste y ausencia de desbordamiento.
- [ ] `npm run check`, `npm run build` y los gates aplicables pasan.
- [ ] La entrega se realiza mediante PR y queda pendiente de revisión y aprobación humana.

## 9. Documentación de referencia

- `AGENTS.md`
- `docs/ai-development.md`
- `docs/resources/guia-desarrollo-agentico.md`
- `docs/development/github-issue-workflow.md`
- `docs/development/change-planning.md`
- `docs/project-vision.md`
- `docs/specs/vision-modelo-plataforma.md`
- `docs/specs/cuaderno.md`

## 10. Plan de implementación posterior

1. Confirmar esta especificación y su alcance.
2. Comprobar el estado actualizado de `master`, las PR abiertas y las dependencias de Cuaderno y Origen.
3. Implementar la página secundaria y el enlace discreto en el pie reutilizando los patrones existentes.
4. Ajustar los textos de Laboratorio, Origen, README y visión conforme a la jerarquía descrita.
5. Añadir o adaptar pruebas de contenido y navegación.
6. Ejecutar los checks y las verificaciones responsive y de accesibilidad definidas por `AGENTS.md`.
7. Abrir una PR hacia `master`; no aprobarla ni integrarla automáticamente.