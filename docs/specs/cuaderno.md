# Cuaderno — especificación de la sección editorial

- Feature: `cuaderno`
- Issue: #69
- Nivel: L1
- Estado: **borrador para revisión del mantenedor**
- Fecha: 2026-12-09
- Relacionado: ADR 0001, ADR 0007 y dirección visual de `DESIGN.md`

## 1. Objetivo

Incorporar a Qurtuba Geohub una sección editorial pública denominada **Cuaderno**. Publicará artículos en Markdown sobre metodología de incorporación de datos, decisiones técnicas, evolución del laboratorio, ejemplos de uso y funcionalidades verificadas.

Cuaderno debe aportar contexto y memoria pública del proyecto. No será un listado automático de commits, un registro de tareas ni un diario de actividad sin elaboración editorial.

El alcance editorial incluye metodologías de incorporación y tratamiento de datos, decisiones técnicas, evolución del laboratorio, experiencias profesionales, formación, divulgación y la aplicación de IA a SIG y al desarrollo. La IA se trata como objeto de análisis y transferencia, no como una capacidad de publicación automática. Todo artículo requiere autoría identificable, revisión editorial, fuentes y estado de publicación; el Cuaderno no reproduce íntegramente artículos de terceros sin derechos y revisión, ni sincroniza automáticamente perfiles sociales.

## 2. Audiencia y tareas

Audiencias principales: profesionales SIG y desarrollo geoespacial, personas interesadas en datos abiertos y territorio, y visitantes que quieran conocer el proyecto.

Tareas:

- Consultar los artículos recientes.
- Comprender el tema y el alcance de un artículo antes de abrirlo.
- Explorar contenidos relacionados mediante etiquetas.
- Compartir una URL estable en redes o copiarla.
- Acceder a las fuentes y referencias del artículo.

## 3. Alcance funcional

### 3.1 Índice

- Ruta pública: `/cuaderno/`.
- Mostrar artículos publicados ordenados por fecha descendente.
- Cada elemento incluye título, fecha, descripción, etiquetas y enlace a la ficha.
- Incluir paginación solo si el volumen de contenido lo justifica; no introducirla en el MVP por anticipado.
- Estado vacío con explicación editorial, no con contenido ficticio.

### 3.2 Ficha de artículo

- Ruta estable: `/cuaderno/<slug>/`.
- Renderizar el contenido Markdown como HTML semántico durante el build.
- Mostrar título, fecha de publicación, autoría, descripción, etiquetas, cuerpo, imágenes y referencias.
- Incluir navegación a índice y, si existen, artículos anterior/siguiente.
- Mostrar fuentes internas y externas cuando aporten trazabilidad.
- Las imágenes deben disponer de texto alternativo; las decorativas se declararán explícitamente como tales.

### 3.3 Etiquetas

- Las etiquetas son términos normalizados en minúsculas, con guiones para separar palabras y sin duplicados dentro de un artículo.
- Ruta de exploración: `/cuaderno/etiquetas/<tag>/`.
- Generar páginas HTML estáticas para las etiquetas utilizadas, con enlaces a los artículos asociados.
- No introducir de inicio un sistema de categorías paralelo; las etiquetas cubren la clasificación transversal.

### 3.4 Compartir

- Enlaces de compartir en LinkedIn y X construidos a partir de la URL canónica pública.
- Acción para copiar la URL.
- Los controles deben tener nombres accesibles y funcionar con teclado.
- No se incorporan SDK de redes, píxeles de seguimiento ni publicación automática.

## 4. Contenido y contrato Markdown

### 4.1 Ubicación propuesta

- Artículos: `content/cuaderno/<slug>.md`.
- Imágenes y otros recursos propios: `public/media/cuaderno/<slug>/` o una ruta equivalente que se cierre al implementar.
- El contenido fuente se versiona en Git. No se almacenará en una base de datos ni en un servicio externo.

La ubicación definitiva de assets debe evitar duplicar recursos y respetar las convenciones existentes de `public/` y Vite.

### 4.2 Frontmatter propuesto

Se propone un único campo `status` para controlar el ciclo de publicación; no combinarlo con un booleano `draft`.

```yaml
---
title: "Título del artículo"
slug: "titulo-del-articulo"
date: "2026-12-09"
updated: null
description: "Resumen preciso del contenido."
author: "Patricio Soriano"
status: draft
tags:
  - datos-abiertos
  - metodologia
cover: "/media/cuaderno/titulo-del-articulo/portada.webp"
cover_alt: "Descripción objetiva de la imagen"
related_features: []
source_issues: []
source_prs: []
---
```

Campos obligatorios: `title`, `slug`, `date`, `description`, `author`, `status` y `tags`.

Campos opcionales: `updated`, `cover`, `cover_alt`, `related_features`, `source_issues` y `source_prs`.

Valores de `status`: `draft` o `published`. Solo los artículos `published` se incorporan al índice público, páginas de etiqueta, sitemap y RSS. Un artículo pasa a publicado mediante una PR revisada y fusionada por el mantenedor. El contrato exacto de tipos, formatos de fecha, normalización y validación se cerrará durante la implementación.

La autoría y el nombre visible deben confirmarse por el mantenedor antes de publicar el primer artículo. El ejemplo anterior es ilustrativo, no un artículo aprobado.

## 5. Generación estática e integración

- Mantener la arquitectura de ADR 0001: sin servidor propio ni base de datos.
- Mantener Vite + TypeScript sin framework, según ADR 0007.
- El build debe generar HTML real para índice, etiquetas y artículos; no depender de una SPA que cargue los artículos en el navegador.
- Evaluar una librería Markdown pequeña y mantenida, compatible con el entorno Node actual, antes de añadir dependencia. La elección requiere revisar seguridad, extensibilidad, sanitización y compatibilidad con el build.
- La salida debe integrarse en `dist/` y ser compatible con el despliegue estático existente.
- No introducir framework, CMS o motor de plantillas de gran alcance para resolver esta feature.

## 6. SEO y distribución

Cada artículo publicado debe generar:

- `<title>` y meta description propios.
- URL canónica absoluta.
- Open Graph: tipo `article`, título, descripción, URL, imagen y fechas cuando estén disponibles.
- Twitter/X Card con imagen cuando exista.
- JSON-LD Schema.org `Article` o `BlogPosting`, con autor, fecha, titular, descripción e imagen cuando proceda.
- Enlaces internos descriptivos y encabezados jerárquicos.
- Inclusión en sitemap XML y feed RSS.
- Imagen social con dimensiones adecuadas cuando exista una portada.

El índice y las páginas de etiqueta también deben disponer de metadatos coherentes. No se garantiza posicionamiento ni aparición en respuestas de buscadores basados en IA: se facilita el rastreo y la comprensión mediante HTML semántico, autoría, fechas, fuentes y contenido original verificable.

## 7. Diseño y accesibilidad

- Aplicar la dirección «archivo y estratos» descrita en `DESIGN.md`, sin anticipar como implementados tokens o componentes pendientes.
- Priorizar lectura, jerarquía tipográfica y referencias; evitar que el motivo visual compita con el texto.
- Responsive en móvil, tablet y escritorio.
- Estructura semántica, enlaces descriptivos, foco visible, teclado y contraste conforme al objetivo de accesibilidad del proyecto.
- Las acciones de compartir y copiar deben comunicar su propósito y resultado de forma accesible.
- El contenido debe seguir siendo legible si JavaScript no está disponible.

## 8. Exclusiones

- CMS, administración web o editor en navegador.
- Base de datos, backend o servidor propio.
- Comentarios, perfiles de usuario, suscripciones y analítica avanzada.
- Buscador de texto completo.
- Publicación automática en LinkedIn o X, o sincronización automática de perfiles sociales.
- Reproducción íntegra de artículos o contenidos de terceros sin derechos y revisión editorial.
- Detección, redacción o revisión automática de artículos mediante agentes; se trata en el Issue #70.
- Generación de imágenes que simulen capturas reales de la plataforma.

## 9. Criterios de aceptación

1. Un Markdown válido con estado `published` genera una página HTML estática accesible por su slug.
2. Los artículos con estado `draft` no aparecen en ninguna salida pública, índice, etiqueta, sitemap ni RSS.
3. El índice muestra título, fecha, descripción y etiquetas de cada artículo publicado.
4. Cada etiqueta utilizada dispone de una página estática con sus artículos.
5. La ficha presenta contenido semántico, autoría, fecha, referencias e imágenes accesibles.
6. LinkedIn, X y copiar URL usan la URL canónica y no cargan SDK ni trackers.
7. Se generan metadatos SEO, Open Graph, Twitter Cards y JSON-LD válidos.
8. Sitemap y RSS incluyen todos y solo los artículos publicados.
9. El build falla ante frontmatter inválido, slug duplicado, fecha incorrecta, etiquetas inválidas o recurso local inexistente.
10. El HTML generado contiene el texto del artículo sin requerir JavaScript de cliente.
11. Índice, ficha y etiquetas se adaptan a móvil, tablet y escritorio y superan pruebas de teclado y accesibilidad.
12. `npm run check`, `npm run build` e `./init.sh` finalizan correctamente.

## 10. Pruebas y evidencias

- Tests unitarios del parser y validador de frontmatter.
- Tests de generación de rutas, índice, páginas de etiquetas, sitemap y RSS.
- Fixtures de artículos publicados, borradores y casos inválidos.
- Comprobación de slugs duplicados y recursos inexistentes.
- Inspección del HTML de salida para confirmar contenido, canonical, metadatos y JSON-LD.
- Prueba manual responsive y de teclado en índice, ficha y etiqueta.
- Validación del build y CI.

## 11. Dependencias y riesgos

- Dependencia funcional principal: `portada-publica-inicial`.
- Revisar la estructura actual de HTML, estilos, rutas y configuración Vite antes de cerrar la integración.
- Confirmar la URL pública base utilizada por el despliegue para generar canonical, compartir, sitemap y RSS.
- Revisar sanitización del HTML producido desde Markdown; el contenido versionado no elimina la necesidad de una política explícita.
- Confirmar la política de autoría y el primer conjunto de etiquetas con el mantenedor.

## 12. Decisiones pendientes de aprobación

- Ubicación definitiva de Markdown y assets.
- Esquema final de frontmatter y política de autoría.
- Dependencia y estrategia de renderizado/sanitización Markdown.
- URL base canónica y rutas finales.
- Inclusión o no de imagen de portada como requisito del MVP.
- Diseño visual de índice, ficha y páginas de etiqueta.

La aprobación de esta especificación autoriza la implementación de la feature `cuaderno` dentro del alcance y restricciones aquí descritos. No autoriza la automatización editorial del Issue #70.
