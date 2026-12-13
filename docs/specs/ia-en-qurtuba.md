# Especificación: IA en Qurtuba

- Feature: `ia-en-qurtuba`
- Issue: [#113](https://github.com/sigdeletras/qurtuba-geohub/issues/113)
- Nivel: L1
- Estado: en implementación
- Fecha: 2026-12-13
- Relacionadas: [#109](https://github.com/sigdeletras/qurtuba-geohub/issues/109), [#103](https://github.com/sigdeletras/qurtuba-geohub/issues/103)
- Documento conceptual: [visión del proyecto](../project-vision.md)

## 1. Objetivo

Reorganizar el apartado 03 — Laboratorio de la landing para comunicar con claridad las tres líneas de trabajo de inteligencia artificial de Qurtuba GeoHub. El desarrollo agéntico es la metodología actual de construcción y debe tener mayor protagonismo. La experimentación profesional con IA aplicada a SIG y la posible integración de IA en la plataforma son líneas diferenciadas y de menor jerarquía.

La comunicación debe ser comprensible para visitantes generales, sin explicar detalles de agentes, harness, modelos o arquitectura. Esos detalles corresponden a la página secundaria «Cómo se construye Qurtuba» y a la documentación técnica.

## 2. Jerarquía editorial aprobada

1. **Desarrollo agéntico — línea principal.** Qurtuba GeoHub se construye con apoyo activo de IA mediante un enfoque de desarrollo agéntico. Los agentes participan en distintas fases de ingeniería de software, bajo dirección y supervisión humana. Las decisiones, la revisión y la validación final siguen siendo humanas.
2. **IA aplicada a SIG y análisis geográfico — experimentación profesional.** Investigación y experimentación con datos ráster y vectoriales, análisis territorial, automatización de procesos SIG y herramientas geoespaciales. Es una línea de aprendizaje y transferencia; no se presenta como funcionalidad integrada en la plataforma.
3. **IA integrada en la plataforma — línea exploratoria.** Investigación sobre posibles aplicaciones para consultar, interpretar y explotar información geoespacial. No se comprometen funcionalidades, asistentes conversacionales ni capacidades en producción.

No son tres funcionalidades equivalentes ni tres productos de IA.

## 3. Ubicación y relación entre páginas

- El título del apartado 03 es **IA en Qurtuba**.
- Se mantiene el identificador de sección `#laboratorio` para no romper la navegación existente.
- El primer bloque, Desarrollo agéntico, recibe mayor jerarquía visual y textual.
- El primer bloque enlaza a `./como-se-construye.html` con el texto «Cómo se construye Qurtuba».
- La página secundaria se centra exclusivamente en ciclo de desarrollo, entorno de trabajo y supervisión humana.
- La landing no incorpora conceptos técnicos como SDD, harness, MCP, proveedores o modelos.
- Cuaderno conserva su función editorial para experiencias, metodologías y aprendizajes concretos.

## 4. Contenido y tono

La introducción del apartado debe transmitir que la IA forma parte de cómo se construye Qurtuba y que abre posibilidades de experimentación geoespacial.

El bloque principal debe indicar:
- que el apoyo activo de IA mediante desarrollo agéntico es el método actual de construcción;
- que los agentes participan en análisis, especificación, planificación, programación, documentación y validación;
- que la dirección técnica, las decisiones, la supervisión y la validación final son humanas.

Los dos bloques secundarios deben distinguir claramente experimentación profesional e investigación exploratoria. Evitar afirmaciones que puedan interpretarse como capacidades disponibles o comprometidas.

## 5. Alcance

### Incluye
- Actualizar el apartado 03 en `src/app.ts`.
- Incorporar estilos específicos reutilizando tokens y la identidad visual vigente.
- Adaptar la presentación a escritorio y móvil.
- Retirar «Otras líneas de IA» de `src/como-se-construye.ts`, su entrada del índice y los estilos que queden obsoletos.
- Mantener en la página secundaria los enlaces a documentación del desarrollo agéntico.
- Actualizar pruebas, contexto, brief, especificación anterior y backlog.

### No incluye
- Funcionalidades de IA en el visor o en la plataforma.
- Asistentes conversacionales, consultas en lenguaje natural o inferencia en producción.
- Rediseño visual de la página secundaria.
- Cambios de arquitectura, dependencias o ADR.
- Publicación automática de contenidos.

## 6. Criterios de aceptación

- [ ] El título del apartado 03 es «IA en Qurtuba».
- [ ] Se presentan las tres líneas en el orden aprobado.
- [ ] Desarrollo agéntico tiene mayor jerarquía visual y textual.
- [ ] La participación de IA y la supervisión/validación humana se explican con claridad.
- [ ] IA aplicada a SIG se presenta como experimentación y transferencia profesional, no como funcionalidad de la plataforma.
- [ ] IA integrada en la plataforma se mantiene como posibilidad exploratoria, sin comprometer capacidades.
- [ ] El enlace contextual del bloque principal abre «Cómo se construye Qurtuba».
- [ ] La página secundaria contiene solo ciclo, entorno y supervisión; no conserva «Otras líneas de IA».
- [ ] Las pruebas cubren la jerarquía, los textos esenciales, los enlaces y la ausencia del bloque retirado.
- [ ] Los estilos respetan los tokens y se adaptan a móvil sin desbordamiento.
- [ ] `npm run check` y `npm run build` pasan y la CI de la PR queda en verde.
- [ ] La PR queda abierta para revisión; no se integra automáticamente.

## 7. Validación

- Tests unitarios de renderizado de ambas páginas.
- Revisión del HTML generado y de los enlaces internos.
- Comprobación responsive y de accesibilidad en escritorio y móvil.
- Quality gate y build según `AGENTS.md`.

## 8. Trazabilidad

- Issue: #113.
- Rama: `feat/ia-en-qurtuba`.
- PR: pendiente.
