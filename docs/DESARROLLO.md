# Misión pintura por dentro

Cómo está hecho el juego, para quien quiera tocar el código. Si solo quieres jugar, vuelve al [README](../README.md).

## Empezar

- `npm install`: la primera vez.
- `npm run phone`: abre en el móvil (misma wifi) la URL "Network" y acepta el aviso del certificado.
- `npm test`: tests de reglas.
- `npm run test:rooms`: tests de salas y contadores con el emulador de Firebase (necesita Java 25 o posterior).

## Salas para varios móviles

Necesitan un proyecto de Firebase propio con acceso anónimo y Realtime Database. Copia `.env.example` a `.env.local` y rellena la configuración de la app web. Sin ella solo se puede jugar con un móvil.

## Privacidad

El texto para los jugadores está en `public/legal.html`. Si cambia lo que se guarda o se envía, hay que actualizarlo.

- Las imágenes de la cámara ni se envían ni se guardan. En la batalla de pintura, el propio móvil las analiza para saber si hay una persona en la mira, pero no quién es.
- Una sala son solo sus jugadores: color, aciertos y si están listos desaparecen de Firebase cuando salen o se desconectan.
- El récord, las monedas, las pistolas, el álbum, las mascotas con sus accesorios, los retos y si la música está quitada se guardan solo en cada móvil. El récord es el mejor resultado de los equipos en los que ha jugado.
- El usuario anónimo se borra al pulsar «Salir». Si se cierra el navegador sin salir, queda un identificador aleatorio con sus fechas.
- Se cuenta cuántas veces se abre y se juega cada día, sin saber quién (`src/playCount.js`). Solo cuenta en la web publicada.
- La cabecera `Content-Security-Policy` de `firebase.json` solo permite conectar con la propia web y con Firebase.

## Publicar en Firebase

`npm run deploy` pasa los tests y publica la web, las reglas de la base de datos y el acceso anónimo en el proyecto `mision-pintura` (https://mision-pintura.web.app). Ese proyecto es solo para este juego: el despliegue reemplaza sus reglas.

También se publica solo al subir cambios a `main`, si pasan los tests (`.github/workflows/deploy.yml`). Las propuestas de cambio solo pasan los tests. GitHub no guarda ninguna clave de Google: el proyecto de Google solo deja entrar a ese archivo, en la rama `main` de este repositorio. El acceso anónimo solo se publica con `npm run deploy`.

## Cuánto se juega

Los totales están en la consola de Firebase, en Realtime Database, dentro de `counts`: por día (hora universal), `opened` (veces que se abre), `solo`, `friends` y `duel` (partidas empezadas), y `solo-finished`, `friends-finished` y `duel-finished` (partidas que llegan a los resultados). Con amigos solo cuenta el móvil que empieza: si sale antes, la partida queda sin acabar. El duelo láser va aparte: `laser-opened`, `laser-practice` (prácticas empezadas), `laser` y `laser-finished`; si el rival se va, el duelo queda sin acabar. Son aproximados: cualquiera podría sumar de más, pero solo de uno en uno y en el día de hoy. Las reglas de Firebase no saben dar formato a una fecha, así que `database.rules.json` la calcula con cuentas a partir de la hora del servidor; `tests/countsRule.test.js` las comprueba día a día hasta 2099.

## Monstruos compartidos

- Durante la cuenta atrás todos apuntan al mismo sitio, y esa dirección pasa a ser el frente en cada móvil (`src/eye.js`).
- Los móviles solo comparten la hora de inicio y a qué monstruo ha dado cada disparo, cuándo y con qué color. Con eso, cada uno calcula la misma batalla (`src/battle.js`, `src/monsters.js`).
- Se comparte la dirección, no el punto exacto de la habitación, así que hay que jugar juntos.

## Batalla de pintura

- Cualquier persona en la mira es el rival, porque solo juegan 2. Por eso nadie más debe ponerse en medio.
- La encuentra YOLO26 nano (`public/models/yolo26n-320.onnx`, de Ultralytics, AGPL-3.0) en el cuadrado de la imagen que rodea la mira (`src/people.js`).
- Cada móvil mide si va más rápido con el procesador o con la gráfica (`src/personFinder.worker.js`). Algunas gráficas calculan mal sin avisar, así que solo se usa si su resultado coincide con el del procesador.
- Para usar varios núcleos, la página necesita las cabeceras `Cross-Origin-*` de `firebase.json`.
- Los móviles comparten a quién ha dado cada disparo y cuándo, y cada uno calcula el mismo resultado (`src/duel.js`).

## Duelo láser

Modo aparte para dos jugadores mayores, sin monstruos ni monedas. Se abre añadiendo `?laser` a la dirección.

- Tiene su propia página (`laser.html`) y su propio código (`src/laser/`). Del otro juego solo usa las salas, la navegación, la búsqueda de personas y utilidades generales.
- Viaja por las salas como una batalla de pintura (`duel`), así que no necesita reglas nuevas en la base de datos. Cada acierto es un número con el rival, el arma y si fue a la cabeza (`src/laser/weapons.js`).
- Los dos móviles deben entrar con `?laser`: el otro modo no entiende esos aciertos.
- Quien abate al rival gana la ronda y un punto. Si se acaba el tiempo, el punto es de quien haya hecho más daño; si empatan, decide el siguiente impacto (`src/laser/match.js`).
- Quien crea el duelo elige los puntos para ganar y el tiempo por ronda (`src/laser/settings.js`). Viajan como un acierto en el instante 0.
- Cada jugador ve solo su propia vida y su escudo, nunca los del rival. Lo único que se nota es cuándo se le rompe el escudo.
- Entre rondas hay 8 segundos para separarse y cambiar de arma, y los dos empiezan completos. Dentro de una ronda solo vuelve el escudo, tras 5 segundos sin recibir.
- Si alguien sale del duelo, o pierde la conexión más de 10 segundos, gana quien se queda.

## Monedas, pistolas, álbum y retos

- Vencer monstruos da monedas para comprar pistolas en la tienda (`src/weapons.js`). Un monstruo dorado dobla el daño de todos durante unos segundos.
- Al terminar, los monstruos vencidos caen en un bote tan grande como el récord (`src/heap.js`), que revienta si lo baten (`src/jar.js`). La altura es aproximada: manda el número.
- La batalla de pintura no da monedas y siempre usa la pistola clásica.
- Las pistolas son distintas, no mejores: si se cambia una, hay que comprobar que siguen igualadas.
- El álbum colecciona especies, algunas raras, y versiones gigantes y brillantes (`src/species.js`). Está dividido en colecciones, y cada una da monedas al completarla. Al completar todas las especies se gana la pistola Arcoíris, que no se vende.
- Al tocar un monstruo del álbum se ve en 3D (`src/monsterViewer.js`) con su truco (`src/tricks.js`) y se puede elegir de mascota. De los que faltan solo se ven la silueta y una pista. «¡Haz tu truco!» juega una batalla corta con las reglas de la misión (`src/trickDemo.js`, `src/trickStage.js`), así que un monstruo nuevo solo necesita sus dos frases y, si su truco tarda en verse, cuándo empezar a pintarlo. Durante la misión reacciona a lo que pasa (`src/petMood.js`), y cada colección celebra a su manera, pero no ayuda ni cambia la batalla.
- `tests/winnable.test.js` juega contra cada monstruo raro y cada jefe como un niño torpe (`tests/childPlayer.js`), y comprueba que se pueden vencer a tiempo.
- Además hay mascotas especiales, que no se cazan (`src/pets.js`). Un jefe vencido deja un huevo si no hay otro ni ha nacido ya su bebé, y nace tras tres misiones llevándolo de mascota. Las de temporada llegan al terminar una misión en sus fechas y se quedan. Todas las mascotas crecen con las misiones que hacen juntos.
- La mascota puede llevar un accesorio en cada sitio: cabeza, ojos y cuello (`src/accessories.js`). Son solo de adorno.
- Cada misión dura 80 segundos y su jefe llega en el 40 (`src/battle.js`). Al principio sale uno de los tres primeros. Al vencerlos aparecen, de dos en dos, los que tienen truco: Reina Globo y Glotón, Trillizos (solo con amigos) y Tarta, Dormilón y Espejo. Después, de tres en tres: Matrioska, Don Chistera y Oveja; Gusanón, Rey Pelota y Huevo Misterioso; Doña Invisible y Dos Caras, que también es solo con amigos (`src/bosses.js`). Lo elige el móvil que empieza la misión. Los retos valen para todo el equipo y salen de tres en tres (`src/challenges.js`).
- Todo se guarda solo en cada móvil (`src/wallet.js`).

## Pantallas

- El botón «atrás» del navegador vuelve a la pantalla anterior, y durante la partida hay que pulsarlo dos veces (`src/navigation.js`).
- La tienda y el álbum se abren desde el inicio, sin cámara ni sala.

## Sonidos

- Son grabaciones CC0 (dominio público). Autor, enlace y cambios de cada una en `src/sounds/CREDITS.md`.
- Para añadir una versión de un sonido basta con dejar otro archivo numerado (`shot-4.mp3`): el juego las alterna (`src/sound.js`).

## Música

- Se compone mientras suena, sin ningún archivo (`src/musicComposer.js`, `src/music.js`).
- Solo suena en los menús. En las salas y en la partida no, porque varios móviles juntos no irían a la vez.
