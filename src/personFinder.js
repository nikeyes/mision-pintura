/** Loads the model and returns a function that finds the person in the middle of a square image. */
export async function createPersonFinder() {
  const worker = new Worker(new URL('./personFinder.worker.js', import.meta.url), { type: 'module' });

  const ask = (action, image) => new Promise((resolve, reject) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data: { result, error } }) => (error ? reject(new Error(error)) : resolve(result));
    worker.onerror = ({ message }) => reject(new Error(message));
    worker.postMessage({ action, image }, image ? [port2, image] : [port2]);
  });

  console.info('Person finder', await ask('load'));
  return (image) => ask('find', image);
}
