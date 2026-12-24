import * as ort from 'onnxruntime-web/webgpu';
import { MODEL_SIZE, readDetections } from './detections.js';
import labels from './modelLabels.json';

// Running apart from the page keeps the game smooth while the model thinks.
const canvas = new OffscreenCanvas(MODEL_SIZE, MODEL_SIZE);
const context = canvas.getContext('2d', { willReadFrequently: true });
const pixelCount = MODEL_SIZE ** 2;
const input = new Float32Array(3 * pixelCount);
let session;

const actions = {
  async load() {
    // Phones without a usable graphics card need the small model, which recognises less.
    session = await ort.InferenceSession.create('/models/yolo26s-365.onnx', { executionProviders: ['webgpu'] })
      .catch(() => ort.InferenceSession.create('/models/yolo26n-365.onnx', { executionProviders: ['wasm'] }));
    // The first run is slow, so do it before the game starts.
    await recognise();
  },
  async detect(image) {
    context.drawImage(image, 0, 0);
    image.close();
    const { data } = context.getImageData(0, 0, MODEL_SIZE, MODEL_SIZE);
    for (let pixel = 0; pixel < pixelCount; pixel += 1) {
      for (let channel = 0; channel < 3; channel += 1) {
        input[channel * pixelCount + pixel] = data[pixel * 4 + channel] / 255;
      }
    }
    return readDetections(await recognise(), labels);
  },
};

async function recognise() {
  const image = new ort.Tensor('float32', input, [1, 3, MODEL_SIZE, MODEL_SIZE]);
  const outputs = await session.run({ [session.inputNames[0]]: image });
  return outputs[session.outputNames[0]];
}

self.onmessage = async ({ data: { action, image }, ports: [reply] }) => {
  try {
    reply.postMessage({ result: await actions[action](image) });
  } catch (error) {
    reply.postMessage({ error: error.message });
  }
};
