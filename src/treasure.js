import { Game } from './game.js';

const BIG = 50;
const MEDIUM = 100;
const SMALL = 200;
const TINY = 300;

// Name, points, and the labels of the detection model that count as it. Things the model often confuses go together.
// Things that are dangerous for children are left out.
const TREASURES = [
  ['Sofá', BIG, 'couch'],
  ['Mesa', BIG, 'dining table', 'desk', 'coffee table'],
  ['Armario', BIG, 'cabinet/shelf', 'nightstand'],
  ['Tele', BIG, 'tv'],
  ['Nevera', BIG, 'refrigerator'],
  ['Alfombra', BIG, 'carpet'],
  ['Piano', BIG, 'piano'],
  ['Silla', MEDIUM, 'chair', 'stool'],
  ['Lámpara', MEDIUM, 'lamp', 'lantern'],
  ['Cuadro', MEDIUM, 'picture/frame'],
  ['Espejo', MEDIUM, 'mirror'],
  ['Altavoz', MEDIUM, 'speaker', 'radio'],
  ['Mochila', MEDIUM, 'backpack'],
  ['Maleta', MEDIUM, 'suitcase', 'luggage'],
  ['Bolso', MEDIUM, 'handbag'],
  ['Caja', MEDIUM, 'storage box'],
  ['Cesta', MEDIUM, 'basket'],
  ['Cubo', MEDIUM, 'barrel/bucket'],
  ['Papelera', MEDIUM, 'trash bin/can'],
  ['Paraguas', MEDIUM, 'umbrella'],
  ['Planta', MEDIUM, 'potted plant'],
  ['Portátil', MEDIUM, 'laptop'],
  ['Bici', MEDIUM, 'bicycle'],
  ['Monopatín', MEDIUM, 'skateboard'],
  ['Guitarra', MEDIUM, 'guitar'],
  ['Tambor', MEDIUM, 'drum'],
  ['Ventilador', MEDIUM, 'fan'],
  ['Pizarra', MEDIUM, 'blackboard/whiteboard'],
  ['Escoba', MEDIUM, 'broom'],
  ['Cojín', MEDIUM, 'pillow'],
  ['Toalla', MEDIUM, 'towel/napkin'],
  ['Gato', MEDIUM, 'cat'],
  ['Perro', MEDIUM, 'dog'],
  ['Conejo', MEDIUM, 'rabbit'],
  ['Juguete', SMALL, 'toy'],
  ['Peluche', SMALL, 'teddy bear'],
  ['Pelota', SMALL, 'soccer', 'basketball', 'volleyball', 'tennis ball'],
  ['Globo', SMALL, 'balloon'],
  ['Globo terráqueo', SMALL, 'globe'],
  ['Juego de mesa', SMALL, 'game board'],
  ['Raqueta', SMALL, 'tennis racket'],
  ['Zapato', SMALL, 'sneakers', 'leather shoes', 'boots', 'sandals', 'slippers', 'high heels'],
  ['Gorro', SMALL, 'hat'],
  ['Botella', SMALL, 'bottle'],
  ['Taza', SMALL, 'cup'],
  ['Copa', SMALL, 'wine glass'],
  ['Cuenco', SMALL, 'bowl'],
  ['Plato', SMALL, 'plate'],
  ['Tetera', SMALL, 'tea pot', 'kettle'],
  ['Libro', SMALL, 'book'],
  ['Reloj', SMALL, 'clock'],
  ['Jarrón', SMALL, 'vase'],
  ['Flor', SMALL, 'flower'],
  ['Teclado', SMALL, 'keyboard'],
  ['Tableta', SMALL, 'tablet'],
  ['Cascos', SMALL, 'head phone'],
  ['Grifo', SMALL, 'faucet'],
  ['Plátano', TINY, 'banana'],
  ['Manzana', TINY, 'apple'],
  ['Naranja', TINY, 'orange', 'tangerine'],
  ['Cuchara', TINY, 'spoon'],
  ['Tenedor', TINY, 'fork'],
  ['Cepillo de dientes', TINY, 'toothbrush'],
  ['Mando o móvil', TINY, 'remote', 'cell phone', 'telephone'],
  ['Ratón', TINY, 'mouse'],
  ['Gafas', TINY, 'glasses'],
  ['Lápiz o boli', TINY, 'pen/pencil', 'marker'],
  ['Celo', TINY, 'tape'],
  ['Calculadora', TINY, 'calculator'],
  ['Llave', TINY, 'key'],
];

const treasures = new Map(TREASURES.flatMap(([name, points, ...labels]) => labels.map((label) => [label, { name, points }])));

export const TREASURE_LABELS = [...treasures.keys()];
export const TREASURE_NAMES = TREASURES.map(([name]) => name);

/** The treasure a detection counts as, if any. */
export const treasureOf = (label) => treasures.get(label);

/** One player's round of finding things at home. Each kind of thing counts once. */
export class TreasureGame extends Game {
  #found = new Set();

  canHit({ label }) {
    const treasure = treasureOf(label);
    return Boolean(treasure) && !this.#found.has(treasure.name);
  }

  pointsFor({ label }) {
    return treasureOf(label).points;
  }

  describe({ label }) {
    const { name, points } = treasureOf(label);
    return `${name} +${points}`;
  }

  shoot(target) {
    const points = super.shoot(target);
    if (points) this.#found.add(treasureOf(target.label).name);
    return points;
  }
}
