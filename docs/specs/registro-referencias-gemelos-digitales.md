# Especificación: Registro interno de referencias de gemelos digitales urbanos

## Feature de origen

- `id`: `registro-referencias-gemelos-digitales`
- `area`: `documentacion`
- `depends_on`: `bootstrap-tecnico`
- `status`: `not_started`
- `source`: `feature_list.json`

## Objetivo

Crear un documento Markdown versionado que funcione como registro interno de plataformas y proyectos de gemelos digitales urbanos. Permitirá estudiar funcionalidades, tecnologías, visualización y diseño UX/UI, y documentar propuestas transferibles a Qurtuba Geohub.

## Alcance

- Crear `docs/resources/digital-twins.md`.
- Definir un índice de referencias y una plantilla de ficha reutilizable.
- Establecer estados de revisión y criterios de análisis comparativo.
- Diferenciar observaciones verificadas, hipótesis, propuestas y decisiones aprobadas.
- Registrar posibles vínculos con features, especificaciones y ADR del proyecto.

## Fuera de alcance

- Crear una página, menú o sección pública en la web.
- Incorporar las referencias a la aplicación frontend.
- Automatizar la extracción de información de los sitios externos.
- Aprobar o implementar funcionalidades por el mero hecho de aparecer en un proyecto de referencia.
- Crear un catálogo estructurado o base de datos para estos recursos.

## Criterios de aceptación

1. Existe el documento `docs/resources/digital-twins.md`.
2. El documento indica expresamente que es de uso interno y no forma parte de la web pública.
3. Incluye un índice para registrar múltiples proyectos.
4. Incluye una plantilla que permite documentar identificación, funcionalidades, visualización, diseño UX/UI, tecnologías, evidencias, hipótesis y propuestas.
5. Incluye estados de análisis y criterios comparativos comunes.
6. Explica cómo trasladar propuestas al backlog, especificaciones SDD o ADR sin confundirlas con decisiones aprobadas.
7. No modifica la arquitectura ni el comportamiento de la aplicación.

## Decisiones y restricciones

- El Markdown es la fuente única de información del registro.
- Se mantiene dentro de `docs/resources/`, separado de los contenidos y datos destinados a publicación.
- La documentación del repositorio está en español.
- Las tecnologías externas solo se consignan como verificadas cuando exista evidencia.
- Las propuestas derivadas requieren valoración y aprobación mediante el flujo habitual del proyecto.

## Archivos previstos

- Crear `docs/resources/digital-twins.md`.
- Crear esta especificación en `docs/specs/registro-referencias-gemelos-digitales.md`.
- Actualizar `feature_list.json` para incorporar la feature pendiente.
- Actualizar `PROGRESS.md` para registrar la sesión y el siguiente paso.

## Verificación

- Validar la sintaxis Markdown y revisar que la plantilla contiene todos los apartados.
- Validar que `feature_list.json` es JSON correcto y que la nueva feature depende de `bootstrap-tecnico`.
- Comprobar que los cambios no introducen referencias desde el frontend ni modifican la salida pública.
- Ejecutar `./init.sh` si el entorno y las dependencias están disponibles.
