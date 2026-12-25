import { button, cellAt, dragBoard, h } from '../ui.js';
import { makeWordSearch, snapLine } from '../engine/wordsearch.js';
import { wordPool } from '../words.js';
import { hintRating, plural } from './shared.js';

const LEVELS = [
  { size: 8, count: 5, hideList: false },
  { size: 10, count: 7, hideList: false },
  { size: 12, count: 9, hideList: true },
];
const FREE_PEEKS = 3;

export const words = {
  id: 'words',
  name: 'Word Search',
  family: 'puzzle',
  keep: true,

  async start({ board, controls, status, level, options, clock, sound, finish }) {
    const { size, count, hideList } = LEVELS[level];
    const puzzle = makeWordSearch({ size, count, level, pool: wordPool(options.wordTheme, level) });
    const mid = (v) => v * 10 + 5;
    const view = h('div', { class: 'svg-board', art: `
      <svg class="letters" viewBox="0 0 ${size * 10} ${size * 10}" role="img" aria-label="Grid of letters">
        <g class="found"></g><line class="picking"/><circle class="spot" r="5"/>
        <g class="glyphs">${puzzle.grid.map((row, r) => row.map((ch, c) => `<text x="${mid(c)}" y="${mid(r)}" dy=".36em">${ch}</text>`).join('')).join('')}</g>
      </svg>` });
    board.append(view);
    const svg = view.querySelector('svg');
    const picking = view.querySelector('.picking');
    const spot = view.querySelector('.spot');

    const left = new Set(puzzle.words);
    let hints = 0;
    let peeks = 0;
    let from = null;
    let anchor = null;
    let cells = [];
    let over = false;

    const chips = new Map(puzzle.words.map((w) => [w, h('li', {}, h('span', {}, w), h('small', {}, `${w.length} letters`))]));
    const list = h('ul', { class: 'wordlist' }, ...chips.values());
    const say = (text = '') => status(`${text}${text ? ' ' : ''}${left.size ? `${plural(left.size, 'word')} to find.` : ''}`);

    const lineTo = (el, a, b) => {
      el.setAttribute('x1', mid(a.c));
      el.setAttribute('y1', mid(a.r));
      el.setAttribute('x2', mid(b.c) + 0.01);
      el.setAttribute('y2', mid(b.r));
    };
    const show = (on) => {
      picking.classList.toggle('on', on);
      if (on) lineTo(picking, cells[0], cells.at(-1));
    };

    function tryWord() {
      const read = cells.map(({ r, c }) => puzzle.grid[r][c]).join('');
      const word = [read, [...read].reverse().join('')].find((w) => left.has(w));
      if (!word) return false;
      left.delete(word);
      const mark = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      mark.setAttribute('class', `mark tint-${(puzzle.words.length - left.size) % 5}`);
      lineTo(mark, cells[0], cells.at(-1));
      view.querySelector('.found').append(mark);
      chips.get(word).classList.add('done');
      sound.good();
      say(`${word}!`);
      if (!left.size) {
        over = true;
        const helps = hints + Math.max(0, peeks - FREE_PEEKS);
        finish({ rating: hintRating(helps), note: `You found all ${count} words` });
      }
      return true;
    }

    dragBoard(svg, {
      down(e) {
        if (over) return;
        const cell = cellAt(svg, e, { cols: size });
        if (!cell) return;
        from = cell;
        cells = anchor ? snapLine(anchor, cell, size) : [cell];
        sound.tap();
        show(true);
      },
      move(e) {
        if (!from) return;
        const cell = cellAt(svg, e, { cols: size });
        if (!cell || (cell.r === from.r && cell.c === from.c && cells.length === 1)) return;
        if (cell.r !== from.r || cell.c !== from.c) anchor = null;
        cells = snapLine(anchor ?? from, cell, size);
        show(true);
      },
      up() {
        if (!from) return;
        const tap = cells.length === 1;
        if (!tap) tryWord();
        // A tap marks the first letter; the next tap marks the last one.
        anchor = tap && !anchor ? from : null;
        from = null;
        show(!!anchor);
      },
    });

    const hint = button('Hint', async () => {
      if (over) return;
      hints++;
      const word = [...left][0];
      const { r, c } = puzzle.placed.find((p) => p.word === word);
      spot.setAttribute('cx', mid(c));
      spot.setAttribute('cy', mid(r));
      spot.classList.add('on');
      status(`${word} starts here.`);
      await clock.wait(2600);
      spot.classList.remove('on');
      if (!over) say();
    }, { icon: 'hint' });

    if (!hideList) {
      controls.replaceChildren(list, hint);
      return say();
    }

    // Hard: hold the list in your head. Peeking is allowed.
    status('Read the list and remember as many as you can.');
    svg.classList.add('covered');
    over = true;
    await new Promise((done) => controls.replaceChildren(list, button('Hide the list', done, { kind: 'primary' })));
    over = false;
    svg.classList.remove('covered');
    list.classList.add('hidden-words');
    const peek = button(`Peek (${FREE_PEEKS} free)`, async () => {
      if (over || !list.classList.contains('hidden-words')) return;
      peeks++;
      list.classList.remove('hidden-words');
      await clock.wait(3500);
      list.classList.add('hidden-words');
      const free = FREE_PEEKS - peeks;
      peek.lastChild.textContent = free > 0 ? `Peek (${free} free)` : 'Peek';
    }, { icon: 'eye' });
    controls.replaceChildren(list, h('div', { class: 'row' }, peek, hint));
    say();
  },
};
