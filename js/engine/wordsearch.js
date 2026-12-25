import { pick, randInt, shuffle } from './random.js';

const ACROSS = [[0, 1], [1, 0]];
const DIAGONAL = [[1, 1], [-1, 1]];
const BACKWARD = [[0, -1], [-1, 0], [-1, -1], [1, -1]];
export const DIRECTIONS = [ACROSS, [...ACROSS, ...DIAGONAL], [...ACROSS, ...DIAGONAL, ...BACKWARD]];

// Words that must never turn up by accident in the filler letters (ROT13).
const NEVER = 'shpx,fuvg,phag,qvpx,pbpx,nefr,nff,gvgf,phz,frk,cbea,fyhg,juber,ovgpu,cvff,encr,avttn,avttre,snt,jnax,obbo,penc,qnza,uryy,xvyy,ahqr,nany,urebva,anmv'
  .split(',')
  .map((w) => w.replace(/[a-z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 84) % 26) + 97)).toUpperCase());

const reverse = (s) => [...s].reverse().join('');

/** Every row, column and diagonal as strings, forwards and backwards. */
function allLines(grid) {
  const n = grid.length;
  const lines = [];
  const walk = (r, c, dr, dc) => {
    let s = '';
    while (r >= 0 && c >= 0 && r < n && c < n) {
      s += grid[r][c];
      r += dr;
      c += dc;
    }
    lines.push(s, reverse(s));
  };
  for (let i = 0; i < n; i++) {
    walk(i, 0, 0, 1);
    walk(0, i, 1, 0);
    walk(0, i, 1, 1);
    walk(n - 1, i, -1, 1);
    if (i) {
      walk(i, 0, 1, 1);
      walk(n - 1 - i, 0, -1, 1);
    }
  }
  return lines;
}

export function countWord(grid, word) {
  let hits = 0;
  for (const line of allLines(grid)) {
    for (let at = line.indexOf(word); at >= 0; at = line.indexOf(word, at + 1)) hits++;
  }
  return hits;
}

function chooseWords(pool, count, size, rng) {
  const chosen = [];
  for (const word of shuffle(pool, rng)) {
    if (word.length > size) continue;
    const clash = chosen.some(
      (w) => w.includes(word) || word.includes(w) || w.includes(reverse(word)) || word.includes(reverse(w)),
    );
    if (!clash) chosen.push(word);
    if (chosen.length === count) break;
  }
  return chosen.sort((a, b) => b.length - a.length);
}

function place(words, size, dirs, rng) {
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placed = [];
  for (const word of words) {
    let spot = null;
    for (let tries = 0; tries < 200 && !spot; tries++) {
      const [dr, dc] = pick(dirs, rng);
      const r = randInt(size, rng);
      const c = randInt(size, rng);
      const endR = r + dr * (word.length - 1);
      const endC = c + dc * (word.length - 1);
      if (endR < 0 || endC < 0 || endR >= size || endC >= size) continue;
      const fits = [...word].every((ch, i) => {
        const here = grid[r + dr * i][c + dc * i];
        return here === '' || here === ch;
      });
      if (fits) spot = { word, r, c, dr, dc };
    }
    if (!spot) return null;
    [...word].forEach((ch, i) => (grid[spot.r + spot.dr * i][spot.c + spot.dc * i] = ch));
    placed.push(spot);
  }
  return { grid, placed };
}

export function makeWordSearch({ size, count, pool, level = 0, rng = Math.random }) {
  for (;;) {
    const words = chooseWords(pool, count, size, rng);
    const laid = place(words, size, DIRECTIONS[level], rng);
    if (!laid) continue;
    // Harder grids borrow filler from the hidden words, so there are more false starts.
    const plain = 'AAABCDDEEEEFGHIIIKLLMNNOOPRRSSTTUUVWY';
    const filler = level === 0 ? plain : plain + words.join('');
    const grid = laid.grid.map((row) => row.map((ch) => ch || pick([...filler], rng)));
    const lines = allLines(grid);
    const rude = NEVER.some((w) => !words.some((x) => x.includes(w) || reverse(x).includes(w)) && lines.some((l) => l.includes(w)));
    if (rude || words.some((w) => countWord(grid, w) !== 1)) continue;
    return { size, grid, placed: laid.placed, words: shuffle(words, rng) };
  }
}

/** Snap a drag from one cell towards another onto the nearest straight line. */
export function snapLine(from, to, size) {
  const dr = to.r - from.r;
  const dc = to.c - from.c;
  if (!dr && !dc) return [from];
  const turn = Math.round(Math.atan2(dr, dc) / (Math.PI / 4)) * (Math.PI / 4);
  const stepR = Math.round(Math.sin(turn));
  const stepC = Math.round(Math.cos(turn));
  const length = Math.max(Math.abs(dr), Math.abs(dc));
  const cells = [];
  for (let i = 0; i <= length; i++) {
    const r = from.r + stepR * i;
    const c = from.c + stepC * i;
    if (r < 0 || c < 0 || r >= size || c >= size) break;
    cells.push({ r, c });
  }
  return cells;
}
