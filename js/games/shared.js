import { h, button, ICONS } from '../ui.js';

/** Puzzle games share one rule: no hints is 3 stars, one or two is 2, more is 1. */
export const hintRating = (hints) => (hints === 0 ? 3 : hints <= 2 ? 2 : 1);

/** Rating from the longest length reached in a memory game. goals = [three stars, two stars]. */
export const reachRating = (best, [three, two]) => (best >= three ? 3 : best >= two ? 2 : 1);

/** One marker per round: a tick for a good round, a ring for a miss. */
export function roundMarks(total) {
  const el = h('div', { class: 'rounds', 'aria-hidden': 'true' }, ...Array.from({ length: total }, () => h('span')));
  return {
    el,
    now: (i) => el.children[i]?.classList.add('now'),
    mark(i, good) {
      const dot = el.children[i];
      dot.className = good ? 'good' : 'missed';
      if (good) dot.innerHTML = ICONS.tick;
    },
  };
}

/** Square grid of tile buttons used by Echo Path and Pattern Flash. */
export function tileGrid(size, className, ontap) {
  const tiles = Array.from({ length: size * size }, (_, i) =>
    h('button', { type: 'button', class: 'tile', 'aria-label': `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}`, onclick: () => ontap(i) }));
  const el = h('div', { class: `tiles ${className}`, vars: { '--n': size } }, ...tiles);
  const lock = (on) => el.classList.toggle('locked', on);
  return { el, tiles, lock };
}

/** Shows one button in the controls and resolves when it is pressed. */
export const waitForButton = (controls, label, options) =>
  new Promise((done) => controls.replaceChildren(button(label, done, { kind: 'primary', ...options })));

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
