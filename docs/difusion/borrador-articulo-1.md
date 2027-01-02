---
title: "Por qué he construido Qurtuba GeoHub"
slug: por-que-qurtuba-geohub
date: 2027-01-01
description: "De un mapa de los Patios en 2015 a una plataforma abierta con los datos geográficos de Córdoba: de dónde viene Qurtuba GeoHub, qué se puede hacer hoy y qué le falta."
author: "Patricio Soriano Castro"
status: draft
tags:
  - cordoba
  - datos-abiertos
  - datos-geoespaciales
  - gemelo-digital
  - inteligencia-artificial
cover: /media/aplicaciones/explorador-960.webp
cover_alt: "Explorador de Qurtuba GeoHub con datos abiertos sobre el mapa de Córdoba"
---

Revisando las entradas antiguas de mi ya desfasado blog, SIGdeletras, me he dado cuenta de que en 2015 ya me rondaba la cabeza la idea de hacer públicos y accesibles los datos de mi ciudad. Aquel año publiqué un [mapa del Festival de los Patios](https://sigdeletras.com/2015/mapa-del-festival-de-los-patios-de-cordoba-2015-con-cartodb/) con los 48 patios participantes, los principales monumentos y museos y las fuentes donde beber agua. Estas últimas las tuve que sacar de OpenStreetMap, porque no las encontré en ninguna otra base de datos geográfica.

Por entonces también hacía pruebas en OpenGeoCórdoba con mapas de los barrios y de las vías ciclistas. Un año después participé en un encuentro sobre la transformación digital de Córdoba, en el que propuse reabrir el portal de datos abiertos de la ciudad. De allí salió otra entrada en la que repasaba [todas las propuestas que necesitaban información geográfica](https://sigdeletras.com/2016/geoacciones-para-la-transformacion-digital-de-cordoba/), desde la movilidad hasta los huertos urbanos.

Más de diez años después de aquel mapa, he retomado la idea con Qurtuba GeoHub, una plataforma abierta para consultar los datos geográficos de Córdoba.

## Datos públicos, pero repartidos

Mucho ha cambiado desde 2015. El Ayuntamiento tiene un [portal de datos abiertos](https://datosabiertos.cordoba.es/ckan/) con información muy variada sobre la ciudad: aparcamientos, paradas de taxi, colegios, bibliotecas, zonas verdes, monumentos e incluso los patios. También están, ahora sí, las fuentes de agua para beber, con 674 puntos localizados.

En la Junta de Andalucía, el [Instituto de Estadística y Cartografía](https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/) ofrece el callejero de toda la comunidad y los [Datos Espaciales de Referencia (DERA)](https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/datos-espaciales-de-referencia-de-andalucia-dera), una colección de capas que va del relieve y los ríos a las carreteras y los servicios públicos. La Junta tiene además su propio [portal de datos abiertos](https://www.juntadeandalucia.es/datosabiertos/portal/), con un catálogo general y API para consultar algunos datos directamente, como los del registro de turismo.

El Catastro es otra fuente clave: permite [descargar por municipios](https://www.catastro.hacienda.gob.es/webinspire/index.html) las parcelas, los edificios y las direcciones en formatos que se pueden abrir con un programa SIG. Del Instituto Geográfico Nacional procede el modelo de la ciudad en 3D, y en su [Centro de Descargas](https://centrodedescargas.cnig.es/CentroDescargas/) hay también mapas, fotografías aéreas actuales e históricas y datos del relieve. La Diputación, por su parte, cuenta con un [geoportal](https://www.dipucordoba.es/contenido-de-area/geoportal-de-la-diputacion-de-cordoba/) para la provincia.

El problema es que cada dato está en un sitio. Hay que saber que existe, buscarlo, descargarlo y, muchas veces, abrirlo con un programa específico. Quienes trabajamos con datos geográficos y Sistemas de Información Geográfica (SIG), vamos, con mapas, estamos acostumbrados, pero para el resto de la gente es casi como si no estuviera publicado. Yo no he encontrado ninguna web que reúna toda esta información sobre un mapa de Córdoba, y por eso he querido hacerla.

Mi intención es que cualquiera pueda encontrar estos datos, verlos y reutilizarlos sin ser especialista. Y si lo es, también: tendrá a mano la fuente, la licencia y la descarga de cada capa. A más largo plazo, me gustaría que la plataforma se fuera acercando a un gemelo digital de la ciudad, y contar en este Cuaderno cómo lo voy haciendo.

## Qué se puede hacer ya

Lo primero es ver qué hay. A fecha de lanzamiento, en enero de 2027, el [catálogo](https://sigdeletras.com/qurtuba-geohub/catalogo.html) reúne un total de 187 recursos, es decir, capas de información que se pueden ver en el mapa. Están agrupados en 29 conjuntos de datos, y en cada uno se indica quién lo publica y con qué licencia. Todo se puede descargar o abrir en el [Explorador](https://sigdeletras.com/qurtuba-geohub/visor.html), un mapa en el que también puedes medir distancias y superficies o buscar una dirección, gracias a la incorporación de [CartoCiudad](https://www.cartociudad.es/), el servicio público de direcciones del Instituto Geográfico Nacional.

![Explorador de Qurtuba GeoHub con datos abiertos sobre el mapa de Córdoba](/media/aplicaciones/explorador-960.webp)

El [Gemelo urbano](https://sigdeletras.com/qurtuba-geohub/gemelo.html) se centra en los edificios. Los muestra en 2D y 3D con información del Catastro, como el uso o el año de construcción, y añade gráficos para hacerse una idea de cada zona. Por ahora están el distrito Noroeste, el núcleo de Santa Cruz y el polígono industrial de Las Quemadas.

![Gemelo urbano de Qurtuba GeoHub con los edificios del distrito Noroeste en 3D, coloreados según su uso](/media/aplicaciones/gemelo-urbano-960.webp)

Y si solo te apetece dar una vuelta por la ciudad desde el aire, puedes hacerlo en la [Vista aérea 3D](https://sigdeletras.com/qurtuba-geohub/vista-aerea-3d.html), que muestra el servicio de teselas 3D publicado por el Instituto Geográfico Nacional: un modelo de la ciudad creado a partir de fotografías aéreas, que se va cargando por piezas a medida que te mueves.

![Vista aérea 3D de Córdoba en Qurtuba GeoHub](/media/aplicaciones/vista-aerea-3d-960.webp)

El acceso es libre y no hace falta registrarse. Queda bastante por hacer: todavía no hay sensores ni datos en tiempo real, y los edificios en 3D solo cubren una parte de Córdoba. Además, cada dato es tan reciente como la fuente de la que procede, así que para cualquier trámite conviene acudir siempre al organismo oficial.

## De la idea a la plataforma

Sin duda, la irrupción de la inteligencia artificial ha sido clave. Es la herramienta que me ha permitido poner en marcha yo solo una plataforma como esta. Eso sí, siempre bajo mi supervisión y atendiendo a lo que quiero que sea Qurtuba GeoHub. La IA me ayuda a analizar, programar y probar; qué se hace, con qué datos y cuándo está listo para publicarse lo decido yo. *Human in the loop*, lo llaman, aunque puede llegar a ser agotador. Pero de eso ya hablaré en otra entrada. Mientras tanto, en [Cómo se construye Qurtuba](https://sigdeletras.com/qurtuba-geohub/como-se-construye.html) explico el proceso con más detalle.

El proyecto también es fruto del curso de IA de DevExpert, que he realizado impulsado por [Geoinnova](https://geoinnova.org/), la empresa en la que soy responsable del Área de SIG y Desarrollo. Lo aprendido nos está sirviendo para mejorar el uso de la IA dentro del equipo de desarrollo. Mi trabajo allí, dirigiendo proyectos para organizaciones públicas y privadas, completa además la visión con la que afronto una iniciativa como Qurtuba: me recuerda a diario que detrás de un buen visor tiene que haber datos fiables y alguien que los necesite.

Lo digo porque hoy casi cualquiera puede publicar un visor 3D espectacular. Es lo que muchos pensarán al ver la plataforma, e incluso que se queda corta frente a las representaciones tan realistas que se están consiguiendo. Aun así, yo prefiero aplicar mis años de experiencia a los datos de una ciudad que conozco, explicar de dónde salen y reconocer sus límites.

Qurtuba GeoHub es un proyecto personal y sin ánimo de lucro. A mí me sirve para aprender, pero lo que más me gustaría es que fuera útil a la gente de Córdoba.

Si encuentras un error, echas algo en falta o conoces unos datos que deberían estar, [escríbeme por LinkedIn](https://es.linkedin.com/in/patriciosorianocastro). Y si te interesa el proyecto, estaré encantado de hablar de él donde sea. El código está disponible en [GitHub](https://github.com/sigdeletras/qurtuba-geohub). Si no sabes por dónde empezar, abre el Explorador y busca la fuente de agua que tienes más cerca de casa.

---

<small>Qurtuba GeoHub es una iniciativa personal, no oficial. Datos citados: fuentes de agua para beber, Ayuntamiento de Córdoba (CC BY 3.0). Las cifras del catálogo corresponden al 1 de enero de 2027. Las capturas son de la propia plataforma e incluyen la atribución de sus fuentes.</small>
