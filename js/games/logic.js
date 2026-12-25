import { button, cellAt, dragBoard, h } from '../ui.js';
import { cluesFor, columns, makePicture } from '../engine/nonogram.js';
import { pick } from '../engine/random.js';
import { hintRating, plural } from './shared.js';

const SIZES = [5, 8, 10];
const STARTS = ['Bo', 'Zib', 'Mo', 'Pix', 'Wub', 'Tiz', 'Gru', 'Nim', 'Fiz', 'Lop'];
const ENDINGS = ['bit', 'zle', 'moo', 'kin', 'dot', 'ling', 'bop', 'tron'];

export const logic = {
  id: 'logic',
  name: 'Picture Logic',
  family: 'puzzle',
  keep: true,

  start({ board, controls, status, level, sound, finish }) {
    const n = SIZES[level];
    const puzzle = makePicture({ size: n });
    const marks = puzzle.grid.map((row) => row.map(() => 0)); // 0 empty, 1 filled, 2 crossed
    const step = level === 0 ? 6 : 5.4;
    const left = Math.max(...puzzle.rows.map((c) => c.length)) * step + 2;
    const top = Math.max(...puzzle.cols.map((c) => c.length)) * step + 2;
    const width = left + n * 10 + 1;
    const height = top + n * 10 + 1;
    let tool = 1;
    let brush = null;
    let hints = 0;
    let over = false;
    const history = [];

    const clue = (runs, x, y, dx, dy, kind, i) =>
      `<g class="clue" data-${kind}="${i}">${runs.map((v, k) => {
        const back = runs.length - 1 - k;
        return `<text x="${x - dx * back - (v > 9 ? 1 : 0)}" y="${y - dy * back}" dy=".36em">${v}</text>`;
      }).join('')}</g>`;

    board.style.setProperty('--ratio', width / height);
    const view = h('div', { class: 'svg-board', art: `
      <svg class="logic size-${n}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Picture grid">
        <rect class="band row-band" x="0" width="${left + n * 10}" height="10"/>
        <rect class="band col-band" y="0" width="10" height="${top + n * 10}"/>
        ${puzzle.rows.map((runs, r) => clue(runs, left - 4, top + r * 10 + 5, step, 0, 'row', r)).join('')}
        ${puzzle.cols.map((runs, c) => clue(runs, left + c * 10 + 5, top - 4, 0, step, 'col', c)).join('')}
        <g transform="translate(${left} ${top})">
          ${marks.map((row, r) => row.map((_, c) => `<g class="sq" transform="translate(${c * 10} ${r * 10})"><rect class="base" width="10" height="10"/><rect class="ink" x=".7" y=".7" width="8.600" height="8.600" rx="1.400"/><path class="x" d="M3.300 3.300l3.400 3.400M6.700 3.300l-3.400 3.400"/></g>`).join('')).join('')}
          <path class="grid" d="${Array.from({ length: n + 1 }, (_, i) => `M0 ${i * 10}h${n * 10}M${i * 10} 0v${n * 10}`).join('')}"/>
          <path class="grid strong" d="${[0, 5, n].filter((v) => v <= n).map((i) => `M0 ${i * 10}h${n * 10}M${i * 10} 0v${n * 10}`).join('')}"/>
        </g>
      </svg>`.replace(/(\.\d)00/g, '$1') });
    board.append(view);
    const svg = view.querySelector('svg');
    const squares = [...view.querySelectorAll('.sq')];
    const bandRow = view.querySelector('.row-band');
    const bandCol = view.querySelector('.col-band');
    const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    const filled = (line) => cluesFor(line.map((v) => (v === 1 ? 1 : 0)));

    function ink(i) {
      const v = marks[Math.floor(i / n)][i % n];
      squares[i].classList.toggle('on', v === 1);
      squares[i].classList.toggle('no', v === 2);
    }

    function draw() {
      squares.forEach((_, i) => ink(i));
      const rowsDone = marks.map((row, r) => same(filled(row), puzzle.rows[r]));
      const colsDone = columns(marks).map((col, c) => same(filled(col), puzzle.cols[c]));
      rowsDone.forEach((ok, r) => view.querySelector(`[data-row="${r}"]`).classList.toggle('done', ok));
      colsDone.forEach((ok, c) => view.querySelector(`[data-col="${c}"]`).classList.toggle('done', ok));
      if (over) return;
      const todo = [...rowsDone, ...colsDone].filter((ok) => !ok).length;
      status(tool === 1 ? `Fill squares. ${plural(todo, 'line')} to go.` : 'Cross out squares that must stay empty.');
      if (todo) return;
      over = true;
      const name = puzzle.name ?? `${pick(STARTS)}${pick(ENDINGS)}`;
      board.classList.add('solved');
      status(puzzle.name ? `It's a ${name}!` : `You found a pixel critter. Meet ${name}!`);
      finish({ rating: hintRating(hints), note: puzzle.name ? `The picture was a ${name}` : `You found ${name} the critter`, delay: 1900 });
    }

    const where = (e) => cellAt(svg, e, { left, top, cols: n });
    function paint(cell) {
      // While dragging, only change squares like the first one touched.
      if (marks[cell.r][cell.c] !== brush.from) return;
      marks[cell.r][cell.c] = brush.to;
      ink(cell.r * n + cell.c);
      sound.tap();
    }
    const band = (cell) => {
      bandRow.classList.toggle('on', !!cell);
      bandCol.classList.toggle('on', !!cell);
      if (!cell) return;
      bandRow.setAttribute('y', top + cell.r * 10);
      bandCol.setAttribute('x', left + cell.c * 10);
    };
    dragBoard(svg, {
      down(e) {
        const cell = where(e);
        if (!cell || over) return;
        const from = marks[cell.r][cell.c];
        history.push(marks.map((row) => [...row]));
        brush = { from, to: from === tool ? 0 : tool, at: cell };
        paint(cell);
        band(cell);
      },
      move(e) {
        if (!brush) return;
        const cell = where(e);
        if (!cell) return;
        // A quick swipe can skip squares, so paint every one along the way.
        const gap = Math.max(Math.abs(cell.r - brush.at.r), Math.abs(cell.c - brush.at.c));
        for (let i = 1; i <= gap; i++) {
          paint({
            r: Math.round(brush.at.r + ((cell.r - brush.at.r) * i) / gap),
            c: Math.round(brush.at.c + ((cell.c - brush.at.c) * i) / gap),
          });
        }
        brush.at = cell;
        band(cell);
      },
      up() {
        brush = null;
        band(null);
        draw();
      },
    });
    const toolButtons = [['Fill', 'fill', 1], ['Cross', 'cross', 2]].map(([label, icon, value]) =>
      button(label, () => {
        tool = value;
        toolButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === value - 1)));
        draw();
      }, { icon, 'aria-pressed': String(value === 1) }));

    controls.append(
      h('div', { class: 'row' }, ...toolButtons),
      h('div', { class: 'row' },
        button('Undo', () => {
          const last = history.pop();
          if (!last || over) return;
          last.forEach((row, r) => (marks[r] = row));
          draw();
        }, { icon: 'undo' }),
        button('Hint', () => {
          if (over) return;
          // Correct a mistake if there is one, otherwise reveal a filled square.
          const all = squares.map((_, i) => ({ r: Math.floor(i / n), c: i % n }));
          const wrong = all.filter(({ r, c }) => marks[r][c] === 1 ? !puzzle.grid[r][c] : marks[r][c] === 2 && puzzle.grid[r][c]);
          const open = all.filter(({ r, c }) => puzzle.grid[r][c] && marks[r][c] === 0);
          const spot = wrong.length ? pick(wrong) : open.length ? pick(open) : null;
          if (!spot) return;
          hints++;
          history.push(marks.map((row) => [...row]));
          marks[spot.r][spot.c] = puzzle.grid[spot.r][spot.c] ? 1 : 2;
          const sq = squares[spot.r * n + spot.c];
          sq.classList.remove('hinted');
          requestAnimationFrame(() => sq.classList.add('hinted'));
          sound.good();
          draw();
        }, { icon: 'hint' })),
    );
    draw();
  },
};
