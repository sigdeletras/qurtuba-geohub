# Especificación: identidad visual global

## Feature de origen

- id: `identidad-visual-global`
- Issue: [#79 — aplicar la identidad visual global a portada, ficha y visor](https://github.com/sigdeletras/qurtuba-geohub/issues/79)
- Nivel: L2
- Rama de trabajo: `feat/identidad-visual-global`
- Dirección visual: «archivo y estratos», adoptada por el mantenedor el 2026-12-08.
- ADR relacionado: [ADR 0010](../adr/0010-identidad-visual.md), todavía marcado como propuesto en el repositorio.

## Objetivo

Unificar los tokens visuales de Qurtuba GeoHub y aplicarlos de forma coherente a la portada, la ficha de aplicación, el visor y Cuaderno, manteniendo la jerarquía de cada superficie y sin modificar su comportamiento funcional.

## Estado de aprobación

El mantenedor ha indicado continuar tras revisar el borrador de especificación publicado en el Issue #79. Esta especificación concreta ese alcance para la implementación de la rama. La integración queda sujeta a revisión humana de la PR.

## Referencias normativas del diseño

- `DESIGN.md`
- `docs/design/brand-brief.md`
- `docs/design/system/sistema-visual.html`
- `docs/design/geospatial-viewer-design.md`
- `docs/adr/0010-identidad-visual.md`
- `docs/specs/aplicaciones-visor.md`
- PR #75, primera adaptación de Cuaderno.

La dirección visual está adoptada, pero esta especificación no cambia el estado formal del ADR 0010.

## Contrato de tokens

Un único origen de verdad en `src/style.css`, con tokens semánticos y alias de compatibilidad para los estilos de Cuaderno.

| Rol | Token | Valor |
| --- | --- | --- |
| Papel | `--paper` | `#FFFFFF` |
| Niebla | `--mist` | `#F6F8F6` |
| Tinta | `--ink` | `#0B1B13` |
| Secundario | `--muted` | `#52645A` |
| Línea | `--line` | `#DDE5DF` |
| Línea suave | `--line-soft` | `#EDF2EE` |
| Señal | `--signal` | `#0B7A4B` |
| Señal intensa | `--signal-strong` | `#075E39` |
| Señal suave | `--signal-soft` | `#E7F3EC` |
| Señal tinta | `--signal-ink` | `#064D2F` |
| Aviso | `--warning` | `#8A5A12` |
| Error | `--error` | `#B3261E` |
| Dominio suave | `--domain-soft` | `#F5E7EA` |
| Dominio | `--domain` | `#8C2340` |
| Dominio tinta | `--domain-ink` | `#6F1B32` |
| Dominio línea | `--domain-line` | `#DDB4BC` |

La paleta cartográfica y la paleta categórica de datos permanecen separadas de los tokens de interfaz. El burdeos solo identifica laboratorio, experimentos y borradores; nunca se usa para interacción, estado, series de datos o elementos sobre el mapa. El verde es la única señal interactiva.

## Tipografía y recursos

Se reutilizan los ficheros ya versionados en `docs/design/fonts/` y sus licencias OFL:

- Montserrat, display, pesos 600–700.
- Inter, interfaz y lectura, pesos 400–600.
- IBM Plex Mono, cifras, fechas, coordenadas e identificadores, pesos 400 y 500.

Los recursos se referencian mediante URLs relativas desde `src/style.css`, para que Vite los procese y empaquete. No se usa CDN ni se duplican binarios.

## Aplicación por superficie

### Portada y aplicaciones

- Mantener la generación dinámica desde el registro de aplicaciones.
- Aplicar marca, jerarquía tipográfica, superficies, enlaces y estados semánticos.
- Utilizar el motivo de estratos únicamente en portada, separadores, cabeceras de sección y estados vacíos.
- No presentar como disponibles aplicaciones que no lo estén.

### Ficha

- Mantener el contenido derivado del modelo `Aplicacion`.
- Aplicar jerarquía documental y tipográfica a finalidad, uso, vistas, herramientas, alcance, datos, procedencia y limitaciones.
- No duplicar contenido ni introducir nuevos estados de aplicación.

### Visor

- Aplicar los tokens al shell, navegación, selector 2D/3D, botonera, menús y panel contextual.
- Mantener el mapa como superficie dominante, con cromo blanco/neutro y compacto.
- No modificar MapLibre, deck.gl, atribuciones, fuentes, cálculos, mediciones, picking, URL ni estados funcionales.
- No aplicar el motivo de estratos ni el burdeos al mapa.

### Cuaderno

- Sustituir los valores fallback de sus alias locales por referencias directas a los tokens globales.
- Mantener la estructura editorial, las tablas, el contenido y el generador existentes.
- No rediseñar los componentes editoriales dentro de esta feature.

## Restricciones

- Sin frameworks, dependencias, servicios, CDN ni cambios de arquitectura.
- Sin cambios funcionales o de contratos.
- Sin modo oscuro.
- Sin colores de marca literales en componentes fuera de la definición de tokens.
- No actualizar el estado del ADR 0010 como parte de esta feature.

## Verificación

- `npm run check`
- `npm run build`
- `./init.sh`
- Revisión responsive en 320, 375, 768 y escritorio; zoom al 200 %.
- Navegación por teclado, foco visible, contraste WCAG 2.1 AA y objetivos táctiles de al menos 44 × 44 CSS px donde corresponda.
- Comprobación de regresión de portada, ficha, Cuaderno, selector 2D/3D, menús, mediciones 2D y consulta de coordenadas PNOA 3D.
- Contraste de controles sobre PNOA claro/oscuro y LOD1 reales. Si no se verifica con servicios reales, se declarará pendiente en la PR.
- La revisión visual automatizada o mediante capturas sintéticas no sustituye la inspección sobre teselas reales.

## Criterios de aceptación

1. Los tokens globales tienen una única fuente de verdad.
2. Las superficies incluidas consumen los tokens y respetan sus roles.
3. Cuaderno no mantiene valores de fallback que dupliquen la paleta global.
4. Las fuentes se sirven localmente desde recursos OFL ya versionados.
5. No cambian el modelo de aplicaciones, navegación, mediciones ni comportamiento del mapa.
6. Se completan las verificaciones técnicas y se documentan las comprobaciones manuales pendientes.
7. La PR se revisa y aprueba antes de integrarse.
