import { button, h } from '../ui.js';
import { CREATURES, LINE_IDS, creatureSVG, eggSVG } from '../creatures.js';
import { sample } from '../engine/random.js';
import { makeStream } from '../engine/memory.js';
import { waitForButton } from './shared.js';

const TURNS = 14;
const LEVELS = [
  { back: 1, kinds: 6, lures: 0, show: 0 },
  { back: 2, kinds: 6, lures: 0.2, show: 0 },
  { back: 2, kinds: 6, lures: 0.6, show: 1500 },
];
// Second palettes for Hard: the same creature in new colours does not count as a match.
const RECOLOUR = ['#d98cb3', '#fbeaf3', '#5a5fa8', '#ffd166'];

function faces(level) {
  if (level < 2) return sample(LINE_IDS, 6).map((id) => ({ id, art: creatureSVG(id, 2) }));
  return sample(LINE_IDS.filter((id) => id !== 'nebjoey'), 3).flatMap((id) => [
    { id, art: creatureSVG(id, 2) },
    { id, art: creatureSVG(id, 2, { colours: RECOLOUR }) },
  ]);
}

export const back = {
  id: 'back',
  name: 'Match-Back',
  family: 'memory',
  best: { label: 'Most right', unit: 'answer' },

  async start({ board, controls, status, level, clock, sound, finish }) {
    const { back: gap, kinds, lures, show } = LEVELS[level];
    const art = faces(level);
    const cards = makeStream({ kinds, back: gap, turns: TURNS, lures });
    const eggBack = eggSVG('space', 0, 7);
    const row = h('div', { class: 'stream' });
    const progress = h('div', { class: 'progress', 'aria-hidden': 'true' }, h('span'));
    board.classList.add('loose');
    board.append(progress, row);
    const ago = gap === 1 ? 'the last card' : `${gap} cards ago`;
    let right = 0;

    const cardView = (i, now) => {
      const face = art[cards[i].kind];
      const el = h('div', { class: `flipcard ${now ? 'now up' : ''} ${!now ? 'past' : ''}`, 'data-i': i },
        h('span', { class: 'card-back', art: eggBack }),
        h('span', { class: 'card-face', art: face.art, role: 'img', 'aria-label': CREATURES[face.id].names[1] }));
      return el;
    };

    for (let i = 0; i < cards.length; i++) {
      progress.firstChild.style.width = `${(i / cards.length) * 100}%`;
      const past = Array.from({ length: gap }, (_, k) => i - gap + k);
      const slots = past.map((n) => (n < 0 ? h('div', { class: 'flipcard empty' }) : cardView(n, false)));
      const now = cardView(i, true);
      row.replaceChildren(...slots, now);
      const target = slots[0];
      if (i >= gap) target.classList.add('target');

      if (i < gap) {
        status(gap === 1 ? 'Remember this card.' : `Remember this card. Card ${i + 1} of ${gap}.`);
        await waitForButton(controls, 'Next');
        continue;
      }

      status(`Is it the same as ${ago}?`);
      let answered = false;
      if (show) clock.wait(show).then(() => !answered && now.classList.remove('up'));
      const said = await new Promise((done) =>
        controls.replaceChildren(h('div', { class: 'choice' },
          button('Different', () => done(false), { kind: 'big' }),
          button('Same', () => done(true), { kind: 'big' }))));
      answered = true;
      controls.querySelectorAll('button').forEach((b) => (b.disabled = true));
      const correct = said === cards[i].match;
      now.classList.add('up', correct ? 'good' : 'missed');
      if (correct) {
        right++;
        sound.good();
        status('Yes!');
        await clock.wait(550);
      } else {
        sound.miss();
        target.classList.add('up');
        status(cards[i].match ? 'They were the same.' : 'They were different.');
        await clock.wait(1700);
      }
    }
    controls.replaceChildren();
    finish({ rating: right >= 13 ? 3 : right >= 10 ? 2 : 1, score: right, note: `${right} of ${TURNS} right` });
  },
};
