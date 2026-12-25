import { button, cellAt, dragBoard, h } from '../ui.js';
import { makeLinks, touching } from '../engine/links.js';
import { hintRating, plural } from './shared.js';

const LEVELS = [
  { size: 5, count: 5 },
  { size: 6, count: 6 },
  { size: 7, count: 7 },
];
const LETTERS = 'ABCDEFG';

export const links = {
  id: 'links',
  name: 'Connect the Dots',
  family: 'puzzle',
  keep: true,

  start({ board, controls, status, level, sound, finish }) {
    const n = LEVELS[level].size;
    const { lines } = makeLinks(LEVELS[level]);
    const ends = lines.map((line) => [line[0], line.at(-1)]);
    const dotAt = new Map(ends.flatMap(([a, b], k) => [[a, k], [b, k]]));
    const paths = lines.map(() => []);
    const locked = new Set();
    let active = null;
    let hints = 0;
    let over = false;
    const x = (i) => (i % n) * 10 + 5;
    const y = (i) => Math.floor(i / n) * 10 + 5;

    const view = h('div', { class: 'svg-board', art: `
      <svg class="links" viewBox="0 0 ${n * 10} ${n * 10}" role="img" aria-label="Board of coloured dots">
        <path class="grid" d="${Array.from({ length: n + 1 }, (_, i) => `M0 ${i * 10}h${n * 10}M${i * 10} 0v${n * 10}`).join('')}"/>
        <g class="washes">${Array.from({ length: n * n }, (_, i) => `<rect x="${(i % n) * 10}" y="${Math.floor(i / n) * 10}" width="10" height="10"/>`).join('')}</g>
        ${lines.map((_, k) => `<polyline class="wire hue-${k}"/>`).join('')}
        ${[...dotAt].map(([i, k]) => `<circle class="dot hue-${k}" cx="${x(i)}" cy="${y(i)}" r="3.6"/><text class="dot-letter hue-${k}" x="${x(i)}" y="${y(i)}" dy=".36em">${LETTERS[k]}</text>`).join('')}
      </svg>` });
    board.append(view);
    const svg = view.querySelector('svg');
    const wires = [...view.querySelectorAll('.wire')];
    const washes = [...view.querySelectorAll('.washes rect')];

    const joined = (k) => paths[k].length > 1 && ends[k].every((e) => paths[k].includes(e));
    const owner = (cell) => paths.findIndex((p) => p.includes(cell));

    function draw() {
      wires.forEach((wire, k) => wire.setAttribute('points', paths[k].map((i) => `${x(i)},${y(i)}`).join(' ')));
      washes.forEach((wash, i) => {
        const k = owner(i);
        wash.setAttribute('class', k < 0 ? '' : `hue-${k}`);
      });
      const done = paths.filter((_, k) => joined(k)).length;
      const empty = n * n - paths.flat().length;
      if (over) return;
      if (done === lines.length && empty) status(`All joined! Now fill the ${plural(empty, 'empty square')}.`);
      else status(`${done} of ${lines.length} joined. ${plural(empty, 'empty square')}.`);
    }

    function begin(cell) {
      const k = dotAt.get(cell);
      if (k !== undefined) {
        if (locked.has(k)) return;
        active = k;
        paths[k] = [cell];
      } else {
        const owned = owner(cell);
        if (owned < 0 || locked.has(owned)) return;
        active = owned;
        paths[owned] = paths[owned].slice(0, paths[owned].indexOf(cell) + 1);
      }
      sound.tap();
    }

    function extend(cell) {
      const path = paths[active];
      const seen = path.indexOf(cell);
      if (seen >= 0) {
        path.length = seen + 1;
        return true;
      }
      const dot = dotAt.get(cell);
      if (joined(active) || !touching(path.at(-1), cell, n) || (dot !== undefined && dot !== active)) return false;
      const other = owner(cell);
      if (other >= 0) {
        if (locked.has(other)) return false;
        paths[other] = paths[other].slice(0, paths[other].indexOf(cell));
        if (paths[other].length < 2) paths[other] = [];
      }
      path.push(cell);
      if (joined(active)) sound.good();
      return true;
    }

    dragBoard(svg, {
      down(e) {
        const cell = cellAt(svg, e, { cols: n });
        if (!cell || over) return;
        begin(cell.r * n + cell.c);
        draw();
      },
      move(e) {
        const cell = active !== null && cellAt(svg, e, { cols: n });
        if (!cell) return;
        const target = cell.r * n + cell.c;
        // A quick swipe can skip squares, so walk there one square at a time.
        for (let guard = 0; guard < n * 2 && paths[active].at(-1) !== target; guard++) {
          const now = paths[active].at(-1);
          const dc = (target % n) - (now % n);
          const dr = Math.floor(target / n) - Math.floor(now / n);
          const tries = [Math.sign(dc), Math.sign(dr) * n].filter(Boolean);
          if (Math.abs(dr) > Math.abs(dc)) tries.reverse();
          if (!tries.some((step) => extend(now + step))) break;
        }
        draw();
      },
      up() {
        if (active !== null && paths[active].length < 2) paths[active] = [];
        active = null;
        draw();
        check();
      },
    });

    function check() {
      if (over || !paths.every((_, k) => joined(k)) || paths.flat().length < n * n) return;
      over = true;
      board.classList.add('solved');
      status('Every dot joined!');
      finish({ rating: hintRating(hints), note: hints ? `Solved with ${plural(hints, 'hint')}` : 'Solved with no hints' });
    }

    controls.append(h('div', { class: 'row' },
      button('Clear', () => {
        if (over) return;
        paths.forEach((_, k) => !locked.has(k) && (paths[k] = []));
        draw();
      }, { icon: 'erase' }),
      button('Hint', () => {
        if (over) return;
        const same = (k) => paths[k].length === lines[k].length && paths[k].every((c) => lines[k].includes(c));
        const k = lines.findIndex((_, i) => !locked.has(i) && !same(i));
        if (k < 0) return;
        hints++;
        locked.add(k);
        paths[k] = [...lines[k]];
        paths.forEach((path, i) => {
          if (i === k) return;
          const cut = path.findIndex((c) => lines[k].includes(c));
          if (cut >= 0) paths[i] = cut < 2 ? [] : path.slice(0, cut);
        });
        sound.good();
        draw();
        check();
      }, { icon: 'hint' }),
    ));
    draw();
  },
};
