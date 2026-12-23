import { Game } from './game.js';
import { findSmallestTargetAt } from './targeting.js';

const BIG = 50;
const MEDIUM = 100;
const SMALL = 200;
const TINY = 300;

// Named after the labels of the detection model. Things that are dangerous for children are left out.
const TREASURES = {
  couch: ['Sofá', BIG],
  bed: ['Cama', BIG],
  'dining table': ['Mesa', BIG],
  tv: ['Tele', BIG],
  refrigerator: ['Nevera', BIG],
  chair: ['Silla', MEDIUM],
  backpack: ['Mochila', MEDIUM],
  suitcase: ['Maleta', MEDIUM],
  umbrella: ['Paraguas', MEDIUM],
  'potted plant': ['Planta', MEDIUM],
  laptop: ['Portátil', MEDIUM],
  bicycle: ['Bici', MEDIUM],
  skateboard: ['Monopatín', MEDIUM],
  cat: ['Gato', MEDIUM],
  dog: ['Perro', MEDIUM],
  'teddy bear': ['Peluche', SMALL],
  'sports ball': ['Pelota', SMALL],
  bottle: ['Botella', SMALL],
  cup: ['Taza', SMALL],
  bowl: ['Cuenco', SMALL],
  book: ['Libro', SMALL],
  clock: ['Reloj', SMALL],
  vase: ['Jarrón', SMALL],
  keyboard: ['Teclado', SMALL],
  banana: ['Plátano', TINY],
  apple: ['Manzana', TINY],
  orange: ['Naranja', TINY],
  spoon: ['Cuchara', TINY],
  toothbrush: ['Cepillo de dientes', TINY],
  remote: ['Mando', TINY],
  mouse: ['Ratón', TINY],
};

export const TREASURE_LABELS = Object.keys(TREASURES);

export class TreasureGame extends Game {
  #found = new Set();

  constructor(roundMs) {
    super({ roundMs, pointsFor: ({ label }) => TREASURES[label][1] });
  }

  canHit({ label }) {
    return label in TREASURES && !this.#found.has(label);
  }

  findTarget(point, targets) {
    return findSmallestTargetAt(point, targets);
  }

  // Each kind of thing counts once, so painting a chair marks every chair as found.
  stainKey({ label }) {
    return label;
  }

  describe({ label }) {
    const [name, points] = TREASURES[label];
    return `${name} +${points}`;
  }

  shoot(target, screenHeight) {
    const shot = super.shoot(target, screenHeight);
    if (shot?.points) this.#found.add(target.label);
    return shot;
  }
}
