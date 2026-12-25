import { h } from '../ui.js';
import { Ladder, makeTrail } from '../engine/memory.js';
import { reachRating, roundMarks, tileGrid, waitForButton } from './shared.js';

const LEVELS = [
  { size: 3, start: 3, goals: [5, 4], reverse: false },
  { size: 4, start: 4, goals: [6, 5], reverse: false },
  { size: 4, start: 3, goals: [5, 4], reverse: true },
];
const ROUNDS = 6;

export const echo = {
  id: 'echo',
  name: 'Echo Path',
  family: 'memory',
  best: { label: 'Longest path', unit: 'step' },

  async start({ board, controls, status, level, clock, sound, buddy, finish }) {
    const { size, start, goals, reverse } = LEVELS[level];
    const ladder = new Ladder(start, size * size);
    const marks = roundMarks(ROUNDS);
    let tapped = () => {};
    const { el, tiles, lock } = tileGrid(size, 'stones', (i) => tapped(i));
    lock(true);
    board.append(marks.el, el);
    const visitor = h('span', { class: 'visitor', art: buddy() });

    await waitForButton(controls, 'Start');
    controls.replaceChildren();

    for (let round = 0; round < ROUNDS; round++) {
      marks.now(round);
      const trail = makeTrail(size * size, ladder.length);
      status(`Watch ${trail.length} hops.`);
      await clock.wait(700);
      for (const i of trail) {
        tiles[i].classList.add('lit');
        tiles[i].append(visitor);
        sound.note(i);
        await clock.wait(level === 0 ? 720 : 620);
        tiles[i].classList.remove('lit');
        visitor.remove();
        await clock.wait(180);
      }

      const answer = reverse ? [...trail].reverse() : trail;
      status(reverse ? 'Your turn. Last hop first!' : 'Your turn. Same order.');
      lock(false);
      const good = await new Promise((done) => {
        let at = 0;
        tapped = (i) => {
          sound.note(i);
          if (i !== answer[at]) {
            tiles[i].classList.add('wrong');
            return done(false);
          }
          tiles[i].classList.add('done');
          tiles[i].textContent = ++at;
          if (at === answer.length) done(true);
        };
      });
      lock(true);
      tapped = () => {};
      ladder.record(good);
      marks.mark(round, good);
      if (good) {
        sound.good();
        status(round < ROUNDS - 1 ? 'Yes! One more hop next time.' : 'Yes!');
        await clock.wait(900);
      } else {
        sound.miss();
        status('Not quite. Here is the path.');
        await clock.wait(500);
        tiles.forEach((t) => (t.className = 'tile'));
        answer.forEach((i, n) => {
          tiles[i].textContent = n + 1;
          tiles[i].classList.add('shown');
        });
        await clock.wait(2200);
      }
      tiles.forEach((t) => {
        t.className = 'tile';
        t.textContent = '';
      });
    }
    finish({ rating: reachRating(ladder.best, goals), score: ladder.best, note: ladder.best ? `Longest path: ${ladder.best} hops` : 'Good effort. Have another go!' });
  },
};
