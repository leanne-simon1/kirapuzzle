import { h, ICONS } from '../ui.js';
import { CREATURES, LINE_IDS, creatureSVG, eggSVG } from '../creatures.js';
import { range, sample, shuffle } from '../engine/random.js';
import { plural } from './shared.js';

const LEVELS = [
  { pairs: 6, wide: [4, 3], tall: [3, 4] },
  { pairs: 10, wide: [5, 4], tall: [4, 5] },
  { pairs: 12, wide: [6, 4], tall: [4, 6] },
];

/** Card faces. Hard uses families of three, so the cards look alike. */
function faces(level, count) {
  if (level < 2) return sample(LINE_IDS, count).map((id) => ({ id, stage: 3 - level }));
  return sample(LINE_IDS, count / 3).flatMap((id) => range(3).map((s) => ({ id, stage: s + 1 })));
}

export const pairs = {
  id: 'pairs',
  name: 'Pairs',
  family: 'memory',
  keep: true,
  best: { label: 'Fewest turns', unit: 'turn', low: true },

  start({ board, status, level, clock, sound, finish }) {
    const { pairs: total, wide, tall } = LEVELS[level];
    const [cols, rows] = matchMedia('(orientation: landscape)').matches ? wide : tall;
    const deck = shuffle(faces(level, total).flatMap((face) => [face, face]));
    let open = [];
    let turns = 0;
    let left = total;
    let busy = false;

    const say = (text) => status(`${text ? `${text} ` : ''}${plural(left, 'pair')} left. ${plural(turns, 'turn')}.`);
    const cards = deck.map((face, i) => {
      const name = CREATURES[face.id].names[face.stage - 1];
      const card = h('button', { type: 'button', class: 'card', 'aria-label': `Card ${i + 1}, face down`, onclick: () => flip(i) },
        h('span', { class: 'card-back', art: eggSVG('nature', 0, 7) }),
        h('span', { class: 'card-face', art: creatureSVG(face.id, face.stage) }));
      return { card, face, name };
    });
    board.style.setProperty('--ratio', cols / rows);
    board.append(h('div', { class: 'cards', vars: { '--n': cols } }, ...cards.map((c) => c.card)));
    say('Turn over two cards.');

    const turn = ({ card, name }, i, up) => {
      card.classList.toggle('up', up);
      card.setAttribute('aria-label', up ? name : `Card ${i + 1}, face down`);
    };

    async function flip(i) {
      if (busy || cards[i].card.matches('.up, .won')) return;
      sound.tap();
      turn(cards[i], i, true);
      open.push(i);
      if (open.length < 2) return;
      turns++;
      const [a, b] = open;
      open = [];
      if (cards[a].face === cards[b].face) {
        left--;
        [a, b].forEach((n) => {
          const { card, name } = cards[n];
          card.classList.add('won');
          card.setAttribute('aria-label', `${name}, matched`);
          card.querySelector('.card-face').append(h('span', { class: 'won-tick', art: ICONS.tick }));
        });
        sound.good();
        say(`${cards[a].name}!`);
        if (left) return;
        const rating = turns <= total * 2.2 ? 3 : turns <= total * 3 ? 2 : 1;
        finish({ rating, score: turns, note: `Done in ${turns} turns` });
      } else {
        busy = true;
        say('No match.');
        await clock.wait(level === 2 ? 1200 : 950);
        turn(cards[a], a, false);
        turn(cards[b], b, false);
        busy = false;
      }
    }
  },
};
