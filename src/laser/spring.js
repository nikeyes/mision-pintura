const STEP_SECONDS = 1 / 240;
const LONGEST_SECONDS = 0.1;

/** A number that moves like something held by a spring. With less `damping` it bounces more. */
export class Spring {
  value = 0;
  #speed = 0;
  #stiffness;
  #damping;

  constructor({ stiffness = 190, damping = 19 } = {}) {
    this.#stiffness = stiffness;
    this.#damping = damping;
  }

  push(speed) {
    this.#speed += speed;
  }

  reset(value = 0) {
    this.value = value;
    this.#speed = 0;
  }

  /** In small equal steps, so that it moves the same whatever the frames per second. */
  step(target, seconds) {
    const steps = Math.max(1, Math.round(Math.min(seconds, LONGEST_SECONDS) / STEP_SECONDS));
    for (let index = 0; index < steps; index += 1) {
      this.#speed += (this.#stiffness * (target - this.value) - this.#damping * this.#speed) * STEP_SECONDS;
      this.value += this.#speed * STEP_SECONDS;
    }
    return this.value;
  }
}
