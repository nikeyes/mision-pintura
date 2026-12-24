import { Game } from './game.js';
import { treasureOf } from './treasure.js';

// Easy to answer in any home, and generous: any sensible answer counts.
export const CLUES = [
  { text: 'algo para sentarse', answers: ['Silla', 'Sofá', 'Cojín'] },
  { text: 'algo para beber', answers: ['Taza', 'Copa', 'Botella', 'Tetera', 'Grifo', 'Cuenco'] },
  { text: 'algo que se lee', answers: ['Libro', 'Tableta', 'Portátil', 'Mando o móvil'] },
  { text: 'algo que se pone en los pies', answers: ['Zapato'] },
  { text: 'algo que da luz', answers: ['Lámpara', 'Tele', 'Portátil', 'Tableta', 'Mando o móvil'] },
  { text: 'algo con botones', answers: ['Mando o móvil', 'Teclado', 'Calculadora', 'Piano', 'Ratón', 'Portátil', 'Altavoz'] },
  { text: 'algo con pantalla', answers: ['Tele', 'Portátil', 'Tableta', 'Mando o móvil', 'Calculadora'] },
  { text: 'algo para llevar cosas', answers: ['Mochila', 'Bolso', 'Maleta', 'Cesta', 'Caja', 'Cubo'] },
  { text: 'algo blandito', answers: ['Cojín', 'Peluche', 'Sofá', 'Toalla', 'Alfombra', 'Gorro', 'Gato', 'Perro', 'Conejo'] },
  { text: 'algo que está vivo', answers: ['Planta', 'Flor', 'Gato', 'Perro', 'Conejo'] },
  { text: 'algo que se usa para comer', answers: ['Cuchara', 'Tenedor', 'Plato', 'Cuenco', 'Mesa'] },
  {
    text: 'algo para jugar',
    answers: ['Juguete', 'Pelota', 'Peluche', 'Juego de mesa', 'Globo', 'Raqueta', 'Monopatín', 'Bici', 'Mando o móvil', 'Tableta', 'Portátil', 'Tele'],
  },
  { text: 'algo donde se guardan cosas', answers: ['Armario', 'Caja', 'Cesta', 'Nevera', 'Mochila', 'Bolso', 'Maleta'] },
  { text: 'algo que hace ruido', answers: ['Altavoz', 'Tele', 'Guitarra', 'Piano', 'Tambor', 'Mando o móvil', 'Reloj', 'Ventilador', 'Perro', 'Gato', 'Tableta', 'Portátil', 'Cascos'] },
  { text: 'algo con patas', answers: ['Mesa', 'Silla', 'Sofá', 'Armario', 'Piano', 'Gato', 'Perro', 'Conejo'] },
  { text: 'algo que cuelga de la pared', answers: ['Cuadro', 'Espejo', 'Reloj', 'Tele', 'Pizarra', 'Lámpara', 'Armario'] },
  { text: 'algo que sirve para escribir', answers: ['Lápiz o boli', 'Pizarra', 'Teclado', 'Portátil', 'Mando o móvil', 'Tableta'] },
  { text: 'algo más grande que tú', answers: ['Sofá', 'Mesa', 'Armario', 'Nevera', 'Piano', 'Alfombra'] },
  {
    text: 'algo que cabe en tu mano',
    answers: ['Mando o móvil', 'Taza', 'Cuchara', 'Tenedor', 'Lápiz o boli', 'Llave', 'Gafas', 'Ratón', 'Celo', 'Calculadora', 'Manzana', 'Naranja', 'Plátano', 'Cepillo de dientes', 'Pelota', 'Juguete', 'Botella', 'Copa', 'Reloj'],
  },
  {
    text: 'algo redondo',
    answers: ['Pelota', 'Plato', 'Reloj', 'Globo', 'Globo terráqueo', 'Cuenco', 'Naranja', 'Manzana', 'Taza', 'Celo', 'Tambor'],
  },
];

const POINTS = 100;

function shuffledClues() {
  const clues = CLUES.map((_, index) => index);
  for (let last = clues.length - 1; last > 0; last -= 1) {
    const other = Math.floor(Math.random() * (last + 1));
    [clues[last], clues[other]] = [clues[other], clues[last]];
  }
  return clues;
}

/** One player's round of painting what a friend asks for. */
export class ClueGame extends Game {
  #clues = shuffledClues();

  get stats() {
    return { ...super.stats, clue: this.#clues[0] };
  }

  canHit({ label }) {
    return Boolean(treasureOf(label));
  }

  pointsFor() {
    return POINTS;
  }

  describe({ label }) {
    return treasureOf(label).name;
  }

  shoot(target) {
    const isAnswer = target && CLUES[this.#clues[0]].answers.includes(treasureOf(target.label).name);
    const points = super.shoot(isAnswer ? target : undefined);
    if (points) this.skipClue();
    return points;
  }

  /** The clue goes to the end, so it only comes back after all the others. */
  skipClue() {
    this.#clues.push(this.#clues.shift());
  }
}

/** Each player reads the clue of the next one aloud, so nobody can play without talking. */
export function clueCallout(players, uid) {
  const own = players.findIndex((player) => player.uid === uid);
  if (own < 0) return {}; // Reconnecting.
  const next = players[(own + 1) % players.length];
  const previous = players.at(own - 1);
  const text = CLUES[next.clue]?.text;
  if (players.length === 1) return { title: 'Busca y pinta…', text, note: '' };
  return { title: `Dile a ${next.name} que pinte…`, text, note: `${previous.name} tiene tu pista` };
}
