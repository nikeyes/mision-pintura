import { splatPath } from './splat.js';

const BLOTCHES = 5;
const FINGER_WIDTH = 90;

/** Slime that covers part of the screen until somebody rubs it off, or until it slides down by itself. */
export class Slime {
  #canvas;
  #context;

  constructor(canvas) {
    this.#canvas = canvas;
    this.#context = canvas.getContext('2d');
    canvas.addEventListener('animationend', () => this.clear());
  }

  splat(color) {
    const { clientWidth: width, clientHeight: height } = this.#canvas;
    this.#canvas.width = width;
    this.#canvas.height = height;
    const context = this.#context;
    const size = Math.min(width, height) * 0.3;
    for (let blotch = 0; blotch < BLOTCHES; blotch += 1) {
      const angle = (blotch / BLOTCHES + Math.random() * 0.1) * Math.PI * 2;
      context.save();
      context.translate(width / 2 + Math.cos(angle) * width * 0.27, height / 2 + Math.sin(angle) * height * 0.24);
      context.scale(size, size);
      context.fillStyle = color;
      context.strokeStyle = '#0a062060';
      context.lineWidth = 0.05;
      const shape = new Path2D(splatPath(1 + Math.floor(Math.random() * 20)));
      context.stroke(shape);
      context.fill(shape);
      context.restore();
    }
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
