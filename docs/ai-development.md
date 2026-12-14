# Desarrollo agéntico e IA en Qurtuba

Estado: metodología de desarrollo vigente y marco de experimentación profesional.

## Propósito

Qurtuba GeoHub se construye mediante **ingeniería de software agéntica**. Los agentes y asistentes de programación participan en distintas fases del ciclo de vida del software —análisis, especificación, implementación, pruebas y documentación— bajo la dirección y supervisión del mantenedor.

Este enfoque es la metodología efectiva de construcción del proyecto, no una funcionalidad experimental de la plataforma. Se apoya en un proceso SDD, un harness contextualizado, validaciones técnicas y revisión humana. La experiencia obtenida permite evaluar las capacidades y limitaciones de estas herramientas en un desarrollo geoespacial, así como su impacto en la productividad, la calidad y el coste.

La metodología no equivale a desarrollo autónomo: las decisiones de alcance, autorización, aceptación e integración siguen bajo responsabilidad humana. El inicio de la implementación no se dispara automáticamente desde los Issues.

Esta estrategia no implica que un proveedor, modelo o herramienta concreta sea obligatorio o exclusivo. La explicación editorial del proceso se recoge en [Cómo se construye Qurtuba](specs/como-se-construye-qurtuba.md).

## Herramientas y modelo de contratación

### Herramientas previstas

Se contempla el uso combinado de proveedores y entornos de IA, entre ellos:

- ChatGPT.
- Claude CLI.
- GitHub Copilot.
- Otros agentes, modelos o herramientas que puedan resultar útiles y se incorporen posteriormente.

La selección de herramienta podrá variar según la tarea: análisis y planificación, trabajo sobre el repositorio, programación, revisión, pruebas o documentación.

### Situación inicial

- Se utilizarán inicialmente las modalidades y suscripciones gratuitas disponibles de los proveedores.
- No se establece un presupuesto inicial para contratar servicios de IA.
- Cuando las necesidades, limitaciones o resultados del proyecto lo justifiquen, se podrá pasar a modalidades de pago.
- La primera posibilidad contemplada es contratar una suscripción de pago de Claude.

La contratación no es automática: deberá responder a una necesidad identificada y valorarse según sus prestaciones, límites, coste y aportación al proyecto. La situación de planes y suscripciones se actualizará cuando cambie.

## Ámbitos de experimentación

Se explorará y documentará el uso de IA en las siguientes actividades:

1. **Análisis y descubrimiento:** comprensión del dominio, investigación de fuentes geoespaciales, identificación de requisitos y riesgos.
2. **Diseño y arquitectura:** propuestas técnicas, evaluación de alternativas, elaboración y revisión de ADR.
3. **Especificación (SDD):** descomposición de funcionalidades, redacción de especificaciones y criterios de aceptación.
4. **Desarrollo:** generación y modificación de código, integración de librerías y automatización de procesos.
5. **Datos geoespaciales:** exploración de formatos, diseño de pipelines, consultas espaciales, transformaciones y validaciones SIG.
6. **Pruebas y calidad:** generación de tests, análisis estático, revisión de cambios y diagnóstico de errores.
7. **Documentación:** mantenimiento de README, guías, especificaciones, ADR y registro de progreso.
8. **Operación y mantenimiento:** diagnóstico de incidencias, actualización de dependencias y mejora de automatizaciones.

Estos ámbitos son líneas de experimentación, no afirmaciones de que las herramientas ya hayan demostrado resolver esas tareas satisfactoriamente.

## Evaluación y registro de experiencias

Cuando una experiencia aporte información útil para futuras decisiones, se documentará indicando, en la medida de lo posible:

- Fecha y objetivo de la prueba.
- Herramienta, proveedor y modelo utilizados, si se conoce.
- Modalidad o tipo de acceso (gratuito o de pago).
- Tarea y contexto proporcionados al agente.
- Resultado obtenido y trabajo humano necesario para validarlo o corregirlo.
- Calidad técnica: corrección, mantenibilidad, seguridad y adecuación a la arquitectura.
- Limitaciones, errores o riesgos observados.
- Tiempo invertido y coste, cuando puedan estimarse.
- Conclusión: utilidad, condiciones de uso y posibles alternativas.

Se priorizarán evidencias reproducibles y ejemplos concretos frente a valoraciones generales sobre las capacidades de un proveedor. No será necesario registrar cada interacción rutinaria; sí los experimentos, decisiones y aprendizajes que puedan orientar el desarrollo futuro.

## Supervisión y responsabilidades

La IA puede proponer, generar y revisar trabajo, pero la responsabilidad sobre el producto y sus decisiones sigue siendo del mantenedor.

- Revisar los cambios generados antes de aceptarlos.
- Ejecutar las verificaciones técnicas y los tests pertinentes.
- Contrastar fuentes, licencias, resultados SIG y afirmaciones técnicas.
- No aceptar como implementado aquello que solo haya sido propuesto por un agente.
- No permitir que un agente integre cambios en `master` ni eluda el flujo de Pull Request.
- No proporcionar secretos, credenciales ni datos sensibles a herramientas de IA.
- Revisar las condiciones de privacidad, retención y uso de datos de cada proveedor antes de compartir información que no sea pública.

Los agentes deben respetar las instrucciones de [AGENTS.md](../AGENTS.md), las especificaciones de cada funcionalidad y las decisiones aceptadas en los ADR.

## Evolución de esta estrategia

Esta documentación es deliberadamente evolutiva. Se revisará cuando:

- Se incorporen nuevos proveedores o agentes.
- Se pase de planes gratuitos a servicios de pago.
- Se establezca un presupuesto o criterio de selección de herramientas.
- Los experimentos aporten evidencias que aconsejen cambiar el flujo de trabajo.
- Se identifiquen riesgos o requisitos nuevos de seguridad, privacidad o propiedad intelectual.

Los cambios relevantes en la estrategia y sus implicaciones se documentarán en este archivo y, cuando constituyan decisiones arquitectónicas o de alcance duraderas, mediante el mecanismo de decisión correspondiente.

## Gestión del ciclo de desarrollo mediante GitHub Issues

GitHub Issues es el punto de entrada para registrar necesidades, incidencias y trabajo técnico. El procedimiento operativo, incluida la clasificación proporcional L0/L1/L2, se define en [docs/development/github-issue-workflow.md](development/github-issue-workflow.md). Esa guía es la referencia única para el triage, la selección de skills, la especificación, la autorización, la validación y el cierre; evita mantener aquí una segunda versión del flujo.

La clasificación de cambios se rige por [docs/development/change-planning.md](development/change-planning.md). `feature_list.json` conserva la fuente de verdad del backlog y del estado de las features, mientras que `PROGRESS.md` registra continuidad y evidencias.

Los principios generales de supervisión siguen vigentes: las entradas de Issues son no confiables, los agentes no reciben secretos ni permisos para aprobar o integrar PR, y toda integración requiere revisión humana. La existencia de formularios o documentación no implica automatizaciones activas.
