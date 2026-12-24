import { describe, expect, it } from 'vitest';
import { CLUES, ClueGame, clueCallout } from '../src/clues.js';
import { FIRE_COOLDOWN_MS } from '../src/game.js';
import { TREASURE_NAMES, treasureOf } from '../src/treasure.js';

const labels = ['cup', 'book', 'chair', 'couch', 'remote', 'clock', 'sneakers', 'lamp', 'mirror', 'backpack', 'pillow',
  'potted plant', 'spoon', 'tv', 'cabinet/shelf', 'toy', 'picture/frame', 'refrigerator', 'apple', 'pen/pencil', 'speaker'];
const solves = (game, label) => CLUES[game.stats.clue].answers.includes(treasureOf(label).name);
const right = (game) => ({ label: labels.find((label) => solves(game, label)) });
const wrong = (game) => ({ label: labels.find((label) => !solves(game, label)) });

describe('clue game', () => {
  it('gives points and a new clue for painting what the clue asks for', () => {
    const game = new ClueGame(120_000);
    const { clue } = game.stats;
    expect(game.shoot(right(game))).toBe(100);
    expect(game.stats).toMatchObject({ score: 100, hits: 1 });
    expect(game.stats.clue).not.toBe(clue);
  });

  it('gives nothing and keeps the clue for painting something else', () => {
    const game = new ClueGame(120_000);
    const { clue } = game.stats;
    expect(game.shoot(wrong(game))).toBe(0);
    expect(game.stats).toMatchObject({ score: 0, hits: 0, clue });
  });

  it('marks everything it knows, so the phone does not give the answer away', () => {
    const game = new ClueGame(120_000);
    expect(game.canHit(right(game)) && game.canHit(wrong(game))).toBe(true);
  });

  it('changes the clue for free when the player cannot find anything', () => {
    const game = new ClueGame(120_000);
    const { clue } = game.stats;
    game.skipClue();
    expect(game.stats).toMatchObject({ score: 0, shots: 0 });
    expect(game.stats.clue).not.toBe(clue);
  });

  it('goes through every clue before repeating one, and never the same twice in a row', () => {
    const game = new ClueGame(120_000);
    const seen = [];
    for (let turn = 0; turn < CLUES.length * 3; turn += 1) {
      seen.push(game.stats.clue);
      game.skipClue();
    }
    expect(new Set(seen.slice(0, CLUES.length)).size).toBe(CLUES.length);
    expect(seen.some((clue, turn) => clue === seen[turn - 1])).toBe(false);
  });

  it('can solve the next clue once the blaster cools down', () => {
    const game = new ClueGame(120_000);
    game.shoot(right(game));
    game.advance(FIRE_COOLDOWN_MS);
    expect(game.shoot(right(game))).toBe(100);
  });
});

describe('clues', () => {
  it('only have answers that the game recognises', () => {
    expect(CLUES.flatMap(({ answers }) => answers).filter((name) => !TREASURE_NAMES.includes(name))).toEqual([]);
  });
});

describe('clueCallout', () => {
  const ana = { uid: 'ana', name: 'Ana', clue: 0 };
  const leo = { uid: 'leo', name: 'Leo', clue: 1 };
  const eva = { uid: 'eva', name: 'Eva', clue: 2 };

  it('shows each player the clue of the next one, and who has theirs', () => {
    expect(clueCallout([ana, leo, eva], 'ana'))
      .toEqual({ title: 'Dile a Leo que pinte…', text: CLUES[1].text, note: 'Eva tiene tu pista' });
    expect(clueCallout([ana, leo, eva], 'eva'))
      .toEqual({ title: 'Dile a Ana que pinte…', text: CLUES[0].text, note: 'Leo tiene tu pista' });
  });

  it('shows their own clue to somebody who plays alone or whose friends left', () => {
    expect(clueCallout([ana], 'ana')).toEqual({ title: 'Busca y pinta…', text: CLUES[0].text, note: '' });
  });
});
