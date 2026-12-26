import * as ort from 'onnxruntime-web/webgpu';
import engineCode from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url';
import engineBinary from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import { IMAGE_SIDE, agree, personInCrosshair } from './people.js';
import { seededRandom } from './seededRandom.js';

const MODEL = '/models/yolo26n-320.onnx';
const TIMED_RUNS = 4;

// Running apart from the page keeps the game smooth while the model thinks.
const context = new OffscreenCanvas(IMAGE_SIDE, IMAGE_SIDE).getContext('2d', { willReadFrequently: true });
const pixelCount = IMAGE_SIDE ** 2;
const input = new Float32Array(3 * pixelCount);
let session;

const actions = {
  /** Phones differ a lot, so use the fastest of the processor and the graphics card, if both calculate the same. */
  async load() {
    // Its own file, because each core starts by loading it again.
    ort.env.wasm.wasmPaths = { mjs: engineCode, wasm: engineBinary };
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency) : 1;
    drawBlocks();
    const processor = await tryOut('wasm');
    const graphics = await tryOut('webgpu').catch(() => undefined);
    const useGraphics = graphics && graphics.ms < processor.ms && agree(processor.answer, graphics.answer);
    session = (useGraphics ? graphics : processor).session;
    await (useGraphics ? processor : graphics)?.session.release();
    return { engine: useGraphics ? 'webgpu' : 'wasm', processorMs: processor.ms, graphicsMs: graphics?.ms };
  },
  async find(image) {
    context.drawImage(image, 0, 0);
    image.close();
    const { data } = context.getImageData(0, 0, IMAGE_SIDE, IMAGE_SIDE);
    for (let pixel = 0; pixel < pixelCount; pixel += 1) {
      for (let channel = 0; channel < 3; channel += 1) {
        input[channel * pixelCount + pixel] = data[pixel * 4 + channel] / 255;
      }
    }
    return personInCrosshair(await recognise(session));
  },
};

async function tryOut(engine) {
  const candidate = await ort.InferenceSession.create(MODEL, { executionProviders: [engine] });
  // The first run is slow, because it prepares everything.
  let answer = await recognise(candidate);
  const startedAt = performance.now();
  for (let run = 0; run < TIMED_RUNS; run += 1) answer = await recognise(candidate);
  return { session: candidate, answer, ms: Math.round((performance.now() - startedAt) / TIMED_RUNS) };
}

/** An image with shapes and colours, to have something to calculate. */
function drawBlocks() {
  const random = seededRandom(1);
  const colors = Array.from({ length: 3 * 64 }, random);
  for (let index = 0; index < input.length; index += 1) {
    const [channel, pixel] = [Math.floor(index / pixelCount), index % pixelCount];
    const block = Math.floor((pixel % IMAGE_SIDE) / 40) + 8 * Math.floor(pixel / IMAGE_SIDE / 40);
    input[index] = colors[channel * 64 + block];
  }
}

async function recognise(model) {
  const image = new ort.Tensor('float32', input, [1, 3, IMAGE_SIDE, IMAGE_SIDE]);
  const outputs = await model.run({ [model.inputNames[0]]: image });
  return outputs[model.outputNames[0]];
}

self.onmessage = async ({ data: { action, image }, ports: [reply] }) => {
  try {
    reply.postMessage({ result: await actions[action](image) });
  } catch (error) {
    reply.postMessage({ error: error.message });
  }
};
