import { range, shuffle } from './random.js';

/** boxRows x boxCols is the shape of one box; the grid is their product square. */
export function peersOf(size, boxRows, boxCols) {
  return range(size * size).map((i) => {
    const r = Math.floor(i / size);
    const c = i % size;
    const out = new Set();
    for (let k = 0; k < size; k++) {
      out.add(r * size + k);
      out.add(k * size + c);
    }
    const r0 = r - (r % boxRows);
    const c0 = c - (c % boxCols);
    for (let y = 0; y < boxRows; y++) for (let x = 0; x < boxCols; x++) out.add((r0 + y) * size + c0 + x);
    out.delete(i);
    return [...out];
  });
}

const options = (grid, peers, size, i) => {
  const used = new Set(peers[i].map((p) => grid[p]));
  return range(size).map((n) => n + 1).filter((n) => !used.has(n));
};

function tightest(grid, peers, size) {
  let best = null;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i]) continue;
    const opts = options(grid, peers, size, i);
    if (!best || opts.length < best.opts.length) best = { i, opts };
    if (best.opts.length < 2) break;
  }
  return best;
}

export function countSolutions(grid, peers, size, limit = 2) {
  const spot = tightest(grid, peers, size);
  if (!spot) return 1;
  let found = 0;
  for (const n of spot.opts) {
    grid[spot.i] = n;
    found += countSolutions(grid, peers, size, limit - found);
    grid[spot.i] = 0;
    if (found >= limit) break;
  }
  return found;
}

function fill(grid, peers, size, rng) {
  const spot = tightest(grid, peers, size);
  if (!spot) return true;
  for (const n of shuffle(spot.opts, rng)) {
    grid[spot.i] = n;
    if (fill(grid, peers, size, rng)) return true;
  }
  grid[spot.i] = 0;
  return false;
}

export function makeSudoku({ boxRows, boxCols, clues, rng = Math.random }) {
  const size = boxRows * boxCols;
  const peers = peersOf(size, boxRows, boxCols);
  const solution = Array(size * size).fill(0);
  fill(solution, peers, size, rng);
  const puzzle = [...solution];
  let left = puzzle.length;
  for (const i of shuffle(range(puzzle.length), rng)) {
    if (left <= clues) break;
    const kept = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions([...puzzle], peers, size) === 1) left--;
    else puzzle[i] = kept;
  }
  return { size, boxRows, boxCols, peers, puzzle, solution };
}
