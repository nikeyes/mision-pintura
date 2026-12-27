const MESSAGE_MS = 1300;
// Below the life bar, also when the phone is on its side.
const HIGHEST_MESSAGE = 128;
const TEXT_PIXELS = 32;
const TEXT_MARGIN = 16;
const ARROW_DISTANCE = 110;
const BANNER_DISTANCE = 80;
const CYAN = '#5ffbff';
const NIGHT = '#0a0620';
const GOLD = '#ffe45c';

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

  /**
   * `arrowAngle` points to the nearest monster, or is undefined to show no arrow. `color` is the one of the target in the crosshair.
   * `charge`, from 0 to 1, fills the crosshair while the blaster reloads, and `banner` is a text below it.
   * `frame` goes around the rival, and `cover` hides everything from a player who is out.
   */
  draw({ crosshair, arrowAngle, color = CYAN, charge = 1, banner, frame, cover, now }) {
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    if (cover) {
      this.#drawCover(cover, crosshair);
      return;
    }
    if (frame) this.#drawFrame(frame, color);
    this.#drawCrosshair(crosshair, color, charge);
    if (banner) this.#drawText(banner, { x: crosshair.x, y: crosshair.y + BANNER_DISTANCE }, 1, GOLD);
    if (arrowAngle !== undefined) this.#drawArrow(crosshair, arrowAngle);
    const progress = this.#message ? (now - this.#message.startedAt) / MESSAGE_MS : 1;
    if (progress < 1) this.#drawText(this.#message.text, { x: crosshair.x, y: Math.max(HIGHEST_MESSAGE, crosshair.y - 90 - progress * 40) }, 1 - progress ** 3);
  }

  #drawCover({ color, text }, center) {
    const context = this.#context;
    context.globalAlpha = 0.92;
    context.fillStyle = color;
    context.fillRect(0, 0, this.#canvas.width, this.#canvas.height);
    this.#drawText(text, center, 1);
  }

  /** It glows in white while the rival cannot be hurt. */
  #drawFrame({ x, y, width, height, isGlowing }, color) {
    const context = this.#context;
    context.save();
    context.strokeStyle = isGlowing ? '#fff' : color;
    context.lineWidth = isGlowing ? 8 : 4;
    context.shadowColor = context.strokeStyle;
    context.shadowBlur = isGlowing ? 40 : 12;
    context.beginPath();
    context.roundRect(x, y, width, height, 16);
    context.stroke();
    context.restore();
  }

  #drawCrosshair({ x, y }, color, charge) {
    const context = this.#context;
    for (const [ring, width, part] of [[NIGHT, 8, 1], [color, 3, charge]]) {
      context.strokeStyle = ring;
      context.lineWidth = width;
      context.beginPath();
      context.arc(x, y, 24, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2);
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

  #drawText(text, { x, y }, opacity, color = CYAN) {
    const context = this.#context;
    context.globalAlpha = opacity;
    const setSize = (pixels) => { context.font = `${pixels}px Audiowide, system-ui, sans-serif`; };
    setSize(TEXT_PIXELS);
    // A long text is written smaller, so that all of it is seen.
    setSize(TEXT_PIXELS * Math.min(1, (window.innerWidth - 2 * TEXT_MARGIN) / context.measureText(text).width));
    context.textAlign = 'center';
    context.lineJoin = 'round';
    context.lineWidth = 8;
    context.strokeStyle = NIGHT;
    context.strokeText(text, x, y);
    context.fillStyle = color;
    context.fillText(text, x, y);
    context.globalAlpha = 1;
  }
}
