---
title: "Buscar Córdoba: direcciones, Catastro y coordenadas con la API pública de CartoCiudad"
slug: buscador-cordoba-cartociudad
date: 2026-12-11
description: "Cómo el buscador de Qurtuba GeoHub convierte una dirección, una referencia catastral o un par de coordenadas en una localización sobre el mapa, apoyándose en la API REST pública de CartoCiudad."
author: "Equipo Qurtuba GeoHub"
status: draft
tags:
  - buscador
  - cartociudad
  - geocodificacion
  - catastro
  - datos-abiertos
cover: /media/cuaderno/buscador-cordoba-cartociudad/buscador-02-sugerencias.jpg
cover_alt: "Panel del buscador de Qurtuba GeoHub con sugerencias de direcciones para la búsqueda calle plata 2"
---

Durante las primeras pruebas del visor de Qurtuba GeoHub, una de las preguntas más repetidas era también la más elemental: «¿dónde está esto?». Reconocer un edificio en la ortofotografía resultaba sencillo; llegar hasta él, no tanto. Faltaba una pieza pequeña pero decisiva: un buscador capaz de entender el territorio tal y como lo nombramos.

Este artículo repasa cómo hemos construido esa herramienta y, sobre todo, cómo se apoya en la **API REST pública de CartoCiudad** para resolver direcciones, referencias catastrales y coordenadas sin necesidad de mantener un servidor propio.

## Un solo campo para nombrar el territorio

La primera decisión fue no obligar a nadie a elegir entre pestañas ni modos. Hay una única caja de búsqueda, y en ella caben formas muy distintas de referirse a un lugar:

- una dirección o un portal, como `Calle Plata 2` o `Avenida de Medina Azahara 1`;
- un lugar conocido, como `Plaza de las Tendillas`;
- una referencia catastral de catorce posiciones, como `6250102UG4965S`;
- un par de coordenadas en WGS84 (longitud, latitud) o en UTM 30N, que se traducen en la dirección más próxima.

El buscador interpreta la consulta, propone candidatos y solo localiza en el mapa cuando el resultado se ha resuelto con una geometría verificable. Mientras se escribe, una segunda línea de cada sugerencia añade contexto: si es un portal, una calle o un topónimo, el código postal, el municipio y, cuando existe, la referencia catastral.

![Panel de ayuda del buscador con ejemplos de direcciones, referencias catastrales y coordenadas](/media/cuaderno/buscador-cordoba-cartociudad/buscador-01-ayuda.jpg)

<small>La ayuda contextual reúne ejemplos de las distintas formas de búsqueda y recuerda que el ámbito se limita al término municipal de Córdoba.</small>

Detrás de esa aparente sencillez hay una regla importante: **el buscador no inventa resultados**. Si el servicio no devuelve una entidad reconocible o la ubicación queda fuera del municipio, la herramienta lo dice y no dibuja nada en el mapa.

## La API REST pública de CartoCiudad

El corazón del buscador es el servicio de geocodificación de **CartoCiudad**, impulsado por el Instituto Geográfico Nacional (IGN). Se trata de una API REST pública, accesible sin clave y pensada para resolver direcciones y entidades geográficas de España.

Para este proyecto nos interesan tres capacidades:

1. **Buscar candidatos** a partir de un texto libre, con filtros administrativos.
2. **Resolver el candidato elegido** y obtener su geometría, ya sea un punto, una línea o una superficie.
3. **Geocodificar a la inversa**: a partir de unas coordenadas, devolver la dirección o entidad más próxima en un radio de unos 350 metros.

La API también resuelve **referencias catastrales**. En ese caso, el geocodificador consulta internamente el servicio de la Dirección General del Catastro y devuelve la dirección y las coordenadas asociadas a la parcela. Nosotros enviamos la referencia y recibimos un resultado que podemos representar como cualquier otro.

Que la API sea pública y funcione directamente desde el navegador encaja con la arquitectura estática de Qurtuba GeoHub: no hay backend, ni proxy, ni base de datos propia. El buscador consulta el servicio en el momento y muestra la respuesta. Tampoco almacenamos ni replicamos los datos de CartoCiudad: la herramienta es una ventana a un servicio externo, con su procedencia y sus condiciones de uso.

![Lista de sugerencias para la búsqueda calle plata 2](/media/cuaderno/buscador-cordoba-cartociudad/buscador-02-sugerencias.jpg)

<small>Siete sugerencias para `calle plata 2`. Cada una indica la tipología, el código postal, el municipio y, cuando está disponible, la referencia catastral.</small>

## De la sugerencia al resultado

El flujo es el de un buscador al uso, pero adaptado al mapa. Al escribir se lanzan consultas con una pequeña espera para no saturar el servicio; las peticiones anteriores se cancelan cuando la consulta cambia. El resultado es una lista breve de candidatos, ordenada por similitud, en la que el usuario decide.

Al seleccionar una sugerencia, el buscador resuelve esa entidad concreta y vuela hasta ella. La vista 2D dibuja la geometría con un trazo verde y muestra una ficha compacta con el nombre, la tipología y el contexto. Esa ficha permite volver a abrir el buscador para cambiar la selección, copiar los datos o eliminar el resultado del mapa.

![Plaza de las Tendillas localizada y resaltada sobre la ortofotografía](/media/cuaderno/buscador-cordoba-cartociudad/buscador-03-resultado.jpg)

<small>La Plaza de las Tendillas aparece delimitada por su geometría y acompañada de una ficha con la tipología y el código postal.</small>

La ficha y el resaltado no son un adorno: resuelven el problema inicial. Ya no hay que buscar a ojo un número de portal en una imagen aérea; el mapa dice exactamente dónde está y permite comprobar el entorno.

## Los datos del resultado y el enlace al Catastro

Además de la ficha, al pasar el puntero sobre el resultado se despliega un globo con la información que devuelve CartoCiudad: municipio, código postal, número, tipo de vía, referencia catastral y coordenadas. No mostramos campos vacíos ni completamos huecos con datos inventados; si el servicio no devuelve un atributo, simplemente no aparece.

![Globo con los datos del resultado de Avenida Mozarabes 19](/media/cuaderno/buscador-cordoba-cartociudad/buscador-04-popup.jpg)

<small>El globo reúne los datos disponibles del portal y ofrece dos acciones: copiar el resultado y abrir la parcela en la Sede Electrónica del Catastro.</small>

El texto se puede copiar en un solo gesto, algo útil cuando se está preparando un informe o una ficha. Y cuando existe una referencia catastral válida, aparece un acceso directo a la **Sede Electrónica del Catastro**. Ese enlace abre la información de la parcela y la lista de sus inmuebles, no una unidad concreta, porque una parcela puede contener varias. La decisión es deliberada: no duplicamos datos del Catastro ni asumimos su mantenimiento; llevamos al usuario a la fuente oficial.

![Resultado de una referencia catastral con el acceso a la Sede Electrónica del Catastro](/media/cuaderno/buscador-cordoba-cartociudad/buscador-05-catastro.jpg)

<small>Una referencia catastral se resuelve como un portal más, con su dirección y su geometría, y conserva el acceso a la parcela en la Sede Electrónica.</small>

## El mismo resultado en 3D

El visor combina la ortofotografía 2D con una composición 3D de teselas PNOA. El buscador también funciona allí: al cambiar de vista, el resultado se representa por encima del terreno y de los edificios, de modo que la localización se mantiene aunque cambie la perspectiva.

![Resultado del buscador resaltado sobre la vista 3D del PNOA](/media/cuaderno/buscador-cordoba-cartociudad/buscador-06-3d.jpg)

<small>El polígono del resultado se dibuja sobre la composición 3D para conservar la referencia espacial al cambiar de vista.</small>

No se trata de una nueva búsqueda ni de un cálculo distinto: es el mismo resultado, representado con las capas adecuadas para que siga siendo visible cuando el mapa deja de ser plano.

## Qué hemos aprendido

Trabajar con un geocodificador público enseña varias cosas que conviene contar sin tecnicismos:

- **Una sugerencia no es una certeza.** El servicio propone; la persona elige. Por eso mostramos varias opciones y no localizamos automáticamente la primera.
- **El contexto importa.** Dos direcciones pueden parecerse mucho. La segunda línea de cada candidato (tipología, código postal, municipio, referencia) ayuda a distinguirlas antes de seleccionar.
- **El ámbito territorial hay que acotarlo.** Limitamos las búsquedas a la envolvente del municipio de Córdoba y rechazamos las coordenadas que quedan fuera. Es un filtro aproximado, suficiente para esta fase, pero no sustituye a una comprobación catastral o administrativa.
- **Un servicio externo también forma parte del producto.** Si CartoCiudad no responde, el buscador debe explicarlo con claridad y no dejar al usuario con la sensación de que el mapa está roto.
- **La sencillez se construye con detalles.** Abrir el panel con el foco en el campo, cerrar con Escape, devolver el foco al botón, mostrar el estado de la búsqueda o permitir copiar el resultado son pequeñas decisiones que hacen que la herramienta se sienta terminada.

## Límites y siguientes pasos

El buscador cubre la primera necesidad: localizar direcciones, portales, referencias catastrales y coordenadas en Córdoba. Quedan cosas por revisar y por decidir.

Por un lado, la geocodificación masiva de ficheros CSV, que CartoCiudad también ofrece, se ha evaluado pero no se ha integrado en esta herramienta. Merece una feature independiente, con su propio diseño y sus propias garantías. Por otro, la dependencia de un servicio público obliga a seguir de cerca su disponibilidad y sus condiciones de uso, y a mantener mensajes de error comprensibles.

También queda trabajo de accesibilidad y de comportamiento en pantallas pequeñas. Este artículo queda en borrador precisamente para eso: para contrastar el relato con la herramienta antes de darlo por cerrado.

## Recursos

- [CartoCiudad](https://www.cartociudad.es/): servicio de geocodificación y visor.
- [CartoCiudad en GitHub](https://github.com/IDEESpain/Cartociudad): documentación de la API REST y del servicio de geocodificación.
- [Instituto Geográfico Nacional](https://www.ign.es/): origen de la cartografía y de la ortofotografía PNOA.
- [Sede Electrónica del Catastro](https://www1.sedecatastro.gob.es/): consulta oficial de parcelas e inmuebles.
- [Repositorio de Qurtuba GeoHub](https://github.com/sigdeletras/qurtuba-geohub).

---

<small>Las capturas corresponden a la versión de desarrollo del visor en diciembre de 2026. La ortofotografía es del PNOA (IGN, CC BY 4.0, SCNE) y las teselas 3D proceden de IDEE.</small>
