# Actualización diaria de OPEN RTA

Operación de `.github/workflows/actualizar-openrta.yml` según el [ADR 0014](../adr/0014-actualizacion-programada-de-datos.md) y la [especificación](../specs/captura-programada-openrta.md).

El workflow mantiene la rama `datos/openrta` y todo despliegue publica el código de `master` con los datos de esa rama. Los GeoJSON de OPEN RTA versionados en `master` son una muestra para desarrollo y pruebas: no se publican.

## Qué hace

Cada día a las 06:17 (hora de Madrid):

1. `capturar` aplica la última versión válida de la rama a `public/data/catalogo/` (solo en el runner) y consulta `lastUpdateData`. Si la fecha y la configuración de generación no han cambiado, termina sin descargar nada. Si han cambiado, captura, valida, exporta y verifica.
2. `guardar` sustituye la rama por un único commit sin historial.
3. `desplegar` lanza `deploy-pages.yml` sobre `master`.

`deploy-pages.yml`, lo lance este workflow o un cambio en `master`, descarga la rama en una carpeta aparte y ejecuta `aplicar` antes de construir. El resumen de la ejecución muestra la fecha de los datos, el commit de `datos/openrta` y el SHA-256 de cada recurso.

La configuración de generación es `data-pipeline/sources/openrta/catalogo.json` y `territorial/openrta.py`: si cambian en `master`, la siguiente ejecución regenera los datos.

La rama contiene `dataset.json`, `estado.json`, `recursos/*.geojson`, `README.md` y `.gitattributes` (`* -text`, para que Git no cambie los bytes). No contiene la respuesta original ni el informe. No se integra en `master`.

## Ejecución manual

En la pestaña Actions, «Actualizar OPEN RTA» > «Run workflow» sobre `master`, o:

```bash
gh workflow run actualizar-openrta.yml --ref master
```

| Opción          | Efecto                                                     |
| --------------- | ---------------------------------------------------------- |
| `forzar`        | Regenera aunque la fuente no haya cambiado.                |
| `aceptar_caida` | Acepta, solo en esa ejecución, una caída superior al 20 %. |

Desde otra rama solo se ejecuta `capturar`: sirve para probar sin escribir.

El resumen de la ejecución muestra la fecha de la fuente, los recuentos por categoría y los avisos.

Si una respuesta de la API llega completa pero no es JSON válido, la captura la descarga de nuevo, hasta tres respuestas por petición y dentro del límite global de 300 s. El log indica de cada respuesta no válida la petición, el intento, el tamaño y el tipo de contenido, nunca el contenido. Una respuesta HTML declarada como tal, una respuesta vacía, un JSON con otra estructura o incompleto y un cambio de `lastUpdateData` durante la captura no se reintentan.

## Cuando falla

GitHub envía un correo a quien modificó por última vez la programación. Un fallo no cambia la rama ni el sitio.

| Mensaje                                                                    | Qué hacer                                                                    |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `pasa de N a M entidades`                                                  | Comprobar en la fuente que la caída es real y lanzar con `aceptar_caida`.    |
| `coordenadas anómalas`                                                     | Revisar la fuente. El umbral solo cambia con una PR.                         |
| `estructura de la API ha cambiado`, `ya no es de tipo`, `contacto`, `srid` | Requiere decisión y PR sobre `catalogo.json` u `openrta.py`.                 |
| `La captura es del … y los datos publicados, del …`                        | La fuente ha retrocedido. El workflow no lo acepta: ver «Recuperar la rama». |
| `No se ha podido sustituir datos/openrta`                                  | Alguien cambió la rama durante la ejecución. Lanzar de nuevo.                |
| `no es JSON válido`                                                        | Ya se ha reintentado: relanzar el workflow.                                  |
| Error de API o de red                                                      | Esperar a la siguiente ejecución o lanzarla a mano.                          |

Si una categoría con menos de 50 entidades se queda sin registros, no hay fallo: se retira del dataset y el resumen lo avisa. Con 50 o más, la ejecución falla salvo con `aceptar_caida`.

Si `guardar` termina bien y `desplegar` falla, volver a ejecutar ese trabajo.

## Cuando el despliegue falla por los datos

Si falla el paso «Apply the OPEN RTA data branch», no se construye nada: el sitio publicado sigue en línea, pero tampoco se publican los cambios de código hasta resolverlo. No hay alternativa automática a la copia de `master`.

| Mensaje                                                         | Qué hacer                                                                                                   |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `couldn't find remote ref refs/heads/datos/openrta`             | La rama no existe: lanzar «Actualizar OPEN RTA» sobre `master`, que la crea y despliega.                    |
| `no es una categoría de la lista curada`                        | Se ha retirado una categoría en `master`: lanzar «Actualizar OPEN RTA», que regenera los datos y despliega. |
| Otro error de verificación (`sha256`, `bytes`, `no permitido`…) | La rama está alterada o dañada y el workflow tampoco la acepta: ver «Recuperar la rama».                    |
| Error de red o de GitHub al descargar la rama                   | Volver a ejecutar el despliegue.                                                                            |

## Recuperar la rama

Si la rama no supera la verificación, o hay que partir de cero:

```bash
git push origin --delete datos/openrta
gh workflow run actualizar-openrta.yml --ref master
```

Sin rama, la referencia para las caídas y la fecha es la copia de `master`, más antigua: puede hacer falta `aceptar_caida`. No se puede desplegar mientras la rama no exista; el sitio publicado sigue en línea. Al terminar, el workflow lanza el despliegue.

Comprobar el contenido de la rama desde una copia de `master`:

```bash
git clone --single-branch --branch datos/openrta https://github.com/sigdeletras/qurtuba-geohub.git ../openrta-datos
node scripts/datos-openrta.mjs verificar --datos ../openrta-datos
```

## Reactivar la programación

GitHub desactiva los workflows programados tras 60 días sin actividad en el repositorio, y puede retrasar u omitir ejecuciones. Ninguno de los dos casos envía un aviso: la fecha de la ficha del catálogo es la señal.

```bash
gh workflow enable actualizar-openrta.yml
```

## Retirada urgente de un registro

Si la fuente ya lo ha retirado, basta con lanzar el workflow con `forzar`. Si no, se retira a mano:

1. Detener la tarea: `gh workflow disable actualizar-openrta.yml`.
2. Clonar la rama (ver «Recuperar la rama») y, dentro de `../openrta-datos`, indicar el código de inscripción:

   ```bash
   node -e '
   const fs = require("fs"), { createHash } = require("crypto");
   const codigo = process.argv[1];
   const d = JSON.parse(fs.readFileSync("dataset.json", "utf8"));
   d.recursos = d.recursos.filter((r) => {
     const ruta = `recursos/${r.id}.geojson`;
     const todas = JSON.parse(fs.readFileSync(ruta, "utf8")).features;
     const quedan = todas.filter((f) => f.properties.registration_code !== codigo);
     if (quedan.length === todas.length) return true;
     console.log(`${r.id}: retiradas ${todas.length - quedan.length}`);
     if (!quedan.length) return fs.rmSync(ruta), false;
     const texto = `{"features":[\n${quedan.map((f) => JSON.stringify(f)).join(",\n")}\n],"type":"FeatureCollection"}\n`;
     fs.writeFileSync(ruta, texto);
     r.entidades = quedan.length;
     r.bytes = Buffer.byteLength(texto);
     r.sha256 = createHash("sha256").update(texto).digest("hex");
     return true;
   });
   fs.writeFileSync("dataset.json", JSON.stringify(d, null, 2) + "\n");
   ' "CODIGO/DE/INSCRIPCION"
   ```

3. Desde la copia de `master`, `node scripts/datos-openrta.mjs verificar --datos ../openrta-datos`.
4. En `../openrta-datos`, mantener un solo commit y publicar:

   ```bash
   git commit --all --amend --no-edit
   git push --force-with-lease origin datos/openrta
   ```

5. Desplegar: `gh workflow run deploy-pages.yml --ref master`.

Además:

- El registro sigue en la copia de muestra de `master` y en su historial, aunque no se publique: retirarlo con una PR.
- El commit sustituido puede seguir accesible en GitHub por su identificador durante un tiempo. Para purgarlo hay que pedirlo a GitHub Support.
- No reactivar la tarea hasta que la fuente haya retirado el registro: una nueva fecha o `forzar` lo publicarían otra vez.
