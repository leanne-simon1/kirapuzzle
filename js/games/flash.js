import { Ladder, makeTrail } from '../engine/memory.js';
import { plural, reachRating, roundMarks, tileGrid, waitForButton } from './shared.js';

const LEVELS = [
  { size: 4, start: 4, goals: [6, 5], turn: false },
  { size: 5, start: 5, goals: [8, 7], turn: false },
  { size: 5, start: 4, goals: [6, 5], turn: true },
];
const ROUNDS = 6;

export const flash = {
  id: 'flash',
  name: 'Pattern Flash',
  family: 'memory',
  best: { label: 'Biggest pattern', unit: 'tile' },

  async start({ board, controls, status, level, clock, sound, finish }) {
    const { size, start, goals, turn } = LEVELS[level];
    const ladder = new Ladder(start, Math.floor((size * size) / 2));
    const marks = roundMarks(ROUNDS);
    let tapped = () => {};
    const { el, tiles, lock } = tileGrid(size, 'squares', (i) => tapped(i));
    lock(true);
    board.append(marks.el, el);
    let angle = 0;

    await waitForButton(controls, 'Start');
    controls.replaceChildren();

    for (let round = 0; round < ROUNDS; round++) {
      marks.now(round);
      const pattern = new Set(makeTrail(size * size, ladder.length));
      status(`Look! ${pattern.size} tiles.`);
      await clock.wait(700);
      pattern.forEach((i) => tiles[i].classList.add('lit'));
      sound.note(7);
      await clock.wait(1100 + pattern.size * 220);
      tiles.forEach((t) => t.classList.remove('lit'));
      await clock.wait(350);
      if (turn) {
        status('Watch it turn.');
        angle += 90;
        el.style.transform = `rotate(${angle}deg)`;
        await clock.wait(1000);
      }

      lock(false);
      const good = await new Promise((done) => {
        const left = new Set(pattern);
        let slips = 0;
        const say = () => status(`Find ${plural(left.size, 'tile')}.${slips ? ' One slip used.' : ''}`);
        say();
        tapped = (i) => {
          if (tiles[i].matches('.done, .wrong')) return;
          if (left.delete(i)) {
            tiles[i].classList.add('done');
            sound.note(i % 10);
            if (!left.size) return done(true);
          } else {
            tiles[i].classList.add('wrong');
            sound.tap();
            if (++slips === 2) return done(false);
          }
          say();
        };
      });
      lock(true);
      tapped = () => {};
      ladder.record(good);
      marks.mark(round, good);
      if (good) {
        sound.good();
        status('You found them all!');
        await clock.wait(900);
      } else {
        sound.miss();
        status('Not quite. Here is the pattern.');
        pattern.forEach((i) => tiles[i].classList.add('shown'));
        await clock.wait(2000);
      }
      tiles.forEach((t) => (t.className = 'tile'));
    }
    finish({ rating: reachRating(ladder.best, goals), score: ladder.best, note: ladder.best ? `Biggest pattern: ${ladder.best} tiles` : 'Good effort. Have another go!' });
  },
};
