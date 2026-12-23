import { FilesetResolver, ObjectDetector } from '@mediapipe/tasks-vision';
import { TREASURE_LABELS } from './treasure.js';

export async function createDetector() {
  const wasm = await FilesetResolver.forVisionTasks('/wasm');
  const createWith = (delegate) =>
    ObjectDetector.createFromOptions(wasm, {
      baseOptions: { modelAssetPath: '/models/efficientdet_lite0.tflite', delegate },
      runningMode: 'VIDEO',
      categoryAllowlist: ['person', ...TREASURE_LABELS],
      scoreThreshold: 0.4,
      maxResults: 12,
    });
  const detector = await createWith('GPU').catch(() => createWith('CPU'));

  return function detectTargets(video, timestampMs) {
    return detector.detectForVideo(video, timestampMs).detections.map(({ boundingBox, categories }) => ({
      label: categories[0].categoryName,
      x: boundingBox.originX,
      y: boundingBox.originY,
      width: boundingBox.width,
      height: boundingBox.height,
    }));
  };
}
