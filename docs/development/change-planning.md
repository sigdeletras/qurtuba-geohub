# Planificación y gestión de cambios

> **Estado: guía aprobada.**  
> La clasificación L0/L1/L2 es la referencia normativa para planificar cambios. Su aplicación operativa se concreta en `AGENTS.md` y en [el flujo de GitHub Issues y SDD](github-issue-workflow.md). No modifica los ADR ni autoriza por sí sola cambios fuera del alcance aprobado.

## 1. Objetivo

Clasificar cada cambio de Qurtuba Geohub según su alcance, incertidumbre y riesgo para aplicar el proceso mínimo suficiente, reducir trabajo repetitivo y evitar consumo de contexto y tokens que no aporte calidad.

La clasificación determina **cómo planificar, implementar y validar** un cambio. No sustituye a GitHub Issues, `feature_list.json`, las especificaciones, los ADR, las Pull Requests ni la aprobación humana.

Principios:

- El proceso debe ser proporcional al riesgo, no al tamaño aparente del diff.
- La automatización mecánica (lint, formato, tipos, tests, build y validaciones deterministas) debe ejecutarse mediante scripts y CI, no mediante razonamiento repetido de un agente.
- La IA no debe releer ni resumir documentación que no sea pertinente para el cambio.
- Los controles de calidad y las restricciones de arquitectura se mantienen.
- Si hay dudas entre dos niveles, se aplica provisionalmente el nivel superior.
- La clasificación puede elevarse durante el trabajo si aparecen riesgos o dependencias no identificados.

## 2. Niveles de cambio

### L0 — Cambio acotado

Para correcciones o ajustes de alcance pequeño, con solución conocida y riesgo bajo.

**Ejemplos**

- Corrección de texto, etiqueta, estilo o espaciado.
- Ajuste visual localizado sin alterar interacción ni responsive de forma significativa.
- Corrección de un bug aislado cuya causa está identificada.
- Actualización menor de documentación que no cambie una decisión o procedimiento.
- Refactorización interna pequeña, sin cambio de contrato ni comportamiento.

**Condiciones acumulativas**

- No cambia arquitectura, modelo de datos, contratos públicos ni dependencias.
- No introduce una capacidad nueva ni altera criterios funcionales relevantes.
- No afecta a cálculos, transformaciones o calidad de datos geoespaciales.
- El impacto puede delimitarse y verificarse con pruebas existentes o una comprobación focalizada.
- La reversión es sencilla y localizada.

**Plan y controles propuestos**

1. Registrar el cambio en un Issue, salvo corrección documental trivial que pueda trazarse en la PR.
2. Describir resultado esperado, alcance y criterio de comprobación en el Issue.
3. Inspeccionar solo los archivos y pruebas afectados.
4. Implementar en una rama específica.
5. Ejecutar pruebas focalizadas y los gates automáticos del repositorio.
6. Preparar PR con resumen, evidencia y posibles efectos secundarios.
7. Revisión y merge exclusivamente humanos.

No se propone ejecutar `build-brief`, una especificación extensa ni una validación independiente con `feature-validator` por defecto. La exención de especificación versionada individual para L0 se aplica conforme a `AGENTS.md` y al procedimiento SDD.

### L1 — Feature convencional

Para funcionalidades nuevas o evoluciones con alcance claro, impacto acotado y sin decisiones arquitectónicas relevantes.

**Ejemplos**

- Añadir un filtro o control nuevo sobre un componente existente.
- Incorporar una propiedad o campo a una vista, manteniendo el modelo y los contratos actuales.
- Añadir una capa a un visor usando fuentes y patrones ya aprobados.
- Ampliar una operación de interfaz con reglas conocidas.
- Añadir una tarea de procesamiento que utiliza componentes y contratos existentes, sin alterar la arquitectura.

**Criterios**

- Requiere definir comportamiento, estados, errores y criterios de aceptación.
- Puede apoyarse en decisiones y patrones ya aprobados.
- Las dependencias y el impacto están identificados.
- No requiere una investigación técnica o geoespacial de alto riesgo.

**Plan y controles propuestos**

1. Issue y triage.
2. Análisis focalizado de requisitos, dependencias y ADR relacionados.
3. Una especificación breve y versionada para una unidad implementable.
4. Revisión y aprobación humana del alcance (en el [modo autónomo](autonomous-mode.md), mediante el Issue aprobado).
5. Implementación en rama y pruebas asociadas.
6. CI y comprobaciones manuales proporcionales (incluida revisión responsive/accesibilidad cuando afecte a interfaz).
7. PR y revisión humana.

Usar `feature-spec` para preparar el contrato de la feature. `build-brief` no es necesario si el objetivo y el comportamiento están claros. La validación independiente se reserva para riesgos concretos o cuando la exijan las reglas vigentes; no se elimina ningún control obligatorio.

### L2 — Cambio complejo o de alto riesgo

Para cambios con incertidumbre significativa, impacto transversal o riesgo elevado para la arquitectura, los datos, la seguridad o la corrección geoespacial.

**Ejemplos**

- Cambios de arquitectura, nuevas dependencias estructurales o nuevos servicios.
- Cambios en el modelo de dominio, contratos de datos o pipeline de publicación.
- Integraciones externas, autenticación, autorización, secretos o tratamiento de datos sensibles.
- Nuevos motores cartográficos, servicios OGC o cambios en la estrategia de almacenamiento.
- Transformaciones CRS, datum horizontal/vertical, topología, geocodificación o análisis espacial.
- Mediciones 3D, interpretación de mallas, LiDAR, LOD o cálculos de precisión.
- Cambios de licencias, procedencia, redistribución o automatización de publicación.
- Refactorizaciones transversales con riesgo de regresión elevado.

**Plan y controles propuestos**

1. Issue y triage con identificación explícita de riesgos.
2. Descubrimiento mediante `build-brief` cuando existan ambigüedades relevantes de producto o dominio.
3. Investigación técnica y geoespacial; consulta de ADR y documentación relacionada.
4. Descomposición en features pequeñas, con dependencias explícitas.
5. Especificación SDD por cada unidad implementable.
6. ADR nuevo o revisión formal si se necesita cambiar una decisión aceptada.
7. Aprobación humana del alcance, las especificaciones y las decisiones.
8. Implementación por etapas en ramas/PR acotadas.
9. Tests unitarios, integración y pruebas empíricas con datos/servicios reales cuando proceda.
10. Validación independiente mediante `feature-validator` en una sesión distinta de la implementación.
11. Revisión humana del diff, resultados, limitaciones y riesgos antes del merge.

En cambios geoespaciales, la validación debe considerar, según proceda: CRS, unidades, datum, precisión, escala, resolución, cobertura, topología, geometrías inválidas, procedencia, licencia y contraste con referencias independientes. Una CI verde no demuestra por sí sola la validez cartográfica o analítica.

## 3. Matriz de decisión

| Pregunta | Si la respuesta es sí | Nivel mínimo |
|---|---|---|
| ¿Cambia arquitectura, ADR, modelo de dominio o contrato compartido? | Requiere análisis de impacto y decisión documentada. | L2 |
| ¿Afecta a CRS, datum, precisión, topología, mediciones, LiDAR/3D o calidad de datos? | Requiere método explícito y evidencia geoespacial. | L2 |
| ¿Afecta a seguridad, permisos, secretos, licencias o redistribución? | Requiere evaluación específica del riesgo. | L2 |
| ¿Introduce una funcionalidad nueva o cambia un flujo de usuario? | Requiere especificar comportamiento y aceptación. | L1 |
| ¿La solución es conocida, localizada, reversible y de bajo riesgo? | Puede tramitarse como ajuste acotado. | L0 |
| ¿Hay incertidumbre relevante o no se puede acotar el impacto? | Escalar para investigar antes de implementar. | L2 |

La clasificación no se decide por líneas modificadas, número de archivos ni estimación de tokens. Un cambio de una línea que altere una transformación de coordenadas puede ser L2; una modificación extensa de contenido estático puede seguir siendo L0 si cumple todas sus condiciones.

## 4. Reglas de escalado

Elevar el nivel cuando durante el análisis o la implementación:

- Aparezca una dependencia o componente no previsto.
- Se necesite cambiar un ADR o una decisión aceptada.
- El cambio afecte a más módulos, áreas o flujos de los previstos.
- Surjan dudas sobre la validez de datos, unidades, CRS, datum, precisión o licencias.
- Las pruebas no permitan demostrar el comportamiento esperado.
- La solución requiera migraciones, cambios no fácilmente reversibles o coordinación con servicios externos.

Al escalar, detener la parte afectada, documentar el motivo en el Issue y solicitar aprobación del nuevo alcance. No continuar bajo la autorización de un nivel inferior.

## 5. Qué se mantiene común a todos los niveles

- Trabajo en rama específica y entrega mediante Pull Request hacia `master`.
- Ningún commit directo a `master`, merge, aprobación de PR o cambio de protecciones por parte de agentes.
- Respeto a `AGENTS.md`, ADR y contratos aprobados.
- No introducir secretos ni datos sensibles en prompts o repositorios.
- No presentar propuestas como capacidades implementadas.
- Ejecutar los controles automáticos del repositorio que correspondan; esta clasificación no autoriza a rebajar los gates de CI.
- Registrar pruebas, limitaciones y evidencias reproducibles.
- Revisión y aprobación humana antes de integrar.
- Mantener `feature_list.json` como fuente de verdad del estado de las features y evitar duplicar su estado en otros documentos.
- Actualizar `PROGRESS.md` después de integrar la PR, conforme a las reglas vigentes; no registrar como implantada una política o cambio que siga pendiente de integración.

## 6. Ficha de planificación de un cambio

Utilizar esta ficha en el Issue o en el documento de planificación correspondiente. No copiarla en varios artefactos: el Issue debe enlazar la especificación, la feature y la PR.

```markdown
## Clasificación y plan

- Nivel: L0 | L1 | L2
- Motivo de la clasificación:
- Issue:
- Feature ID (si aplica):
- Área funcional:
- Responsable de aprobación:

### Resultado esperado
[Qué debe poder hacer el usuario o qué problema debe quedar resuelto]

### Alcance
- Incluye:
- No incluye:

### Impacto y dependencias
- Componentes/archivos:
- Features dependientes:
- ADR y especificaciones relacionadas:
- Datos, servicios o dependencias externas:

### Riesgos
- Funcionales:
- Técnicos/arquitectónicos:
- Geoespaciales/datos/licencias:
- Seguridad/privacidad:
- Reversibilidad:

### Plan de validación
- Tests automáticos:
- Pruebas manuales o empíricas:
- Evidencias que se adjuntarán a la PR:
- Validación independiente (sí/no y motivo):

### Aprobaciones y trazabilidad
- Alcance aprobado por:
- Fecha:
- Rama:
- Pull Request:
- Estado final: pendiente | en curso | bloqueado | passing | accepted
```

Para L0 se pueden omitir apartados no aplicables, pero debe quedar claro el resultado esperado y cómo se comprobará. Para L2 no se deben omitir riesgos ni evidencias.

## 7. Gestión del estado y artefactos

Cada artefacto conserva una responsabilidad única:

| Artefacto | Responsabilidad |
|---|---|
| GitHub Issue | Necesidad, discusión, clasificación, aprobación del alcance y trazabilidad. |
| `feature_list.json` | Backlog de features, dependencias y estado verificable. |
| `docs/specs/<feature-id>.md` | Contrato de implementación de cada feature cuando corresponda. |
| ADR | Decisiones arquitectónicas aceptadas. |
| `PROGRESS.md` | Continuidad operativa y evidencias conforme a las reglas vigentes. |
| Pull Request | Diff, verificaciones, limitaciones y revisión. |

El nivel L0/L1/L2 es una clasificación de planificación, no un estado de implementación. No debe añadirse como estado nuevo en `feature_list.json` ni confundirse con `not_started`, `in_progress`, `passing` o `accepted`.

## 8. Reducción de consumo de contexto y tokens

Aplicar estas prácticas en todos los niveles:

- Leer primero las instrucciones esenciales y después únicamente los documentos pertinentes al área y al riesgo.
- No cargar `PROGRESS.md` completo para una tarea acotada si basta con su estado operativo y los enlaces relevantes.
- No repetir en el prompt el contenido de documentos ya versionados; referenciarlos por ruta.
- No generar informes narrativos de cada interacción rutinaria.
- No invocar skills de descubrimiento, especificación o validación si el nivel y el procedimiento aprobado no las requieren.
- Ejecutar lint, formato, tipos, tests y build con los comandos del repositorio; no pedir a un agente que reproduzca manualmente verificaciones deterministas.
- Usar subagentes solo cuando exista trabajo independiente que justifique el coste de coordinación.
- Evitar repetir una validación que ya tenga evidencia válida sobre el mismo commit; volver a ejecutarla si cambia el código o el entorno invalida la evidencia.
- Mantener las sesiones centradas en una unidad de trabajo y conservar la continuidad en GitHub.

La reducción de tokens nunca debe obtenerse eliminando comprobaciones necesarias para demostrar corrección, seguridad o calidad geoespacial.

## 9. Implantación y mantenimiento

La guía ha sido aprobada mediante la integración de la PR #45. Su aplicación operativa se desarrolla en `AGENTS.md` y `docs/development/github-issue-workflow.md`. Si alguno de esos documentos entra en contradicción con los criterios de clasificación aquí definidos, prevalece esta guía hasta corregir la inconsistencia.

Los agentes etiquetan los Issues que crean según [Etiquetas de los Issues](issue-labels.md). La clasificación automática de niveles y el lanzamiento de agentes quedan fuera del alcance actual, y cualquier otra automatización requerirá una evaluación y aprobación independientes.

## 10. Historial de revisión

- 2026-12-07: primera propuesta de clasificación L0/L1/L2 para reducir coste operativo y consumo de contexto sin rebajar los controles de calidad.
- 2026-12-07: guía aprobada e integrada mediante PR #45; se inicia la alineación de las instrucciones operativas.
