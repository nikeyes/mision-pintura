import { isBoss } from './monsters.js';
import { NeonScene } from './neonScene.js';
import { PAINT_COLORS } from './paintColors.js';
import { element } from './screens.js';
import { Slime } from './slime.js';
import { playAppear, playBurst, playEscape, playHit, playPrize, playQuack, playShot, playSlimed, playSpit, playSwell } from './sound.js';
import { createTrickDemo } from './trickDemo.js';
import { WEAPONS } from './weapons.js';

const FRONT = { alpha: 0, beta: 90, gamma: 0 };
/** The image of a camera that only shows its middle in a screen that is not so tall, so that all is nearer. */
const PORTRAIT = { width: 1, height: 1.8 };
const DOTS_PER_TURN = 40;
const DOT_PIXELS = 44;

const place = element('trick');
const canvas = element('trick-scene');
const scene = new NeonScene(canvas);
const slime = new Slime(element('trick-slime'));
let stop;

/** Shows what a species does, in place of its 3D model, and calls `onEnd` when it ends or somebody stops it. */
export function playTrick(species, onEnd) {
  stopTrick();
  const demo = createTrickDemo(species);
  const startedAt = performance.now();
  let shown = { monsters: [], defeated: [] };
  place.hidden = false;
  place.classList.remove('is-out');
  slime.clear();
  scene.reset({ color: PAINT_COLORS.magenta.hex, weapon: 'classic' }, FRONT, 0);
  resize(demo.isWide);
  stop = () => {
    stop = undefined;
    place.hidden = true;
    onEnd();
  };
  const own = stop;
  (function frame() {
    if (stop !== own) return;
    const now = performance.now();
    const seen = demo.at(now - startedAt);
    if (seen.isOver || document.body.dataset.screen !== 'monster') {
      stopTrick();
      return;
    }
    showChanges(shown, seen, now);
    shown = seen;
    const { yaw, pitch } = seen.eye;
    place.style.backgroundPosition = `${(yaw / (2 * Math.PI)) * DOTS_PER_TURN * DOT_PIXELS}px ${pitch * 280}px, 0 0`;
    scene.faceTo(seen.eye);
    if (seen.shot) shoot(seen.shot, now);
    scene.placeMonsters(seen.monsters, now);
    scene.render(now);
    requestAnimationFrame(frame);
  })();
}

/** Returns whether there was one to stop. */
export function stopTrick() {
  const wasPlaying = Boolean(stop);
  stop?.();
  return wasPlaying;
}

function resize(isWide) {
  const size = { width: canvas.clientWidth, height: canvas.clientHeight };
  scene.resize(size, isWide ? size : PORTRAIT);
}

function shoot({ isHit, color }, now) {
  scene.setColor(PAINT_COLORS[color].hex);
  scene.throwPaint({ isHit, now, ...WEAPONS.classic });
  playShot();
  if (isHit) playHit();
}

/** The same that is seen and heard in a mission (`play.js`), without its messages. */
function showChanges(shown, { monsters, defeated }, now) {
  for (const monster of defeated) {
    if (shown.defeated.some(({ id }) => id === monster.id)) continue;
    scene.burstMonster(monster, now);
    playBurst();
    if (monster.look === 'bulb') place.classList.add('is-out');
    if (isBoss(monster) || monster.type === 'golden') playPrize();
  }
  for (const before of shown.monsters) {
    const monster = monsters.find(({ id }) => id === before.id);
    if (!monster) {
      if (before.type === 'wormPart' || (before.type === 'hat' && monsters.find(isBoss)?.isInside)) scene.burstMonster(before, now);
      continue;
    }
    if (monster.life < before.life || monster.wool < before.wool) scene.hurtMonster(monster, now);
    if (monster.life < before.life && monster.look === 'duck') playQuack();
    if (monster.life < before.life && monster.look === 'onion') slime.stain('#9fdcffb0');
    if (monster.stage > before.stage) scene.burstMonster({ ...before, id: `${before.id}-${before.stage}` }, now);
    if (monster.isFleeing && !before.isFleeing) playEscape();
    if ((monster.puff && !before.puff) || (monster.isMouthOpen && !before.isMouthOpen)) playSwell();
    if (before.hasTray && !monster.hasTray) playPrize();
    if ((before.ringsInMs > 0 && monster.ringsInMs <= 0) || (before.isDown && !monster.isDown)) playAppear();
    if (monster.spits > before.spits) receiveSpit(monster, now);
  }
}

function receiveSpit(monster, now) {
  playSpit();
  scene.spit(monster, now, () => {
    if (monster.look === 'granny') slime.kiss(monster.spitColor);
    else if (monster.look === 'yeti') slime.frost(monster.spitColor);
    else slime.splat(monster.spitColor);
    playSlimed();
  });
}
