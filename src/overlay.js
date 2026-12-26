const MESSAGE_MS = 1300;
// Below the life bar, also when the phone is on its side.
const HIGHEST_MESSAGE = 128;
const ARROW_DISTANCE = 110;
const CYAN = '#5ffbff';
const NIGHT = '#0a0620';

export class Overlay {
  #canvas;
  #context;
  #message;

  constructor(canvas) {
    this.#canvas = canvas;
    this.#context = canvas.getContext('2d');
  }

  resize({ width, height }) {
    const density = Math.min(window.devicePixelRatio, 2);
    this.#canvas.width = width * density;
    this.#canvas.height = height * density;
    this.#context.setTransform(density, 0, 0, density, 0, 0);
  }

  showMessage(text, now) {
    this.#message = { text, startedAt: now };
  }

  /** `arrowAngle` points to the nearest monster, or is undefined to show no arrow. `color` is the one of the monster in the crosshair. */
  draw({ crosshair, arrowAngle, color = CYAN, now }) {
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    this.#drawCrosshair(crosshair, color);
    if (arrowAngle !== undefined) this.#drawArrow(crosshair, arrowAngle);
    const progress = this.#message ? (now - this.#message.startedAt) / MESSAGE_MS : 1;
    if (progress < 1) this.#drawText(this.#message.text, { x: crosshair.x, y: Math.max(HIGHEST_MESSAGE, crosshair.y - 90 - progress * 40) }, 1 - progress ** 3);
  }

  #drawCrosshair({ x, y }, color) {
    const context = this.#context;
    for (const [ring, width] of [[NIGHT, 8], [color, 3]]) {
      context.strokeStyle = ring;
      context.lineWidth = width;
      context.beginPath();
      context.arc(x, y, 24, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, 3, 0, Math.PI * 2);
    context.fill();
  }

  #drawArrow({ x, y }, angle) {
    const context = this.#context;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.beginPath();
    context.moveTo(ARROW_DISTANCE + 26, 0);
    context.lineTo(ARROW_DISTANCE, -20);
    context.lineTo(ARROW_DISTANCE, 20);
    context.closePath();
    context.lineJoin = 'round';
    context.lineWidth = 8;
    context.strokeStyle = NIGHT;
    context.stroke();
    context.fillStyle = CYAN;
    context.fill();
    context.restore();
  }

  #drawText(text, { x, y }, opacity) {
    const context = this.#context;
    context.globalAlpha = opacity;
    context.font = '32px Audiowide, system-ui, sans-serif';
    context.textAlign = 'center';
    context.lineJoin = 'round';
    context.lineWidth = 8;
    context.strokeStyle = NIGHT;
    context.strokeText(text, x, y);
    context.fillStyle = CYAN;
    context.fillText(text, x, y);
    context.globalAlpha = 1;
  }
}
