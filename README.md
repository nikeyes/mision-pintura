# Misión pintura

Juego web de realidad aumentada que detecta personas y objetos con la cámara del móvil.

- **Pinta a tus amigos:** de 1 a 4 niños en equipo, cada uno con su móvil.
- **Busca y pinta cosas:** de 1 a 4 niños en equipo buscan cosas de casa; las más pequeñas dan más puntos.
- **Pistas para tu equipo:** cada móvil muestra la pista de otro jugador, que hay que decirle en voz alta.

## Desarrollo

- `npm run phone`: abre en el móvil (misma wifi) la URL "Network" y acepta el aviso del certificado.
- `npm test`: tests de reglas.
- `npm run test:rooms`: tests de salas con el emulador de Firebase (necesita Java).

## Salas para varios móviles

Necesitan un proyecto de Firebase propio con acceso anónimo y Realtime Database. Copia `.env.example` a `.env.local` y rellena la configuración de la app web. Sin ella solo se puede jugar con un móvil.

## Privacidad

- Las imágenes se analizan en el móvil y no se envían ni se guardan.
- Una sala son solo sus jugadores: apodo, color, puntos y pista desaparecen de Firebase cuando salen o se desconectan.
- El usuario anónimo se borra al pulsar «Salir». Si se cierra el navegador sin salir, queda un identificador aleatorio con sus fechas.
- La cabecera `Content-Security-Policy` de `firebase.json` solo permite conectar con la propia web y con Firebase.

## Publicar en Firebase

`npm run deploy` pasa los tests y publica la web, las reglas de la base de datos y el acceso anónimo en el proyecto `mision-pintura` (https://mision-pintura.web.app). Ese proyecto es solo para este juego: el despliegue reemplaza sus reglas.

## Reconocimiento

Usa [YOLO26](https://github.com/ultralytics/ultralytics) entrenado con Objects365 (365 tipos de cosas), en el propio móvil:

- `yolo26s-365.onnx` en móviles con WebGPU, y `yolo26n-365.onnx`, que reconoce menos, en los demás.
- Se generan con `ultralytics` a partir de `yolo26s-objv1-150.pt` y `yolo26n-objv1-150.pt`, sin modificar: `yolo export format=onnx imgsz=416 opset=17`, y después se convierten a 16 bits con `onnxruntime.transformers.float16` (`keep_io_types=True`).
- `src/modelLabels.json` son los nombres del modelo en su orden, y `src/treasure.js` elige cuáles valen en el juego.

## Licencia

[AGPL-3.0](LICENSE), la misma que YOLO26.
