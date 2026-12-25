import { button, h } from '../ui.js';
import { makeSudoku } from '../engine/sudoku.js';
import { range } from '../engine/random.js';
import { hintRating, plural } from './shared.js';

const LEVELS = [
  { boxRows: 2, boxCols: 2, clues: 7 },
  { boxRows: 2, boxCols: 3, clues: 19 },
  { boxRows: 2, boxCols: 3, clues: 11 },
];

export const sudoku = {
  id: 'sudoku',
  name: 'Mini Sudoku',
  family: 'puzzle',
  keep: true,

  start({ board, controls, status, level, sound, finish, onkey }) {
    const { size, boxRows, boxCols, peers, puzzle, solution } = makeSudoku(LEVELS[level]);
    const values = [...puzzle];
    const notes = puzzle.map(() => new Set());
    const fixed = puzzle.map(Boolean);
    let chosen = puzzle.indexOf(0);
    let noting = false;
    let hints = 0;
    let over = false;
    const history = [];

    const cells = range(size * size).map((i) => {
      const r = Math.floor(i / size);
      const c = i % size;
      const edges = [r % boxRows === 0 && 'top', c % boxCols === 0 && 'left', c === size - 1 && 'right', r === size - 1 && 'bottom'];
      return h('button', { type: 'button', class: ['cell', ...edges.filter(Boolean)].join(' '), onclick: () => choose(i) });
    });
    board.append(h('div', { class: 'sudoku', vars: { '--n': size, '--note': boxCols } }, ...cells));

    const pad = range(size).map((k) => h('button', { type: 'button', class: 'key', onclick: () => enter(k + 1) }, String(k + 1)));
    const noteBtn = button('Notes', () => {
      noting = !noting;
      draw();
    }, { icon: 'pencil', 'aria-pressed': 'false' });
    controls.append(
      h('div', { class: 'pad', vars: { '--n': size } }, ...pad),
      h('div', { class: 'tools' },
        button('Undo', undo, { icon: 'undo' }),
        button('Erase', () => enter(0), { icon: 'erase' }),
        noteBtn,
        button('Hint', hint, { icon: 'hint' })),
    );

    const clashes = (i) => values[i] && peers[i].some((p) => values[p] === values[i]);

    function draw() {
      const value = values[chosen];
      cells.forEach((cell, i) => {
        cell.classList.toggle('fixed', fixed[i]);
        cell.classList.toggle('chosen', i === chosen);
        cell.classList.toggle('near', peers[chosen].includes(i));
        cell.classList.toggle('same', !!value && values[i] === value && i !== chosen);
        const clash = !!clashes(i);
        cell.classList.toggle('clash', clash);
        const where = `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}`;
        cell.setAttribute('aria-label', `${where}, ${values[i] || 'empty'}${clash ? ', clash' : ''}`);
        if (values[i] || !notes[i].size) cell.textContent = values[i] || '';
        else cell.replaceChildren(h('span', { class: 'notes' }, ...range(size).map((k) => h('i', {}, notes[i].has(k + 1) ? String(k + 1) : ''))));
      });
      pad.forEach((key, k) => key.classList.toggle('used-up', values.filter((v) => v === k + 1).length >= size));
      noteBtn.setAttribute('aria-pressed', String(noting));
      if (over) return;
      const empty = values.filter((v) => !v).length;
      if (values.some((_, i) => clashes(i))) status('Two numbers clash. Look for the dots.');
      else if (noting) status('Notes on: pencil in your maybes.');
      else status(`${plural(empty, 'square')} to fill.`);
    }

    const remember = () => history.push({ values: [...values], notes: notes.map((n) => new Set(n)) });

    function undo() {
      const last = history.pop();
      if (!last || over) return;
      last.values.forEach((v, i) => (values[i] = v));
      last.notes.forEach((n, i) => (notes[i] = n));
      draw();
    }

    function choose(i) {
      if (over) return;
      chosen = i;
      draw();
    }

    function put(i, value) {
      values[i] = value;
      notes[i].clear();
      if (value) peers[i].forEach((p) => notes[p].delete(value));
    }

    function enter(value) {
      if (over || fixed[chosen]) return;
      remember();
      if (noting && value) {
        if (values[chosen]) values[chosen] = 0;
        if (!notes[chosen].delete(value)) notes[chosen].add(value);
        sound.tap();
      } else {
        put(chosen, values[chosen] === value ? 0 : value);
        sound.tap();
      }
      check();
    }

    function hint() {
      if (over) return;
      // Fix a wrong number first, else fill the chosen square, else any empty one.
      const wrong = values.findIndex((v, i) => v && v !== solution[i]);
      const i = wrong >= 0 ? wrong : values[chosen] ? values.indexOf(0) : chosen;
      if (i < 0) return;
      hints++;
      remember();
      put(i, solution[i]);
      chosen = i;
      check();
    }

    function check() {
      if (values.every((v, i) => v && !clashes(i))) {
        over = true;
        chosen = 0;
        draw();
        board.classList.add('solved');
        finish({ rating: hintRating(hints), note: hints ? `Solved with ${plural(hints, 'hint')}` : 'Solved with no hints' });
      } else draw();
    }

    onkey((key) => {
      const move = { ArrowUp: -size, ArrowDown: size, ArrowLeft: -1, ArrowRight: 1 }[key];
      if (move) choose((chosen + move + size * size) % (size * size));
      else if (+key >= 1 && +key <= size) enter(+key);
      else if (key === 'Backspace' || key === 'Delete') enter(0);
      else return false;
      return true;
    });
    draw();
  },
};
