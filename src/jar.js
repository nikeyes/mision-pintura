import { JAR, WORLD, createHeap, jarLimit } from './heap.js';
import { monsterDrawing } from './monsterDrawing.js';
import { playBurst, playLanding, playVictory } from './sound.js';
import { EDITIONS, speciesOf } from './species.js';

const STEP = 1 / 120;
// A phone that stops for longer goes on from where it was.
const LONGEST_FRAME = 0.05;
const SHARDS = 26;
// The body is a bit narrower than its drawing.
const DRAWING_SIZE = 2 / 0.86;
const wantsStillness = matchMedia('(prefers-reduced-motion: reduce)');

const fitting = new ResizeObserver(([{ target, contentRect: { width, height } }]) => {
  target.firstElementChild.style.scale = Math.min(width / WORLD.width, height / WORLD.height);
});
let watching;

/** Drops the defeated monsters into a jar as big as the record, which breaks when they are more. It waits while it is not on the screen. */
export function fillJar(container, { defeated, previousRecord }) {
  const screen = container.closest('section');
  const isRecord = defeated.length > previousRecord;
  screen.classList.remove('is-over', 'is-record');
  container.innerHTML = `
    <div class="world" style="width:${WORLD.width}px;height:${WORLD.height}px">
      <div class="jar" style="left:${JAR.left}px;width:${JAR.right - JAR.left}px;top:${JAR.rim}px"></div>
      ${previousRecord ? `<div class="record-line" style="top:${JAR.rim}px">Récord: ${previousRecord}</div>` : ''}
      ${defeated.map((monster, index) => `<div class="falling">${
        monsterDrawing(monster.color, speciesOf(monster), { hasCrown: isRecord && index === defeated.length - 1 })}</div>`).join('')}
      <div class="total">0</div>
    </div>`;
  const [world, jar, total] = ['.world', '.jar', '.total'].map((name) => container.querySelector(name));
  const drawings = [...container.querySelectorAll('.falling')];
  let landed = 0;
  let isStill = false;

  const heap = createHeap({
    sizes: defeated.map(({ edition }) => EDITIONS[edition]?.growth ?? 1),
    limit: jarLimit({ defeated: defeated.length, previousRecord }),
    random: Math.random,
    onLand() {
      landed += 1;
      total.textContent = landed;
      if (!isStill) playLanding();
      if (landed === defeated.length) screen.classList.add('is-over');
    },
    onBreak() {
      screen.classList.add('is-over', 'is-record');
      if (isStill) return;
      playBurst();
      playVictory();
      navigator.vibrate?.(200);
      world.append(...Array.from({ length: SHARDS }, flyingShard));
    },
  });
  if (defeated.length === 0) screen.classList.add('is-over');
  const widths = heap.balls.map(({ radius }) => radius * DRAWING_SIZE);
  drawings.forEach((drawing, index) => { drawing.style.width = `${widths[index]}px`; });

  function draw() {
    heap.balls.forEach(({ x, y, radius, tilt, squash }, index) => {
      const corner = widths[index] / 2;
      const size = (radius * DRAWING_SIZE) / widths[index];
      drawings[index].style.transform = `translate(${x - corner}px, ${y - corner + squash * radius * 0.5}px) rotate(${tilt}deg) scale(${size * (1 + squash * 0.6)}, ${size * (1 - squash)})`;
    });
    jar.style.rotate = `${heap.tremble() * 1.3 * Math.sin(performance.now() / 26)}deg`;
  }

  if (wantsStillness.matches) {
    isStill = true;
    while (!heap.isOver()) heap.step(STEP);
  }
  draw();

  let isVisible = false;
  let drawnAt;
  let pending = 0;
  function frame(now) {
    if (!isVisible || heap.isOver()) return;
    pending += Math.min(LONGEST_FRAME, (now - drawnAt) / 1000);
    drawnAt = now;
    for (; pending >= STEP; pending -= STEP) heap.step(STEP);
    draw();
    requestAnimationFrame(frame);
  }
  fitting.disconnect();
  fitting.observe(container);
  watching?.disconnect();
  watching = new IntersectionObserver(([{ isIntersecting }]) => {
    if (isIntersecting && !isVisible) {
      drawnAt = performance.now();
      requestAnimationFrame(frame);
    }
    isVisible = isIntersecting;
  });
  watching.observe(container);
}

function flyingShard() {
  const shard = document.createElement('i');
  const [x, y] = [JAR.left + Math.random() * (JAR.right - JAR.left), JAR.rim + Math.random() * (WORLD.height - JAR.rim)];
  const flight = { x: (x - (JAR.left + JAR.right) / 2) * 3, y: -80 - Math.random() * 200 };
  shard.className = 'shard';
  shard.animate([
    { transform: `translate(${x}px, ${y}px)` },
    { transform: `translate(${x + flight.x / 2}px, ${y + flight.y}px) rotate(300deg)`, easing: 'ease-in' },
    { transform: `translate(${x + flight.x}px, ${WORLD.height}px) rotate(700deg)`, opacity: 0 },
  ], { duration: 1100, easing: 'ease-out' }).finished.then(() => shard.remove(), () => {});
  return shard;
}
