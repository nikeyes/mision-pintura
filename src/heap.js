/** The space of the drawing, and the jar at its left. The number of monsters goes at its right. */
export const WORLD = { width: 340, height: 260 };
export const JAR = { left: 8, right: 214, rim: 56 };

const FIRST_JAR = 5;
const GRAVITY = 1500;
const DROP_HEIGHT = 420;
const DROP_SPEED = 260;
const SLOWEST_PACE = 0.4;
const LONGEST_PILE = 3.2;
const SUSPENSE = 1;
const REST = 2.5;
const LARGEST_RADIUS = 50;
// Monsters are soft, so they sink a little into each other.
const SOFTNESS = 0.93;
// How much of the jar a heap fills. The rest is the space between monsters.
const FILLED = 0.78;
const MOVES_PER_STEP = 4;
const PUSHES_PER_MOVE = 8;
const MOST_TILT = 35;
// How much of its new size a monster gets in a second, once the jar is broken.
const SHRINKING = 4;

/** How many monsters the jar holds: the record. Without any, few enough for the first game to break it. */
export const jarLimit = ({ defeated, previousRecord }) => previousRecord || Math.max(0, Math.min(FIRST_JAR, defeated - 1));

/** For that many monsters to fill the space under the rim. */
function radiusFor(count, width) {
  const area = width * (WORLD.height - JAR.rim);
  return Math.min(LARGEST_RADIUS, Math.sqrt((area * FILLED) / (Math.max(1, count) * Math.PI)) / SOFTNESS);
}

/**
 * Monsters that fall into the jar, hit each other and roll. The one over the limit breaks it. Distances in units of the WORLD, times in seconds.
 * `sizes` has how big each one is, where 1 is the ordinary size.
 */
export function createHeap({ sizes, limit, random, onLand, onBreak }) {
  const pace = Math.min(SLOWEST_PACE, LONGEST_PILE / sizes.length);
  const middle = (JAR.left + JAR.right) / 2;
  const radiusInJar = radiusFor(limit, JAR.right - JAR.left);
  // A team that breaks the jar by far needs smaller monsters, so that all of them fit on the screen.
  const radiusOutside = Math.min(radiusInJar, radiusFor(sizes.length, WORLD.width));
  const balls = sizes.map((size, index) => ({
    size,
    radius: radiusInJar * size,
    x: middle + (random() + random() - 1) * (JAR.right - JAR.left) * 0.27,
    y: -DROP_HEIGHT,
    speedX: (random() - 0.5) * 20,
    speedY: DROP_SPEED,
    tilt: (random() - 0.5) * 16,
    squash: 0,
    squashSpeed: 0,
    falls: index * pace + (index >= limit ? SUSPENSE : 0),
    hasLanded: false,
  }));
  let time = 0;
  let landed = 0;
  let landedAt = 0;
  let isBroken = false;

  function breakJar() {
    isBroken = true;
    for (const ball of balls.filter(({ falls }) => falls <= time)) {
      ball.speedX += (ball.x - middle) * 4.5;
      ball.speedY -= 330 + (WORLD.height - ball.y) * 1.1;
    }
    onBreak();
  }

  function keepInside(ball) {
    const [left, right] = isBroken ? [0, WORLD.width] : [JAR.left, JAR.right];
    ball.x = Math.max(left + ball.radius, Math.min(right - ball.radius, ball.x));
    ball.y = Math.min(WORLD.height - ball.radius, ball.y);
  }

  /** `sorted` goes from left to right, so each one only looks at those that it may touch. */
  function pushApart(sorted) {
    sorted.forEach((ball, index) => {
      keepInside(ball);
      for (let next = index + 1; next < sorted.length; next++) {
        const other = sorted[next];
        const reach = (ball.radius + other.radius) * SOFTNESS;
        const [x, y] = [other.x - ball.x, other.y - ball.y];
        // Pushes may change the order a little.
        if (x > reach * 1.5) break;
        const distance = Math.hypot(x, y) || 0.01;
        if (distance >= reach) continue;
        const push = (reach - distance) / distance / 2;
        ball.x -= x * push;
        ball.y -= y * push;
        other.x += x * push;
        other.y += y * push;
      }
    });
  }

  function land(ball) {
    ball.hasLanded = true;
    landed += 1;
    landedAt = time;
    onLand();
    if (landed > limit && !isBroken) breakJar();
  }

  function move(sorted, seconds) {
    const center = isBroken ? WORLD.width / 2 : middle;
    for (const ball of sorted) {
      ball.speedY += GRAVITY * seconds;
      // Keeps the heap from climbing up the sides.
      if (ball.hasLanded) ball.speedX += (center - ball.x) * 2.4 * seconds;
      ball.before = { x: ball.x, y: ball.y };
      ball.x += ball.speedX * seconds;
      ball.y += ball.speedY * seconds;
    }
    for (let push = 0; push < PUSHES_PER_MOVE; push++) pushApart(sorted);
    const landing = [];
    for (const ball of sorted) {
      const speedY = (ball.y - ball.before.y) / seconds;
      const blow = ball.speedY - speedY;
      const isTouching = blow > 20;
      ball.speedX = ((ball.x - ball.before.x) / seconds) * (isTouching ? 0.985 : 1);
      ball.speedY = blow > 250 ? -Math.min(150, blow * 0.2) : speedY;
      if (blow > 160) ball.squashSpeed += Math.min(5, blow / 110);
      if (!ball.hasLanded && blow > 60) landing.push(ball);
    }
    landing.forEach(land);
  }

  function swing(ball, seconds) {
    if (isBroken) ball.radius += (radiusOutside * ball.size - ball.radius) * Math.min(1, SHRINKING * seconds);
    ball.squashSpeed -= (260 * ball.squash + 14 * ball.squashSpeed) * seconds;
    ball.squash = Math.max(-0.2, Math.min(0.3, ball.squash + ball.squashSpeed * seconds));
    ball.tilt += (ball.speedX * 1.2 - ball.tilt * 0.3) * seconds;
    ball.tilt = Math.max(-MOST_TILT, Math.min(MOST_TILT, ball.tilt));
  }

  return {
    balls,
    /** From 0 to 1, how much the jar trembles because it is about to break. */
    tremble: () => (isBroken || time > landedAt + SUSPENSE + 1 ? 0 : Math.max(0, (landed / limit - 0.7) / 0.3)),
    isOver: () => landed === balls.length && time > landedAt + REST,
    step(seconds) {
      time += seconds;
      const falling = balls.filter(({ falls }) => falls <= time);
      for (let count = 0; count < MOVES_PER_STEP; count++) {
        move(falling.sort((a, b) => a.x - b.x), seconds / MOVES_PER_STEP);
      }
      for (const ball of falling) swing(ball, seconds);
    },
  };
}
