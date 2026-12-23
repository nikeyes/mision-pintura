# Misión pintura

Juego web de realidad aumentada que detecta personas y objetos con la cámara del móvil.

- **Pinta a tus amigos:** de 1 a 4 niños en equipo, cada uno con su móvil.
- **Busca y pinta cosas:** de 1 a 4 niños en equipo buscan cosas de casa; las más pequeñas dan más puntos.

## Desarrollo

- `npm run phone`: abre en el móvil (misma wifi) la URL "Network" y acepta el aviso del certificado.
- `npm test`: tests de reglas.
- `npm run test:rooms`: tests de salas con el emulador de Firebase (necesita Java).

## Salas para varios móviles

Necesitan un proyecto de Firebase propio con acceso anónimo y Realtime Database. Copia `.env.example` a `.env.local` y rellena la configuración de la app web. Sin ella solo se puede jugar con un móvil.

## Privacidad

- Las imágenes se analizan en el móvil y no se envían ni se guardan.
- Una sala son solo sus jugadores: apodo, color y puntos desaparecen de Firebase cuando salen o se desconectan.
- El usuario anónimo se borra al pulsar «Salir». Si se cierra el navegador sin salir, queda un identificador aleatorio con sus fechas.
- La cabecera `Content-Security-Policy` de `firebase.json` bloquea las estadísticas de uso que MediaPipe envía a Google.

## Publicar en Firebase

`npm run deploy` pasa los tests y publica la web, las reglas de la base de datos y el acceso anónimo en el proyecto `mision-pintura` (https://mision-pintura.web.app). Ese proyecto es solo para este juego: el despliegue reemplaza sus reglas.
