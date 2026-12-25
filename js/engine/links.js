import { randInt } from './random.js';

const touching = (a, b, n) => {
  const dr = Math.abs(Math.floor(a / n) - Math.floor(b / n));
  const dc = Math.abs((a % n) - (b % n));
  return dr + dc === 1;
};
export { touching };

/** Random path through every cell, made by repeatedly "backbiting" a snake. */
function fullPath(n, rng) {
  let path = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) path.push(r * n + (r % 2 ? n - 1 - c : c));
  for (let i = 0; i < n * n * 12; i++) {
    if (rng() < 0.5) path.reverse();
    const end = path[0];
    const near = path.map((cell, at) => at).filter((at) => at > 1 && touching(end, path[at], n));
    if (!near.length) continue;
    const at = near[randInt(near.length, rng)];
    path = [...path.slice(0, at).reverse(), ...path.slice(at)];
  }
  return path;
}

/** Pairs of cells in one line that touch without being next to each other on it. */
const selfTouches = (line, n) => {
  let hits = 0;
  for (let i = 0; i < line.length; i++)
    for (let j = i + 2; j < line.length; j++) if (touching(line[i], line[j], n)) hits++;
  return hits;
};

function cut(path, count, rng) {
  const lengths = Array(count).fill(3);
  for (let spare = path.length - count * 3; spare > 0; spare--) {
    // Two draws, keep the shorter: stops one colour from swallowing the board.
    const a = randInt(count, rng);
    const b = randInt(count, rng);
    lengths[lengths[a] <= lengths[b] ? a : b]++;
  }
  let at = 0;
  return lengths.map((len) => path.slice(at, (at += len)));
}

export function makeLinks({ size, count, rng = Math.random }) {
  let best = null;
  for (let tries = 0; tries < 120; tries++) {
    const lines = cut(fullPath(size, rng), count, rng);
    const score = lines.reduce((sum, line) => sum + selfTouches(line, size), 0);
    if (!best || score < best.score) best = { score, lines };
    if (!score) break;
  }
  return { size, lines: best.lines };
}
