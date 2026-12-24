import { MODEL_SIZE } from './detections.js';

/** Loads the model and returns a function that finds things in a square part of the video. */
export async function createDetector() {
  const worker = new Worker(new URL('./detector.worker.js', import.meta.url), { type: 'module' });

  const ask = (action, image) => new Promise((resolve, reject) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data: { result, error } }) => (error ? reject(new Error(error)) : resolve(result));
    worker.onerror = ({ message }) => reject(new Error(message));
    worker.postMessage({ action, image }, image ? [port2, image] : [port2]);
  });

  await ask('load');

  return async function detectTargets(video, { x, y, side }) {
    const size = { resizeWidth: MODEL_SIZE, resizeHeight: MODEL_SIZE };
    return ask('detect', await createImageBitmap(video, x, y, side, side, size));
  };
}
