const BEAM_MS = 140;
const POINTS_MS = 700;
const CYAN = '#5ffbff';
const NIGHT = '#0a0620';

export class Overlay {
  #canvas;
  #context;
  #beam = null;
  #hits = [];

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

  showBeam(from, to, now) {
    this.#beam = { from, to, startedAt: now };
  }

  showHit({ position, points, hasSparks, now }) {
    this.#hits.push({ position, points, hasSparks, startedAt: now });
  }

  draw({ targets, aimedTarget, caption, crosshair, color, now }) {
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    for (const target of targets) this.#drawBrackets(target, target === aimedTarget ? color : CYAN);
    this.#drawCrosshair(crosshair, aimedTarget ? color : CYAN);
    if (caption) this.#drawText(caption, { x: crosshair.x, y: crosshair.y + 78 }, 24);
    this.#drawBeam(color, now);

    this.#hits = this.#hits.filter((hit) => now - hit.startedAt < POINTS_MS);
    for (const hit of this.#hits) {
      const progress = (now - hit.startedAt) / POINTS_MS;
      if (hit.hasSparks) this.#drawSparks(hit.position, progress);
      this.#drawPoints(hit, progress);
    }
  }

  #drawBrackets({ x, y, width, height }, color) {
    const corner = Math.min(width, height) * 0.2;
    const right = x + width;
    const bottom = y + height;
    this.#stroke(color, 3, [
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

  #drawBeam(color, now) {
    if (!this.#beam) return;
    const progress = (now - this.#beam.startedAt) / BEAM_MS;
    if (progress >= 1) {
      this.#beam = null;
      return;
    }
    const { from, to } = this.#beam;
    const path = [[[from.x, from.y], [to.x, to.y]]];
    this.#context.globalAlpha = 1 - progress;
    this.#stroke(color, 14, path);
    this.#stroke('#fff', 4, path);
    this.#context.globalAlpha = 1;
  }

  #drawSparks({ x, y }, progress) {
    const inner = 20 + progress * 60;
    const outer = inner + 22 * (1 - progress);
    const rays = Array.from({ length: 10 }, (_, index) => {
      const angle = (index / 10) * Math.PI * 2;
      return [
        [x + Math.cos(angle) * inner, y + Math.sin(angle) * inner],
        [x + Math.cos(angle) * outer, y + Math.sin(angle) * outer],
      ];
    });
    this.#context.globalAlpha = 1 - progress;
    this.#stroke(CYAN, 5, rays);
    this.#context.globalAlpha = 1;
  }

  #drawPoints({ position: { x, y }, points }, progress) {
    this.#context.globalAlpha = 1 - progress;
    this.#drawText(`+${points}`, { x, y: y - 60 - progress * 50 }, 34);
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

  #stroke(color, lineWidth, lines) {
    const context = this.#context;
    context.lineCap = 'round';
    context.strokeStyle = color;
    context.beginPath();
    for (const [start, ...rest] of lines) {
      context.moveTo(...start);
      for (const point of rest) context.lineTo(...point);
    }
    // A wide faint line under the bright one looks like a neon tube.
    const alpha = context.globalAlpha;
    context.globalAlpha = alpha * 0.3;
    context.lineWidth = lineWidth * 3;
    context.stroke();
    context.globalAlpha = alpha;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}
