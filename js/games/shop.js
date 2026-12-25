import { h } from '../ui.js';
import { Ladder, makeList } from '../engine/memory.js';
import { plural, reachRating, roundMarks, waitForButton } from './shared.js';

const ITEMS = Object.entries({
  apple: '🍎', banana: '🍌', bread: '🍞', carrot: '🥕', cheese: '🧀', cookie: '🍪', egg: '🥚', grapes: '🍇',
  honey: '🍯', lemon: '🍋', milk: '🥛', mushroom: '🍄', pancakes: '🥞', pear: '🍐', pineapple: '🍍', pizza: '🍕',
  popcorn: '🍿', strawberry: '🍓', sushi: '🍣', watermelon: '🍉', balloon: '🎈', book: '📖', candle: '🕯️', flowers: '💐',
  kite: '🪁', paint: '🎨', pencil: '✏️', soap: '🧼', sock: '🧦', torch: '🔦',
}).map(([name, art]) => ({ name, art }));

const LEVELS = [
  { start: 3, goals: [6, 5], ordered: false, shelf: 9, swaps: () => 0 },
  { start: 3, goals: [5, 4], ordered: true, shelf: 12, swaps: () => 0 },
  { start: 3, goals: [5, 4], ordered: true, shelf: 12, swaps: (n) => (n > 4 ? 2 : 1) },
];
const ROUNDS = 5;

const picture = (item) => [h('span', { class: 'item-art', 'aria-hidden': 'true' }, item.art), h('span', {}, item.name)];

export const shop = {
  id: 'shop',
  name: 'Shopping List',
  family: 'memory',
  best: { label: 'Longest list', unit: 'item' },

  async start({ board, controls, status, level, clock, sound, finish }) {
    const { start, goals, ordered, shelf, swaps } = LEVELS[level];
    const ladder = new Ladder(start, 7);
    const marks = roundMarks(ROUNDS);
    const view = h('div', { class: 'shop' });
    board.classList.add('loose');
    board.append(marks.el, view);

    const note = (items) => h('ol', { class: `note ${ordered ? 'numbered' : ''}` }, ...items.map((item) => h('li', {}, ...picture(item))));

    for (let round = 0; round < ROUNDS; round++) {
      marks.now(round);
      const list = makeList({ items: ITEMS, length: ladder.length, swaps: swaps(ladder.length), shelf });
      view.replaceChildren(note(list.first));
      status(ordered ? 'Remember the list in order.' : 'Remember the list.');
      await waitForButton(controls, 'Got it');

      for (const { from, to } of list.changes) {
        view.replaceChildren(h('div', { class: 'swap' },
          h('div', { class: 'out' }, h('b', {}, 'Cross off'), ...picture(from)),
          h('div', { class: 'in' }, h('b', {}, 'Get this'), ...picture(to))));
        status('The list has changed! Same spot, new item.');
        await waitForButton(controls, 'Got it');
      }
      controls.replaceChildren();

      const good = await new Promise((done) => {
        const taken = [];
        let slips = 0;
        const say = () => {
          const left = list.final.length - taken.length;
          status(`${ordered ? `Pick item ${taken.length + 1}.` : 'Fill your basket.'} ${left} to go.${slips ? ' One slip used.' : ''}`);
        };
        const pick = (item, el) => {
          if (el.matches('.done, .wrong') || view.classList.contains('locked')) return;
          const right = ordered ? list.final[taken.length] === item : list.final.includes(item);
          if (right) {
            taken.push(item);
            el.classList.add('done');
            sound.note(taken.length + 3);
            if (ordered) el.append(h('span', { class: 'badge' }, String(taken.length)));
            if (taken.length === list.final.length) return done(true);
          } else {
            sound.tap();
            el.classList.add('wrong');
            // In an ordered list the item may still be right later, so the mark fades.
            if (ordered) clock.wait(700).then(() => el.classList.remove('wrong'));
            if (++slips === 2) return done(false);
          }
          say();
        };
        view.replaceChildren(h('div', { class: 'shelf' }, ...list.shelf.map((item) => {
          const el = h('button', { type: 'button', class: 'item', onclick: () => pick(item, el) }, ...picture(item));
          return el;
        })));
        say();
      });

      view.classList.add('locked');
      ladder.record(good);
      marks.mark(round, good);
      if (good) {
        sound.good();
        status('You got everything!');
        await clock.wait(1100);
      } else {
        sound.miss();
        await clock.wait(700);
        view.replaceChildren(note(list.final));
        status('Not quite. This was the list.');
        await waitForButton(controls, round < ROUNDS - 1 ? 'Next list' : 'Finish');
      }
      view.classList.remove('locked');
    }
    controls.replaceChildren();
    finish({ rating: reachRating(ladder.best, goals), score: ladder.best, note: ladder.best ? `Longest list: ${plural(ladder.best, 'item')}` : 'Good effort. Have another go!' });
  },
};
