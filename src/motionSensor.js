import { PlayerError } from './playerError.js';

const PATIENCE_MS = 3000;
let latest;

/** Call it right after a tap, because iPhones only ask for permission then. */
export async function startMotionSensor() {
  const permission = await globalThis.DeviceOrientationEvent?.requestPermission?.();
  if (permission === 'denied') throw new PlayerError('Permite el sensor de movimiento para ver a los monstruos.');
  if (latest) return;
  await new Promise((resolve, reject) => {
    setTimeout(reject, PATIENCE_MS, new PlayerError('Este dispositivo no nota cómo se mueve. Prueba con un móvil.'));
    window.addEventListener('deviceorientation', (event) => {
      if (event.alpha === null) return; // Computers answer without any measure.
      latest = event;
      resolve();
    });
  });
}

export const phoneTurn = () => latest;
