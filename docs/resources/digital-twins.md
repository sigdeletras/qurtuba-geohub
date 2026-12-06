# Referencias de gemelos digitales urbanos

> **Uso interno del proyecto.** Este documento es un registro de trabajo para estudiar plataformas y proyectos de gemelos digitales urbanos. No forma parte del contenido público de Qurtuba Geohub ni implica que las funcionalidades descritas estén aprobadas o implementadas.

## Objetivo

Mantener una relación curada de proyectos que sirvan como referencia para analizar:

- Funcionalidades y casos de uso.
- Diseño de interfaz y experiencia de usuario.
- Representación cartográfica y visualización 2D/3D.
- Integración de datos territoriales, BIM, IoT y tiempo real.
- Herramientas de consulta, análisis y simulación.
- Arquitectura tecnológica e interoperabilidad.

El propósito del análisis es identificar aprendizajes y oportunidades que puedan convertirse en mejoras, experimentos o decisiones para Qurtuba Geohub.

## Cómo utilizar el registro

1. Añadir cada proyecto en el índice con su nombre, ámbito, URL y estado del análisis.
2. Completar su ficha con información observable y fuentes consultadas.
3. Separar lo que se ha comprobado directamente de las hipótesis o información no verificada.
4. Registrar las funcionalidades y patrones de diseño que merezca la pena estudiar.
5. Formular propuestas para Qurtuba Geohub sin tratarlas como decisiones aprobadas.
6. Cuando una propuesta se acepte, trasladarla al backlog, a una especificación SDD o a un ADR, según su alcance.

## Estados del análisis

- **Pendiente:** referencia registrada, todavía sin revisar.
- **En revisión:** exploración y documentación en curso.
- **Analizado:** revisión completada; se han registrado observaciones y posibles aprendizajes.
- **Descartado:** no aporta referencias relevantes o no resulta aplicable; documentar brevemente el motivo.

## Índice de referencias

| Proyecto | Ciudad / ámbito | URL | Estado | Interés principal |
|---|---|---|---|---|
| _Pendiente de incorporar_ | — | — | — | — |

---

## Plantilla de ficha

Copia esta plantilla para cada nueva referencia.

### Nombre del proyecto

**Identificación**

- **Ciudad / ámbito territorial:**
- **País:**
- **Entidad responsable:**
- **URL principal:**
- **URL del visor (si es distinta):**
- **Fecha de consulta:**
- **Estado del análisis:** Pendiente / En revisión / Analizado / Descartado

**Descripción general**

Resumen del proyecto, sus objetivos, alcance territorial y público destinatario.

**Funcionalidades observadas**

- **Visualización 2D/3D:**
- **Modelos urbanos y nivel de detalle (LOD):**
- **Edificios, infraestructuras y activos:**
- **Datos temáticos y territoriales:**
- **IoT y datos en tiempo real:**
- **Análisis, indicadores y simulaciones:**
- **Consultas, filtros e interacción:**
- **Otros casos de uso:**

**Diseño y experiencia de usuario**

- Organización de la interfaz y navegación.
- Jerarquía de información y paneles.
- Herramientas de búsqueda, selección y consulta.
- Simbología, representación temática y leyendas.
- Adaptación a escritorio y dispositivos móviles.
- Accesibilidad y claridad de uso.

**Tecnologías e interoperabilidad**

Registrar únicamente tecnologías identificadas mediante evidencias o fuentes. Incluir, cuando proceda:

- Motor de visualización 2D/3D.
- Formatos y estándares geoespaciales (OGC API, WMS, WFS, 3D Tiles, CityGML, IFC, etc.).
- Fuentes y modelos de datos.
- Integración BIM, GIS e IoT.
- APIs o servicios accesibles.
- Licencias y condiciones de reutilización.

**Observaciones verificadas**

Hechos comprobados directamente en el visor, documentación técnica o publicaciones del responsable. Añadir enlaces a las fuentes y fecha de consulta cuando sea posible.

**Hipótesis y aspectos por confirmar**

Información inferida, tecnologías supuestas o capacidades que no se hayan podido verificar. Indicar qué evidencia sería necesaria para confirmarlas.

**Elementos de interés para Qurtuba Geohub**

- Funcionalidades que merece la pena estudiar.
- Patrones de diseño o interacción reutilizables.
- Aplicaciones potenciales para Córdoba.
- Datos o servicios que podrían complementar el proyecto.

**Propuestas derivadas**

| Propuesta | Área de Qurtuba | Beneficio esperado | Complejidad / dependencias | Estado |
|---|---|---|---|---|
| | | | | Pendiente de valorar |

**Decisiones relacionadas**

Enlazar, si existen, las especificaciones, features o ADR de Qurtuba Geohub relacionados con esta referencia. No registrar aquí una decisión como aprobada si no ha seguido el proceso de revisión del proyecto.

**Limitaciones del análisis**

Indicar restricciones de acceso, funcionalidades no disponibles, documentación insuficiente o aspectos que no se hayan podido evaluar.

---

## Criterios de análisis comparativo

Al revisar varias referencias, valorar los proyectos con criterios comunes:

1. **Utilidad territorial:** problemas urbanos o territoriales que permite abordar.
2. **Profundidad geoespacial:** calidad geométrica, semántica y temporal de los datos.
3. **Interoperabilidad:** estándares, formatos abiertos y disponibilidad de servicios.
4. **Capacidad de actualización:** integración de sensores, APIs y procesos de actualización.
5. **Interacción:** posibilidades reales de consulta, análisis y exploración.
6. **Experiencia de usuario:** facilidad de navegación, comprensión y acceso a la información.
7. **Viabilidad de transferencia:** adecuación a la arquitectura, recursos y alcance de Qurtuba Geohub.

La comparación debe basarse en evidencias disponibles. Si un aspecto no puede comprobarse, se indicará como desconocido en lugar de asignarle una valoración especulativa.
