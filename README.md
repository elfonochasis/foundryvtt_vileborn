[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/B0B83H7BQ)

# Vileborn para Foundry VTT

> **No oficial.** Sistema hecho por un aficionado, sin relación con la editorial. *Vileborn* y sus textos pertenecen a sus autores y editoriales; para jugar necesitas los manuales originales. El sistema lo recuerda al iniciar un mundo.

[![Última versión](https://img.shields.io/github/v/release/elfonochasis/foundryvtt_vileborn?label=versi%C3%B3n)](https://github.com/elfonochasis/foundryvtt_vileborn/releases/latest)
![Foundry v13–v14](https://img.shields.io/badge/Foundry-v13%20%E2%80%93%20v14-orange)
[![Descargas](https://img.shields.io/github/downloads/elfonochasis/foundryvtt_vileborn/total?label=descargas)](https://github.com/elfonochasis/foundryvtt_vileborn/releases)

Sistema no oficial para jugar a *Vileborn: Abraza tu Oscuridad*, de Claudio Pustorino, en **Foundry VTT v14**, compatible con v13. Interfaz en español, según la edición de Devir. Hace falta el manual.

![Hoja de personaje](docs/capturas/hoja.jpg)

## Instalación

En Foundry VTT: **Configuración → Sistemas de juego → Instalar sistema** y pega la URL de manifiesto:

```
https://github.com/elfonochasis/foundryvtt_vileborn/releases/latest/download/system.json
```

Cada commit en `main` publica una versión nueva y Foundry avisa de la actualización.

La [wiki](https://github.com/elfonochasis/foundryvtt_vileborn/wiki) explica cómo se usa el sistema en Foundry: la hoja, las tiradas, las herramientas del director y los ajustes.

## La hoja

Sigue la composición de la hoja oficial: la figura en el centro, los enfoques en arco, personalidad y entrenamiento en el anillo y la herencia bajo la línea del suelo. La tinta de tu herencia entra por los bordes con cada casilla que marcas y se retira cuando cedes a tu impulso. Las decisiones están en [`DESIGN.md`](DESIGN.md).

- **Clic** en un enfoque para una prueba y en su **escudo** para reaccionar. **Mayús+clic** tira sin diálogo, con dificultad 5.
- Los penalizadores y ventajas activos se ven sobre cada enfoque.
- **Clic** en un estado o una herida aplica la regla completa (estado repetido, aptitudes que lo evitan, fuera de juego). **Mayús+clic** solo marca.
- **Avances:** al marcar una mejora se elige y se aplica.
- **Arrastra** dones, aptitudes y recursos a la barra de macros.

![Metamorfo con la marea alta](docs/capturas/hoja-metamorfo.jpg)

La **creación guiada** lleva por trasfondo, herencia y toques finales, con todo al azar si quieres, tablas de nombres, rasgos y sucesos, y creación libre.

![Creación](docs/capturas/creacion.jpg)

## En la mesa

![Tarjetas de chat](docs/capturas/chat.jpg)

- **Pruebas:** dados por personalidad y entrenamiento, dificultad con el modificador del reto, ventaja y desventaja, ayudar y entorpecer, enfrentamientos y choques. El don de la experiencia guarda 1, 2 o 3 dados según el acto.
- **Después de tirar**, desde la tarjeta: repetir con ventaja, guardar un dado igual, usar un lazo sobre la tirada de otro, gastar un éxito en curar o marcarlo en el reto. La Oscuridad reparte cada complicación con un clic.
- **Dado oscuro:** débil, normal o fuerte; la tabla del vilipendiado; o como dado propio al explorar la herencia.
- **63 dones y 28 aptitudes** con sus efectos: bonificadores, inmunidades, efectos secundarios, éxitos automáticos y reacciones sin tirar. Los que dependen de la situación se preguntan en el diálogo.
- **Impulso, motivaciones, lazos y ensueño**, con sus tres métodos, adicción, abstinencia y fabricación.
- **Turnos:** una ventana para todos con quién ha actuado. Se marca sola al tirar.

![Diálogos](docs/capturas/dialogos.jpg)

## Mesa de la Oscuridad

En los controles de token: acto, estado del grupo, peticiones de reacción, tentar impulsos, abstinencia, fin de escena y de sesión, reto en juego y complicaciones guardadas.

![Mesa de la Oscuridad y turnos](docs/capturas/mesa.jpg)

Los **24 retos** llevan su progreso, dificultades, dado oscuro y detonantes. Al marcar una casilla roja se piden las reacciones y se aplican sus efectos; se puede desactivar en los ajustes. Los bestiales regeneran lo que no se les hizo con plata, dones o herencias.

![Retos](docs/capturas/reto.jpg)

## Compendios

7 trasfondos con 28 aptitudes, 7 herencias con 63 dones, 11 recursos, 21 vilipendiados y 3 retos, 23 personajes secundarios, Raphaël como ejemplo, 12 tablas y una pantalla de reglas. Cada entrada indica su página. Los efectos están resumidos: el texto completo está en el manual.

## Ilustraciones y páginas de tu manual

El sistema no reparte las ilustraciones ni los textos del libro. Si tienes el PDF, en **Configurar ajustes → Vileborn → Importar de tu manual** se sacan de él, en tu ordenador:

- las figuras de las siete herencias y de los vilipendiados, recortadas, para las hojas y las fichas, y los objetos de los trasfondos;
- las páginas, como diarios: reglas y mundo de Egas para todos, campañas y retos solo para la Oscuridad.

## Cómo resuelve el sistema lo que el manual deja abierto

- **Dado oscuro de un reto:** se aplica solo el tramo más alto que alcanza la tirada.
- **Estados y reacciones:** el -1 de la ansiedad y el agotamiento se aplica a las pruebas, que es lo que dice su texto, no a las reacciones.
- **Desventaja con varios éxitos:** se repite el más alto, como en el ejemplo de la página 115.
- **Explorar la herencia:** los modificadores se suman también al d12 cuando cuenta como dado propio, pero no para ver si causa la complicación.
- **Ensueño inhalado:** el ejemplo del tercer acto tira 1d10; se usa el 1d12 de la página 139.
- **Una dosis al empezar cada misión** (segundo acto): la recibe quien no tenga ninguna.
- **Piel de roble** dura hasta gastar las dos heridas, porque el manual no pone otro límite.
- **Personajes pregenerados:** el manual anuncia siete, pero solo trae las estadísticas de Raphaël.

## Traducir

Todo el texto del sistema está en `lang/es.json`. Para traducirlo, copia ese archivo como `lang/xx.json` (con el código del idioma), traduce los textos sin tocar las claves ni lo que va entre llaves, como `{nombre}`, y añádelo a `languages` en `system.json`. Los pasos y detalles están en la [wiki](https://github.com/elfonochasis/foundryvtt_vileborn/wiki/Traducir). Las traducciones son bienvenidas como *pull request*.

## Soporte y otros sistemas

En **Configurar ajustes → Vileborn → Soporte y otros sistemas**, o en la sección **Soporte y comunidad** de la barra lateral:

- **Informar de un error:** abre una [incidencia en GitHub](https://github.com/elfonochasis/foundryvtt_vileborn/issues) o un correo con el diagnóstico ya relleno.
- **Más sistemas y módulos:** el [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt), con el manifiesto de cada uno.

## Desarrollo

```
npm install
npm run check   # archivos, iconos y acciones que se citan
npm test        # reglas con los ejemplos del manual y una partida simulada
npm run packs   # compila los compendios
```

El contenido está en `module/trasfondos.mjs`, `module/herencias.mjs` y `tools/retos.mjs`.

## Licencia

Código bajo MIT. *Vileborn* © 2025 Horrible Games S.r.l.; edición española de Devir. Proyecto de aficionados, gratuito y sin relación con ellos. Arte y tipografías, en [`assets/CREDITOS.md`](assets/CREDITOS.md).
