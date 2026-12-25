import { pick, randInt } from './random.js';
import { PICTURES } from './pictures.js';

export function cluesFor(line) {
  const runs = [];
  let run = 0;
  for (const on of [...line, 0]) {
    if (on) run++;
    else if (run) {
      runs.push(run);
      run = 0;
    }
  }
  return runs.length ? runs : [0];
}

export const columns = (grid) => grid[0].map((_, c) => grid.map((row) => row[c]));

/** Cells every valid arrangement agrees on. known: 1 filled, 0 blank, -1 unknown. */
function solveLine(clue, known) {
  const n = known.length;
  const runs = clue[0] === 0 ? [] : clue;
  let agree = null;
  const lay = (at, k, line) => {
    if (k === runs.length) {
      for (let i = at; i < n; i++) if (known[i] === 1) return;
      const full = [...line, ...Array(n - line.length).fill(0)];
      agree = agree ? agree.map((v, i) => (v === full[i] ? v : -1)) : full;
      return;
    }
    for (let s = at; s + runs[k] <= n; s++) {
      if (s > at && known[s - 1] === 1) return;
      let ok = true;
      for (let i = s; i < s + runs[k]; i++) if (known[i] === 0) ok = false;
      const end = s + runs[k];
      if (ok && known[end] !== 1) {
        const next = [...line, ...Array(s - at).fill(0), ...Array(runs[k]).fill(1)];
        if (end < n) lay(end + 1, k + 1, [...next, 0]);
        else lay(end, k + 1, next);
      }
    }
  };
  lay(0, 0, []);
  return agree;
}

/** Solves with line logic only, never guessing. Returns null if that is not enough. */
export function solveByLogic(rowClues, colClues) {
  const h = rowClues.length;
  const w = colClues.length;
  const grid = Array.from({ length: h }, () => Array(w).fill(-1));
  for (let changed = true; changed; ) {
    changed = false;
    for (let r = 0; r < h; r++) {
      const line = solveLine(rowClues[r], grid[r]);
      if (!line) return null;
      line.forEach((v, c) => {
        if (v !== -1 && grid[r][c] === -1) {
          grid[r][c] = v;
          changed = true;
        }
      });
    }
    for (let c = 0; c < w; c++) {
      const line = solveLine(colClues[c], grid.map((row) => row[c]));
      if (!line) return null;
      line.forEach((v, r) => {
        if (v !== -1 && grid[r][c] === -1) {
          grid[r][c] = v;
          changed = true;
        }
      });
    }
  }
  return grid.some((row) => row.includes(-1)) ? null : grid;
}

const connected = (grid) => {
  const n = grid.length;
  const seen = new Set();
  const first = grid.flat().indexOf(1);
  if (first < 0) return false;
  const stack = [first];
  while (stack.length) {
    const at = stack.pop();
    if (seen.has(at)) continue;
    seen.add(at);
    const r = Math.floor(at / n);
    const c = at % n;
    for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]])
      if (grid[y]?.[x]) stack.push(y * n + x);
  }
  return seen.size === grid.flat().filter(Boolean).length;
};

/** A symmetrical pixel critter, usually with two eyes. Never the same twice in practice. */
export function makeCritter(n, rng = Math.random) {
  const mid = (n - 1) / 2;
  const half = Math.ceil(n / 2);
  const eyeRow = Math.floor(n * 0.38);
  const eyeCol = n < 7 ? 1 : Math.floor(n * 0.28);
  const eyes = n > 5 || rng() < 0.5; // tiny critters look too alike if they all have eyes
  for (;;) {
    const grid = Array.from({ length: n }, () => Array(n).fill(0));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < half; c++) {
        const far = Math.hypot((r - mid) / (n * 0.46), (c - mid) / (n * 0.48));
        const on = rng() < (far < 0.6 ? 0.93 : far < 0.95 ? 0.66 : 0.3) ? 1 : 0;
        grid[r][c] = on;
        grid[r][n - 1 - c] = on;
      }
    }
    for (const c of eyes ? [eyeCol, n - 1 - eyeCol] : []) {
      for (const [y, x] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        if (grid[eyeRow + y]?.[c + x] !== undefined) grid[eyeRow + y][c + x] = 1;
      }
    }
    if (eyes) grid[eyeRow][eyeCol] = grid[eyeRow][n - 1 - eyeCol] = 0;
    const filled = grid.flat().filter(Boolean).length / (n * n);
    const full = [...grid, ...columns(grid)].every((line) => line.some(Boolean));
    if (filled > 0.42 && filled < 0.76 && full && connected(grid)) return grid;
  }
}

export function makePicture({ size, rng = Math.random }) {
  for (;;) {
    let art;
    if (rng() < 0.5) {
      const found = pick(PICTURES[size], rng);
      art = { name: found.name, grid: found.grid };
      if (rng() < 0.5) art.grid = art.grid.map((row) => [...row].reverse());
    } else {
      const grid = makeCritter(size, rng);
      // Bigger critters lose their perfect mirror image, so half the answer isn't free.
      for (let i = 0; i < (size > 5 ? 3 : 0); i++) {
        const r = randInt(size, rng);
        const c = randInt(size, rng);
        grid[r][c] = grid[r][c] ? 0 : 1;
      }
      if (!connected(grid)) continue;
      art = { name: null, grid };
    }
    const rows = art.grid.map(cluesFor);
    const cols = columns(art.grid).map(cluesFor);
    if (solveByLogic(rows, cols)) return { size, rows, cols, ...art };
  }
}
