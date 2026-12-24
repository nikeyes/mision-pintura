const MESSAGE_MS = 700;
const CYAN = '#5ffbff';
const NIGHT = '#0a0620';

export class Overlay {
  #canvas;
  #context;
  #messages = [];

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

  showMessage({ position, text, now }) {
    this.#messages.push({ position, text, startedAt: now });
  }

  draw({ targets, aimedTarget, caption, crosshair, color, now }) {
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    for (const target of targets) this.#drawBrackets(target, target === aimedTarget ? color : CYAN);
    this.#drawCrosshair(crosshair, aimedTarget ? color : CYAN);
    if (caption) this.#drawText(caption, { x: crosshair.x, y: crosshair.y + 78 }, 24);

    this.#messages = this.#messages.filter((message) => now - message.startedAt < MESSAGE_MS);
    for (const message of this.#messages) this.#drawMessage(message, (now - message.startedAt) / MESSAGE_MS);
  }

  #drawBrackets({ x, y, width, height }, color) {
    const corner = Math.min(width, height) * 0.2;
    const right = x + width;
    const bottom = y + height;
    this.#drawNeonLines(color, [
      [[x, y + corner], [x, y], [x + corner, y]],
      [[right - corner, y], [right, y], [right, y + corner]],
      [[right, bottom - corner], [right, bottom], [right - corner, bottom]],
      [[x + corner, bottom], [x, bottom], [x, bottom - corner]],
    ]);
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

  #drawMessage({ position: { x, y }, text }, progress) {
    this.#context.globalAlpha = 1 - progress;
    this.#drawText(text, { x, y: y - 60 - progress * 50 }, 34);
    this.#context.globalAlpha = 1;
  }

  #drawText(text, { x, y }, size) {
    const context = this.#context;
    context.font = `${size}px Audiowide, system-ui, sans-serif`;
    context.textAlign = 'center';
    context.lineJoin = 'round';
    context.lineWidth = 8;
    context.strokeStyle = NIGHT;
    context.strokeText(text, x, y);
    context.fillStyle = CYAN;
    context.fillText(text, x, y);
  }

  #drawNeonLines(color, lines) {
    const context = this.#context;
    context.lineCap = 'round';
    context.strokeStyle = color;
    context.beginPath();
    for (const [start, ...rest] of lines) {
      context.moveTo(...start);
      for (const point of rest) context.lineTo(...point);
    }
    // A wide faint line under the bright one looks like a neon tube.
    context.globalAlpha = 0.3;
    context.lineWidth = 9;
    context.stroke();
    context.globalAlpha = 1;
    context.lineWidth = 3;
    context.stroke();
  }
}
