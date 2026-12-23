# Misión pintura

Juego web de realidad aumentada que detecta personas con la cámara del móvil.

- **Misión pintura:** de 1 a 4 niños en equipo, cada uno con su móvil.
- **Caza del tesoro:** de 1 a 4 niños en equipo buscan cosas de casa; las más pequeñas dan más puntos.
- **Láser clásico:** un jugador.

## Desarrollo

- `npm run phone`: abre en el móvil (misma wifi) la URL "Network" y acepta el aviso del certificado.
- `npm test`: tests de reglas.
- `npm run test:rooms`: tests de salas con el emulador de Firebase (necesita Java).

## Salas para varios móviles

Necesitan un proyecto de Firebase propio con acceso anónimo y Realtime Database. Copia `.env.example` a `.env.local` y rellena la configuración de la app web. Sin ella solo se puede jugar con un móvil.

## Publicar en Firebase

`npm run deploy` pasa los tests y publica la web, las reglas de la base de datos y el acceso anónimo en el proyecto `mision-pintura` (https://mision-pintura.web.app). Ese proyecto es solo para este juego: el despliegue reemplaza sus reglas.
