import { randInt, shuffle } from './random.js';

// Directions: index is used for the bitmask of open sides.
export const DIRS = [
  { dr: -1, dc: 0, bit: 1, back: 4 },
  { dr: 0, dc: 1, bit: 2, back: 8 },
  { dr: 1, dc: 0, bit: 4, back: 1 },
  { dr: 0, dc: -1, bit: 8, back: 2 },
];

/**
 * Growing-tree maze. `branch` is the chance of growing from a random cell
 * instead of the newest one: higher means more, shorter dead ends.
 */
export function makeMaze({ cols, rows, branch = 0.1, gems = 0, rng = Math.random }) {
  const open = new Uint8Array(cols * rows);
  const seen = new Uint8Array(cols * rows);
  const start = 0;
  const live = [start];
  seen[start] = 1;
  while (live.length) {
    const at = rng() < branch ? randInt(live.length, rng) : live.length - 1;
    const cell = live[at];
    const r = Math.floor(cell / cols);
    const c = cell % cols;
    const next = shuffle(DIRS, rng).find(({ dr, dc }) => {
      const nr = r + dr;
      const nc = c + dc;
      return nr >= 0 && nc >= 0 && nr < rows && nc < cols && !seen[nr * cols + nc];
    });
    if (!next) {
      live.splice(at, 1);
      continue;
    }
    const to = (r + next.dr) * cols + c + next.dc;
    open[cell] |= next.bit;
    open[to] |= next.back;
    seen[to] = 1;
    live.push(to);
  }

  const maze = { cols, rows, open, start };
  const { dist } = explore(maze, start);
  maze.goal = dist.indexOf(Math.max(...dist));
  maze.gems = placeGems(maze, gems, rng);
  maze.best = bestTour(maze);
  return maze;
}

export function neighbours(maze, cell) {
  const out = [];
  for (const { dr, dc, bit } of DIRS) {
    if (maze.open[cell] & bit) out.push(cell + dr * maze.cols + dc);
  }
  return out;
}

export function explore(maze, from) {
  const dist = Array(maze.cols * maze.rows).fill(-1);
  const prev = Array(maze.cols * maze.rows).fill(-1);
  dist[from] = 0;
  const queue = [from];
  for (const cell of queue) {
    for (const n of neighbours(maze, cell)) {
      if (dist[n] < 0) {
        dist[n] = dist[cell] + 1;
        prev[n] = cell;
        queue.push(n);
      }
    }
  }
  return { dist, prev };
}

export function route(maze, from, to) {
  const { prev } = explore(maze, from);
  const path = [to];
  while (path[0] !== from) path.unshift(prev[path[0]]);
  return path;
}

function placeGems(maze, count, rng) {
  if (!count) return [];
  const ends = shuffle(
    [...maze.open.keys()].filter(
      (i) => i !== maze.start && i !== maze.goal && neighbours(maze, i).length === 1,
    ),
    rng,
  );
  const spare = shuffle(
    [...maze.open.keys()].filter((i) => i !== maze.start && i !== maze.goal && !ends.includes(i)),
    rng,
  );
  // Keep gems away from each other so they need separate trips.
  const chosen = [];
  for (const gap of [6, 4, 2, 1]) {
    for (const cell of [...ends, ...spare]) {
      if (chosen.length === count) return chosen;
      if (chosen.includes(cell)) continue;
      const { dist } = explore(maze, cell);
      if (dist[maze.start] >= gap && chosen.every((g) => dist[g] >= gap)) chosen.push(cell);
    }
  }
  return chosen;
}

/** Fewest steps from start to goal that also visits every gem. */
function bestTour(maze) {
  const steps = (a, b) => explore(maze, a).dist[b];
  const visit = (at, left) =>
    left.length
      ? Math.min(...left.map((g) => steps(at, g) + visit(g, left.filter((x) => x !== g))))
      : steps(at, maze.goal);
  return visit(maze.start, maze.gems);
}
