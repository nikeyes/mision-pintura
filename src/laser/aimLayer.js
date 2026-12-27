const [WHITE, GOLD, RIVAL, SHIELD, NIGHT, LOW, SPENT] = ['#e8f6ff', '#ffc861', '#ff6152', '#7fd4ff', '#03101fcc', '#ff9a3c', '#e8f6ff40'];
const MARK_MS = 260;
const NUMBER_MS = 750;
const SHAKE_MS = 220;
const BREAK_MS = 550;
const SHARDS = 14;
// The shots left, under the crosshair.
const SHOTS_ARC = { radius: 56, angle: Math.PI * 0.62 };
const prefersStillness = matchMedia('(prefers-reduced-motion: reduce)');
const FONT = '"Saira Semi Condensed", system-ui, sans-serif';

/** What is drawn around the crosshair: whether the rival is in it, the hits and the state of the weapon. */
export class AimLayer {
  #canvas;
  #context;
  #size;
  #hits = [];
  #shakenAt = -Infinity;
  // The pieces of the shield of the rival, when it breaks: { at, shards }.
  #shieldBreak;

  constructor(canvas) {
    this.#canvas = canvas;
    this.#context = canvas.getContext('2d');
  }

  resize(size) {
    const density = Math.min(window.devicePixelRatio, 2);
    this.#size = size;
    this.#canvas.width = size.width * density;
    this.#canvas.height = size.height * density;
    this.#context.setTransform(density, 0, 0, density, 0, 0);
  }

  reset() {
    this.#hits = [];
    this.#shieldBreak = undefined;
  }

  breakShield(now) {
    const shards = Array.from({ length: SHARDS }, (_, index) => ({
      angle: ((index + Math.random()) / SHARDS) * Math.PI * 2,
      reach: 40 + Math.random() * 45,
      size: 5 + Math.random() * 6,
      turns: (Math.random() - 0.5) * 8,
    }));
    this.#shieldBreak = { at: now, shards };
  }

  /** A shot opens the crosshair, which closes again. */
  shake(now) {
    this.#shakenAt = now;
  }

  markHit(hit, now) {
    this.#hits.push({ ...hit, at: now, drift: (Math.random() - 0.5) * 40 });
  }

  /** The crosshair is red over a `person`, and golden over the head. `weapon` is what is in the hand. How the rival is stays secret. */
  draw({ person, weapon, isOnHead, left, capacity, isLow, reloading, now }) {
    const { width, height } = this.#size;
    const context = this.#context;
    context.clearRect(0, 0, width, height);
    const center = { x: width / 2, y: height / 2 };
    this.#drawCrosshair(center, { weapon, color: person ? (isOnHead ? GOLD : RIVAL) : SHIELD, reloading, open: 9 * Math.max(0, 1 - (now - this.#shakenAt) / SHAKE_MS) ** 2 });
    if (reloading === undefined) this.#drawShotsLeft(center, { left, capacity, isLow });
    if (this.#shieldBreak) this.#drawShieldBreak(center, now - this.#shieldBreak.at);
    this.#hits = this.#hits.filter(({ at }) => now - at < NUMBER_MS);
    for (const hit of this.#hits) this.#drawHit(center, hit, now - hit.at);
  }

  /** A piece for each shot, that go out from right to left. */
  #drawShotsLeft({ x, y }, { left, capacity, isLow }) {
    const context = this.#context;
    const { radius, angle } = SHOTS_ARC;
    const step = angle / capacity;
    const gap = Math.min(0.05, step * 0.3);
    const drawPieces = (from, to, color) => {
      context.beginPath();
      for (let index = from; index < to; index += 1) {
        const start = Math.PI / 2 + angle / 2 - index * step;
        context.moveTo(x + Math.cos(start) * radius, y + Math.sin(start) * radius);
        context.arc(x, y, radius, start, start - step + gap, true);
      }
      this.#stroke(color, isLow ? 5 : 3.5);
    };
    drawPieces(left, capacity, SPENT);
    drawPieces(0, left, isLow ? LOW : SHIELD);
  }

  #drawCrosshair({ x, y }, { weapon, color, reloading, open }) {
    const context = this.#context;
    if (reloading !== undefined) {
      context.beginPath();
      context.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + reloading * Math.PI * 2);
      this.#stroke(GOLD, 4);
      return;
    }
    const { gap: closedGap, length, radius: closedRadius } = { pulse: { gap: 10, length: 9, radius: 30 }, rapid: { gap: 20, length: 8, radius: 40 }, sniper: { gap: 5, length: 30, radius: 22 } }[weapon];
    const [gap, radius] = [closedGap + open, closedRadius + open * 0.7];
    context.beginPath();
    for (const quarter of [0, 1, 2, 3]) {
      const middle = (quarter + 0.5) * (Math.PI / 2);
      context.moveTo(x + Math.cos(middle - 0.5) * radius, y + Math.sin(middle - 0.5) * radius);
      context.arc(x, y, radius, middle - 0.5, middle + 0.5);
    }
    for (const [toX, toY] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      context.moveTo(x + toX * gap, y + toY * gap);
      context.lineTo(x + toX * (gap + length), y + toY * (gap + length));
    }
    this.#stroke(color, 2.5);
    context.fillStyle = color;
    context.fillRect(x - 1.5, y - 1.5, 3, 3);
  }

  /** A small burst that leaves the crosshair free. */
  #drawShieldBreak({ x, y }, age) {
    if (age >= BREAK_MS) {
      this.#shieldBreak = undefined;
      return;
    }
    const context = this.#context;
    const progress = age / BREAK_MS;
    const spread = 1 - (1 - progress) ** 3;
    context.globalAlpha = 1 - progress ** 2;
    context.beginPath();
    context.arc(x, y, prefersStillness.matches ? 46 : 22 + spread * 44, 0, Math.PI * 2);
    this.#stroke(SHIELD, 1 + 5 * (1 - progress));
    if (!prefersStillness.matches) {
      for (const { angle, reach, size, turns } of this.#shieldBreak.shards) {
        const distance = 20 + spread * reach;
        context.save();
        context.translate(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance + 40 * progress ** 2);
        context.rotate(angle + turns * progress);
        context.beginPath();
        context.moveTo(size, 0);
        context.lineTo(-size * 0.7, size * 0.6);
        context.lineTo(-size * 0.4, -size * 0.7);
        context.closePath();
        context.fillStyle = SHIELD;
        context.fill();
        context.strokeStyle = WHITE;
        context.lineWidth = 1.5;
        context.stroke();
        context.restore();
      }
    }
    context.globalAlpha = 1;
  }

  #drawHit({ x, y }, { damage, isCritical, drift }, age) {
    const context = this.#context;
    if (age < MARK_MS) {
      const near = 10 + (age / MARK_MS) * 8;
      context.beginPath();
      for (const [toX, toY] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        context.moveTo(x + toX * near, y + toY * near);
        context.lineTo(x + toX * (near + 12), y + toY * (near + 12));
      }
      this.#stroke(isCritical ? GOLD : WHITE, isCritical ? 5 : 3);
    }
    context.globalAlpha = 1 - (age / NUMBER_MS) ** 2;
    this.#write(damage, { x: x + 58 + drift, y: y - 34 - age * 0.05 }, isCritical ? 34 : 24, isCritical ? GOLD : WHITE);
    context.globalAlpha = 1;
  }

  /** With a dark edge, to be seen over any room. */
  #stroke(color, width) {
    const context = this.#context;
    for (const [style, thickness] of [[NIGHT, width + 3], [color, width]]) {
      context.strokeStyle = style;
      context.lineWidth = thickness;
      context.stroke();
    }
  }

  #write(text, { x, y }, size, color) {
    const context = this.#context;
    context.font = `700 ${size}px ${FONT}`;
    context.textAlign = 'center';
    context.lineJoin = 'round';
    context.lineWidth = 5;
    context.strokeStyle = NIGHT;
    context.strokeText(text, x, y);
    context.fillStyle = color;
    context.fillText(text, x, y);
  }
}
