import { Game } from './game.js';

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

/** One player's round of finding things at home. Each kind of thing counts once. */
export class TreasureGame extends Game {
  #found = new Set();

  canHit({ label }) {
    return label in TREASURES && !this.#found.has(label);
  }

  pointsFor({ label }) {
    return TREASURES[label][1];
  }

  describe(target) {
    return `${TREASURES[target.label][0]} +${this.pointsFor(target)}`;
  }

  shoot(target) {
    const points = super.shoot(target);
    if (points) this.#found.add(target.label);
    return points;
  }
}
