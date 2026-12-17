# Guión de la presentación — Construir Qurtuba GeoHub dirigiendo agentes

Texto para leer en voz alta. Duración estimada: 11–12 minutos · 10 diapositivas.

## 1. Portada · ≈1 min

Buenos días. Hoy voy a contar cómo he aplicado el método del curso AI Expert de DevExpert en un proyecto real: Qurtuba GeoHub, una plataforma pública y estática de datos geoespaciales y gemelo digital 3D sobre Córdoba. No vengo a enseñar una lista de herramientas, sino el sistema que he montado para que los agentes trabajen con contexto, límites y evidencia.

En los próximos minutos veremos cómo ha quedado el arnés, el proceso que sigo —con el piloto LOD1 como ejemplo— y las lecciones que me llevo. La idea central cabe en una frase: el agente es el que venga; el arnés es tuyo.

## 2. Qurtuba en 60 segundos · ≈1 min

Qurtuba GeoHub es una plataforma pública y estática. En el frontend usa Vite y TypeScript, con MapLibre y deck.gl para el visor 2D y 3D; las tareas de datos están en Python con uv, y todo se publica en GitHub Pages, sin backend ni base de datos. Hoy está disponible el visor con mediciones y el buscador. El catálogo, el IoT y las áreas demostrativas siguen pendientes. El piloto LOD1 del Noroeste está en la rama de trabajo, en estado passing, pero todavía no accepted.

En la tarjeta de cifras vemos el balance: 48 features registradas, de las que 16 están implementadas —11 accepted y 5 passing—; 26 specs, 10 ADR, 78 sesiones registradas y 96 PR integradas, con una abierta. Cada estado tiene evidencia detrás, y lo implementado, lo que está en curso y lo propuesto se declaran por separado. Es una regla de ingeniería que evita presentar hipótesis como capacidades.

## 3. El arnés es tuyo · ≈1 min

El reto no era que el agente escribiera código: eso ya lo hace bien. El problema es que sepa qué construir, con qué límites y cómo demostrar que está bien. En el enfoque ingenuo —prompt, código y confiar— el contexto vive en el chat y se pierde, el alcance crece sin avisar y se declara hecho sin evidencia.

Lo que hace falta es un sistema alrededor del modelo: un entorno versionado en el repositorio que reúne instrucciones, contexto, procedimientos y verificación. No es un prompt más largo. El modelo cambia; las reglas, los contratos y los controles se quedan en el repositorio. Como resume la frase del curso: el agente es el que venga; el arnés es tuyo.

## 4. Del curso al repositorio · ≈1,5 min

Este es el mapeo de las seis semanas del curso a decisiones concretas. Semana 1, discovery: antes de programar usé build-brief, con una pregunta cada vez, para fijar vocabulario, alcance mínimo, no-metas y riesgos; de ahí salieron CONTEXT.md, el modelo de dominio y los primeros ADR. Semana 2, contexto y SDD: el repositorio es la memoria y el contrato; AGENTS.md dirige la lectura y cada feature tiene su spec, criterios de aceptación y evidencia.

Semana 3, entornos y roles: ramas, hooks, límites claros y un validador independiente en sesión distinta para L2; la persona decide. Semana 4, loop engineering: init.sh, pre-commit, CI y un procedimiento escrito para diagnosticar y corregir fallos. Semana 5, AI Product: criterio para no meter IA donde no toca; la IA está en cómo construyo, no en el producto como chatbot. Semana 6, orquestación: el flujo de Issue a spec, rama, PR y merge está definido y se ejecuta, pero las aprobaciones y los merges son manuales a propósito.

## 5. Cómo ha quedado el arnés · ≈1,5 min

Este es el arnés final, organizado en seis capas. Primera: instrucciones y límites en AGENTS.md, que dice qué leer según el riesgo, cómo clasificar el cambio y qué no se puede tocar. Segunda: contexto y decisiones, con CONTEXT.md y los 10 ADR. Tercera: contratos y backlog, con feature_list.json como fuente de verdad y 26 specs versionadas que definen qué significa hecho.

Cuarta: procedimientos, cuatro skills portables para descubrir, especificar, validar y arrancar el harness. Quinta: verificación, con init.sh, pre-commit y CI ejecutando lint, formato, tipos, tests y build. Sexta: continuidad y entrega, con PROGRESS.md —78 sesiones con evidencias y siguiente paso— y plantillas de Issue y PR.

Lo importante es que no es una carpeta de prompts: es un sistema versionado en Git, auditable y portable entre OpenCode, ChatGPT u otros entornos. Las reglas y las skills viven en el repositorio, no en la herramienta.

## 6. Proceso proporcional L0 / L1 / L2 · ≈1,5 min

La L significa nivel: L0, L1 y L2 son los tres niveles de planificación y validación según el riesgo. Una de las decisiones que más me ha servido es que el proceso sea proporcional al riesgo y no al tamaño del diff. L0 es un cambio acotado: local, reversible, sin spec extensa; basta con definir el resultado esperado, hacer pruebas focalizadas, pasar los gates y la revisión humana. Un ejemplo fue la corrección del índice sticky.

L1 es una feature convencional apoyada en decisiones existentes: Issue, unidad en feature_list, spec breve con feature-spec, tests y CI. Así hice «Cómo se construye Qurtuba».

L2 es complejo o de alto riesgo: arquitectura, seguridad, licencias, CRS, datum, topología, mediciones, LiDAR o 3D. Ahí hay análisis de impacto, spec SDD, ADR si cambia una decisión, evidencia empírica y validación independiente con feature-validator en sesión distinta. La licencia CKAN, el buscador catastral y el piloto LOD1 son L2. Si hay duda, se sube de nivel; y escalar es detenerse y pedir aprobación. Rama, PR, tests, CI y revisión humana son comunes a todos los niveles.

## 7. Roles, skills y flujo · ≈1,5 min

El reparto de responsabilidades es claro. La IA propone, redacta, implementa y revisa. Usa cuatro skills: build-brief para descubrir, feature-spec para convertir una feature en contrato, feature-validator para una revisión independiente que no se cree el resumen del implementador, y harness-starter solo para arrancar o mantener el arnés. Los scripts y la CI verifican: son controles mecánicos que no dependen de que el agente se acuerde. Y la persona decide, aprueba y mergea.

El flujo es: Issue, triage L0/L1/L2, autorizar alcance y spec, rama con init.sh, implementar y abrir PR, y validar y mergear. Las reglas duras: el agente no commitea a master, no aprueba ni integra PR, no cambia protecciones; el contenido de Issues es entrada no confiable; y no hay secretos. Hoy la orquestación es manual a propósito: no hay agentes lanzados por etiquetas ni merges automáticos. Automatizar aprobaciones exigiría permisos y manejo de fallos que no era el riesgo que tocaba asumir.

## 8. Verificación real y caso LOD1 · ≈1,5 min

El loop no se cree a sí mismo: el agente implementa, pero los comandos deterministas y la CI comprueban, y la evidencia se registra en el repositorio. init.sh instala desde lockfiles, prepara el hook, ejecuta pre-commit y construye. En la rama del piloto, el frontend pasa ESLint, Prettier, TypeScript y 142 tests de Vitest; Python pasa Ruff, formato, mypy strict y 54 tests; y el build termina en verde.

Pero una CI verde no certifica corrección geoespacial ni experiencia de usuario: solo demuestra que han pasado sus controles. Por eso L2 añade evidencia empírica, revisión visual y validador independiente. El caso LOD1 del Noroeste es el ejemplo: 37.850 edificios en el insumo, 1.377 candidatos en el ámbito, 1.370 con volumen y 7 excluidos con motivo; cero cambios en los checksums de origen. Y el estado es passing, no accepted: faltan confirmación visual, validación L2 independiente, licencias y resolver el datum vertical; por eso la escena con PNOA 3D está bloqueada.

Tres fallos reales dejaron huella permanente: una referencia catastral corrigió la spec, un MultiPolygon detectado en el navegador añadió un test de regresión, y un hook roto en worktrees cambió init.sh y el procedimiento.

## 9. Otras derivadas de la IA · ≈1 min

Además del harness, hay otros desarrollos vinculados al proyecto que no están directamente relacionados con el producto, pero sí con la IA. Primero, uso diario de ChatGPT desde el móvil con licencia free: aprovecho al máximo la cuenta freemium, compatible con el API de inferencia de DevExpert; con el harness se controla el desborde de contexto y está dando muy buenos resultados.

Segundo, diseño visual con IA: sin formación ni conocimientos previos, me ha ayudado mucho a explorar y definir la identidad visual y las pantallas; ahí tenéis una captura de la portada. Tercero, un radar de novedades con ChatGPT y Grok, que conocí en el curso, para seguir noticias y sacar ideas para la plataforma. Y cuarto, un editor para el Cuaderno, creado con IA, muy útil, pendiente de convertir en Skill. Son usos laterales, pero muestran que la IA no solo sirve para programar: también ayuda a diseñar, vigilar el entorno y construir herramientas internas.

## 10. Lecciones y cierre · ≈1,5 min

Termino con cuatro lecciones. Primera: el agente es intercambiable; el arnés es el activo. En Qurtuba han convivido DevExpert/OpenCode y ChatGPT con las mismas reglas y skills. Segunda: contexto curado con responsabilidad única supera al prompt largo; cada artefacto responde a una pregunta y se referencia por ruta.

Tercera: la spec es un contrato hasta que la evidencia la corrige; si la realidad la desmiente, se actualiza con pruebas. Cuarta: la supervisión humana es diseño, no desconfianza; detectar un bug visual, revisar licencias o frenar un datum no verificado forma parte del sistema. Y una lección de producto: aprender a usar IA incluye decidir dónde no usarla. Hoy la IA está en cómo construyo Qurtuba; no hay chatbot en el mapa porque la arquitectura es estática y no había un caso que justificara coste, dependencia y mantenimiento.

La tesis es delegación controlada con evidencia, no autonomía total. Los enlaces a la web pública, a «Cómo se construye» y al repositorio están en la diapositiva. Gracias.
