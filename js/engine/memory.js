import { pick, range, sample, shuffle, randInt } from './random.js';

/** Tiles to tap in order. No tile repeats, so length must be <= tiles. */
export const makeTrail = (tiles, length, rng = Math.random) => sample(range(tiles), Math.min(tiles, length), rng);

/**
 * A run of cards for Match-Back. Card i is a match when it equals card i - back.
 * Lures repeat the wrong distance (1 or 3 back in a 2-back game).
 */
export function makeStream({ kinds, back, turns, rate = 0.4, lures = 0, rng = Math.random }) {
  const wanted = Math.round(turns * rate);
  const plan = shuffle([...Array(wanted).fill('match'), ...Array(turns - wanted).fill('other')], rng);
  const cards = range(back).map(() => randInt(kinds, rng));
  for (const kind of plan) {
    const target = cards[cards.length - back];
    if (kind === 'match') {
      cards.push(target);
      continue;
    }
    const near = [cards[cards.length - back + 1], cards[cards.length - back - 1]].filter(
      (k) => k !== undefined && k !== target,
    );
    cards.push(near.length && rng() < lures ? pick(near, rng) : pick(range(kinds).filter((k) => k !== target), rng));
  }
  return cards.map((kind, i) => ({ kind, match: i >= back ? kind === cards[i - back] : null }));
}

/** A list to remember, the swaps called out afterwards, and the shelf to pick from. */
export function makeList({ items, length, swaps = 0, shelf, rng = Math.random }) {
  const pool = shuffle(items, rng);
  const first = pool.splice(0, length);
  const final = [...first];
  const changes = sample(range(length), swaps, rng).map((at) => {
    const change = { from: final[at], to: pool.shift() };
    final[at] = change.to;
    return change;
  });
  const used = [...new Set([...first, ...final])];
  return { first, changes, final, shelf: shuffle([...used, ...pool.slice(0, Math.max(0, shelf - used.length))], rng) };
}

/** Length goes up after a good round and down after a miss, never below the start. */
export class Ladder {
  constructor(start, max) {
    this.start = start;
    this.max = max;
    this.length = start;
    this.best = 0;
  }

  record(correct) {
    if (correct) {
      this.best = Math.max(this.best, this.length);
      this.length = Math.min(this.max, this.length + 1);
    } else this.length = Math.max(this.start, this.length - 1);
  }
}
