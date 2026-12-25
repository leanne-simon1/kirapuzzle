import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { seeded, range } from '../js/engine/random.js';
import { makeMaze, explore, neighbours } from '../js/engine/maze.js';
import { makeWordSearch, countWord, snapLine } from '../js/engine/wordsearch.js';
import { makeSudoku, countSolutions } from '../js/engine/sudoku.js';
import { makeLinks, touching } from '../js/engine/links.js';
import { makePicture, makeCritter, cluesFor, columns, solveByLogic } from '../js/engine/nonogram.js';
import { PICTURES } from '../js/engine/pictures.js';
import { makeStream, makeList, makeTrail, Ladder } from '../js/engine/memory.js';
import { THEMES, wordPool } from '../js/words.js';

const SEEDS = range(60);

test('mazes: every square is reachable and gems are placed', () => {
  for (const seed of SEEDS) {
    for (const [n, gems] of [[8, 0], [12, 3], [12, 0]]) {
      const maze = makeMaze({ cols: n, rows: n, branch: 0.15, gems, rng: seeded(seed) });
      assert.ok(explore(maze, maze.start).dist.every((d) => d >= 0));
      assert.equal(range(n * n).reduce((sum, i) => sum + neighbours(maze, i).length, 0), 2 * (n * n - 1));
      assert.equal(new Set([...maze.gems, maze.start, maze.goal]).size, gems + 2);
      assert.ok(maze.best >= explore(maze, maze.start).dist[maze.goal]);
    }
  }
});

test('word search: each listed word is in the grid exactly once', () => {
  const levels = [[8, 5], [10, 7], [12, 9]];
  for (const theme of [...Object.keys(THEMES), 'mix']) {
    levels.forEach(([size, count], level) => {
      for (const seed of range(15)) {
        const ws = makeWordSearch({ size, count, level, pool: wordPool(theme, level), rng: seeded(seed) });
        assert.equal(ws.words.length, count);
        assert.ok(ws.grid.flat().every((ch) => /^[A-Z]$/.test(ch)));
        for (const p of ws.placed) {
          assert.equal(countWord(ws.grid, p.word), 1);
          assert.equal([...p.word].map((_, i) => ws.grid[p.r + p.dr * i][p.c + p.dc * i]).join(''), p.word);
        }
      }
    });
  }
});

test('word lists are clean capitals with no repeats', () => {
  for (const { words } of Object.values(THEMES)) {
    assert.ok(words.every((w) => /^[A-Z]{3,11}$/.test(w)));
    assert.equal(new Set(words).size, words.length);
  }
});

test('drags snap to straight lines inside the grid', () => {
  assert.deepEqual(snapLine({ r: 2, c: 2 }, { r: 2, c: 5 }, 8).at(-1), { r: 2, c: 5 });
  assert.deepEqual(snapLine({ r: 0, c: 0 }, { r: 3, c: 4 }, 8).at(-1), { r: 4, c: 4 });
  assert.deepEqual(snapLine({ r: 1, c: 1 }, { r: 0, c: 7 }, 8).at(-1), { r: 1, c: 7 });
});

test('sudoku: one solution only, and it matches', () => {
  for (const seed of SEEDS) {
    for (const [boxRows, boxCols, clues] of [[2, 2, 6], [2, 3, 17], [2, 3, 10]]) {
      const s = makeSudoku({ boxRows, boxCols, clues, rng: seeded(seed) });
      assert.equal(countSolutions([...s.puzzle], s.peers, s.size), 1);
      assert.ok(s.puzzle.every((v, i) => !v || v === s.solution[i]));
      assert.ok(s.solution.every((v, i) => s.peers[i].every((p) => s.solution[p] !== v)));
    }
  }
});

test('connect the dots: the lines cover the whole board', () => {
  for (const seed of range(25)) {
    for (const [size, count] of [[5, 5], [6, 6], [7, 7]]) {
      const { lines } = makeLinks({ size, count, rng: seeded(seed) });
      assert.equal(lines.length, count);
      assert.deepEqual(lines.flat().sort((a, b) => a - b), range(size * size));
      for (const line of lines) {
        assert.ok(line.length >= 3);
        for (let i = 1; i < line.length; i++) assert.ok(touching(line[i - 1], line[i], size));
      }
    }
  }
});

test('picture logic: solvable without guessing, and the answer is the picture', () => {
  for (const seed of range(30)) {
    for (const size of [5, 8, 10]) {
      const p = makePicture({ size, rng: seeded(seed) });
      assert.deepEqual(solveByLogic(p.rows, p.cols), p.grid);
    }
  }
});

test('picture logic: every hand-drawn picture is square and solvable by logic', () => {
  for (const [size, pictures] of Object.entries(PICTURES)) {
    for (const { name, grid } of pictures) {
      assert.equal(grid.length, +size, `${name} ${size} height`);
      assert.ok(grid.every((row) => row.length === +size), `${name} ${size} width`);
      assert.ok(solveByLogic(grid.map(cluesFor), columns(grid).map(cluesFor)), `${name} ${size} needs a guess`);
    }
  }
});

test('critters are mirror images', () => {
  for (const seed of SEEDS) for (const row of makeCritter(8, seeded(seed))) assert.deepEqual(row, [...row].reverse());
});

test('match-back: match flags agree with the cards', () => {
  for (const seed of SEEDS) {
    for (const back of [1, 2]) {
      const cards = makeStream({ kinds: 6, back, turns: 14, lures: 0.5, rng: seeded(seed) });
      assert.equal(cards.length, 14 + back);
      cards.forEach((card, i) => assert.equal(card.match, i < back ? null : card.kind === cards[i - back].kind));
      assert.equal(cards.filter((c) => c.match).length, 6);
    }
  }
});

test('shopping list: the final list is on the shelf and swaps are applied', () => {
  for (const seed of SEEDS) {
    const list = makeList({ items: range(28), length: 5, swaps: 2, shelf: 12, rng: seeded(seed) });
    assert.equal(list.shelf.length, 12);
    assert.equal(new Set(list.shelf).size, 12);
    assert.ok(list.final.every((item) => list.shelf.includes(item)));
    for (const { from, to } of list.changes) {
      assert.ok(!list.final.includes(from) && list.final.includes(to) && list.shelf.includes(from));
      assert.equal(list.first.indexOf(from), list.final.indexOf(to));
    }
  }
});

test('trails never repeat a tile; the ladder climbs and falls', () => {
  const trail = makeTrail(9, 7, seeded(3));
  assert.equal(new Set(trail).size, 7);
  const ladder = new Ladder(3, 5);
  [true, true, true, false, false, false].forEach((ok) => ladder.record(ok));
  assert.equal(ladder.best, 5);
  assert.equal(ladder.length, 3);
});

test('offline list names every file the site uses', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const [dir, list] of [['js', /\.\.\.\[([^\]]+)\]\.map\(\(f\) => `js\/\$\{f\}/], ['js/engine', /\.\.\.\[([^\]]+)\]\.map\(\(f\) => `js\/engine/], ['js/games', /\.\.\.\[([^\]]+)\]\.map\(\(f\) => `js\/games/]]) {
    const listed = sw.match(list)[1].match(/'(\w+)'/g).map((s) => `${s.slice(1, -1)}.js`).sort();
    const real = readdirSync(new URL(`../${dir}`, import.meta.url)).filter((f) => f.endsWith('.js')).sort();
    assert.deepEqual(listed, real);
  }
});
