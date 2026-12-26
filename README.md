# Misión pintura

Juego web de realidad aumentada para 1 a 4 niños. Juntos en el centro de la habitación, buscan monstruos de moco con el móvil y los pintan. Todos ven el mismo monstruo en la misma dirección y comparten su barra de vida.

## Desarrollo

- `npm run phone`: abre en el móvil (misma wifi) la URL "Network" y acepta el aviso del certificado.
- `npm test`: tests de reglas.
- `npm run test:rooms`: tests de salas con el emulador de Firebase (necesita Java).

## Salas para varios móviles

Necesitan un proyecto de Firebase propio con acceso anónimo y Realtime Database. Copia `.env.example` a `.env.local` y rellena la configuración de la app web. Sin ella solo se puede jugar con un móvil.

## Privacidad

- La cámara solo se usa de fondo: las imágenes no se analizan, ni se envían, ni se guardan.
- Una sala son solo sus jugadores: color y aciertos desaparecen de Firebase cuando salen o se desconectan.
- El récord se guarda solo en cada móvil: el mejor resultado de los equipos en los que ha jugado.
- El usuario anónimo se borra al pulsar «Salir». Si se cierra el navegador sin salir, queda un identificador aleatorio con sus fechas.
- La cabecera `Content-Security-Policy` de `firebase.json` solo permite conectar con la propia web y con Firebase.

## Publicar en Firebase

`npm run deploy` pasa los tests y publica la web, las reglas de la base de datos y el acceso anónimo en el proyecto `mision-pintura` (https://mision-pintura.web.app). Ese proyecto es solo para este juego: el despliegue reemplaza sus reglas.

## Batalla compartida

- Durante la cuenta atrás todos apuntan al mismo sitio, y esa dirección pasa a ser el frente en cada móvil (`src/eye.js`).
- Los móviles solo comparten la hora de inicio y a qué monstruo ha dado cada disparo, y cuándo. Con eso, cada uno calcula la misma batalla (`src/battle.js`, `src/monsters.js`).
- Se comparte la dirección, no el punto exacto de la habitación, así que hay que jugar juntos.

## Licencia

[AGPL-3.0](LICENSE).
