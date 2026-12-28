import { splatPath } from './splat.js';

const BLOTCHES = 5;
const FINGER_WIDTH = 90;
const KISSES = 6;
const FLAKES = 9;
const LIPS = 'M-1 0Q-.5-.75-.2-.5Q0-.35 .2-.5Q.5-.75 1 0Q.5-.12 0-.08Q-.5-.12-1 0ZM-.95 .12Q-.5 .08 0 .1Q.5 .08 .95 .12Q.5 .75 0 .75Q-.5 .75-.95 .12Z';

/** Slime that covers part of the screen until somebody rubs it off, or until it slides down by itself. */
export class Slime {
  #canvas;
  #context;

  constructor(canvas) {
    this.#canvas = canvas;
    this.#context = canvas.getContext('2d');
    canvas.addEventListener('animationend', () => this.clear());
  }

  /** Covers most of the screen. */
  splat(color) {
    this.#wipe();
    for (let blotch = 0; blotch < BLOTCHES; blotch += 1) {
      this.#drawBlotch(color, (blotch / BLOTCHES + Math.random() * 0.1) * Math.PI * 2, 0.3);
    }
    this.#slide();
  }

  /** Leaves the marks of some lips, which are easier to see through. */
  kiss(color) {
    this.#wipe();
    for (let mark = 0; mark < KISSES; mark += 1) this.#draw(LIPS, color, (mark / KISSES + Math.random() * 0.1) * Math.PI * 2, 0.2);
    this.#slide();
  }

  /** A snowball that breaks: small flakes everywhere, with room to look between them. */
  frost(color) {
    this.#wipe();
    for (let flake = 0; flake < FLAKES; flake += 1) this.#drawBlotch(color, (flake / FLAKES + Math.random() * 0.1) * Math.PI * 2, 0.13);
    this.#slide();
  }

  /** Adds a small blotch at one side, which leaves the middle clear. */
  stain(color) {
    if (!this.#canvas.classList.contains('sliding')) this.#wipe();
    this.#drawBlotch(color, Math.random() * Math.PI * 2, 0.2);
    this.#slide();
  }

  #wipe() {
    this.#canvas.width = this.#canvas.clientWidth;
    this.#canvas.height = this.#canvas.clientHeight;
  }

  #drawBlotch(color, angle, part) {
    this.#draw(splatPath(1 + Math.floor(Math.random() * 20)), color, angle, part);
  }

  #draw(path, color, angle, part) {
    const { width, height } = this.#canvas;
    const context = this.#context;
    const size = Math.min(width, height) * part;
    context.save();
    context.translate(width / 2 + Math.cos(angle) * width * 0.27, height / 2 + Math.sin(angle) * height * 0.24);
    context.scale(size, size);
    context.fillStyle = color;
    context.strokeStyle = '#0a062060';
    context.lineWidth = 0.05;
    const shape = new Path2D(path);
    context.stroke(shape);
    context.fill(shape);
    context.restore();
  }

  #slide() {
    this.#canvas.classList.remove('sliding');
    void this.#canvas.offsetWidth; // Restarts the animation.
    this.#canvas.classList.add('sliding');
  }

  rub(from, to) {
    const context = this.#context;
    context.save();
    context.globalCompositeOperation = 'destination-out';
    context.lineCap = 'round';
    context.lineWidth = FINGER_WIDTH;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
    context.restore();
  }

  clear() {
    this.#canvas.classList.remove('sliding');
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
  }
}
