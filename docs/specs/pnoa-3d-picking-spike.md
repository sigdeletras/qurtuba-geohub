# Especificación: spike de picking y coordenadas sobre PNOA 3D Tiles

## Feature de origen

- id: pnoa-3d-picking-spike
- area: gemelo-digital
- depends_on: visor-navegacion-3d
- status: accepted (alcance MVP)
- Issue: [#37 — Validar picking y consulta de coordenadas sobre PNOA 3D Tiles](https://github.com/sigdeletras/qurtuba-geohub/issues/37)

## Objetivo

Dejar constancia de que la integración actual de deck.gl `Tile3DLayer` permite consultar la coordenada de una intersección sobre la geometría PNOA 3D Tiles y registrar sus limitaciones para el MVP.

## Alcance aceptado

- Activar picking 3D en la capa PNOA.
- Recuperar `picked`, `info.coordinate` y el tipo de objeto devuelto.
- No interpretar el objeto de tesela como edificio ni entidad semántica.
- Usar la coordenada como resultado de consulta del servicio, sin certificar precisión topográfica ni atribuir significado altimétrico a Z.

## Evidencia disponible

Prueba temporal con Chromium headless: [GitHub Actions run #47866009743](https://github.com/sigdeletras/qurtuba-geohub/actions/runs/47866009743).

- Tileset `https://servicios3d.idee.es/pnoa-ma/json/tileset.json`: HTTP 200, `application/json`, `asset.version=1.1`.
- Cinco callbacks individuales de picking registraron `picked: true` sobre `pnoa-3d-tiles` en Córdoba.
- `info.coordinate` devolvió valores con forma [longitud, latitud, Z]. Ejemplo: `[-4.7787594493, 37.8866441240, 127.374683]`.
- El objeto seleccionado aparece como tipo interno `MN`; no se interpreta como edificio ni entidad semántica.
- La evidencia demuestra picking sobre la geometría real; no demuestra datum vertical, unidades o precisión topográfica de Z.

## Decisión de alcance del MVP (2026-12-07)

El mantenedor ha decidido limitar las operaciones 3D del MVP a las que puedan obtenerse directamente del servicio PNOA 3D Tiles. No se ejecutarán las investigaciones propuestas sobre WCS, descarga/decodificación de GeoTIFF, contraste con MDT/MDS, datum vertical, precisión altimétrica ni muestreo independiente.

La consulta puntual de coordenadas queda aceptada con la limitación de que Z se presenta como valor bruto devuelto por PNOA. No se denomina cota ni altitud. Las operaciones que requieran interpretación métrica de Z, muestreo continuo o topología de malla quedan fuera del MVP.

## Fuera de alcance

- Validación topográfica o altimétrica independiente.
- Descarga o análisis de WCS, MDT, MDS o productos LiDAR.
- Investigación adicional de CRS, datum vertical o precisión.
- Medición de distancia espacial 3D, desnivel métrico, perfil, superficie de malla, pendiente, altura de edificios o volumen.
- Introducir nuevas dependencias, backend, base de datos o motor 3D.

## Resultado

Spike aceptado para el alcance MVP: el picking de intersección está demostrado y permite una consulta puntual de coordenadas. La interpretación métrica/altimétrica de Z y las mediciones derivadas más avanzadas no forman parte del MVP.
