import { PlayerError } from '../playerError.js';
import { element } from '../screens.js';

const CHECK_MS = 1000;
const FIRST_IMAGE_MS = 5000;
const video = element('camera');

export async function openCamera() {
  if (video.srcObject) return;
  try {
    await startCamera();
  } catch (error) {
    closeCamera(); // So that the next try starts again.
    throw error;
  }
  watchCamera();
}

async function startCamera() {
  const previous = video.srcObject;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
  });
  if (video.srcObject !== previous) { // The player left while the camera was opening.
    stop(stream);
    return;
  }
  video.srcObject = stream;
  await Promise.race([video.play(), noImage()]);
}

/** Without images, for example because another tab has the camera, `play` would wait forever. */
const noImage = () => new Promise((_, reject) => {
  setTimeout(reject, FIRST_IMAGE_MS, new PlayerError('La cámara no da imagen. Cierra otras pestañas o aplicaciones que la usen y prueba otra vez.'));
});

const stop = (stream) => stream?.getTracks().forEach((track) => track.stop());

/** Phones may cut the camera, for example when they lock, so open it again when the image stops. */
async function watchCamera() {
  let imagesBefore;
  while (video.srcObject) {
    await new Promise((resolve) => { setTimeout(resolve, CHECK_MS); });
    const images = video.getVideoPlaybackQuality().totalVideoFrames;
    const hasStopped = images === imagesBefore;
    imagesBefore = images;
    if (!hasStopped || !video.srcObject || document.hidden) continue;
    stop(video.srcObject);
    await startCamera().catch(console.error);
  }
}

export function closeCamera() {
  stop(video.srcObject);
  video.srcObject = null;
}

/** Copies the square of the camera image around the crosshair, as wide as the screen. */
export function squareInCrosshair(side, { width, height }) {
  const { videoWidth, videoHeight } = video;
  const scale = Math.max(width / videoWidth, height / videoHeight);
  const square = Math.min(width, height) / scale;
  const [x, y] = [(videoWidth - square) / 2, (videoHeight - square) / 2];
  return createImageBitmap(video, x, y, square, square, { resizeWidth: side, resizeHeight: side });
}

// Only one tab can use the camera of some phones, so a hidden one lets it go. `watchCamera` opens it again.
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(video.srcObject); });
