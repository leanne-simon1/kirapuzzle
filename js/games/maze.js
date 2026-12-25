import { button, cellAt, dragBoard, h } from '../ui.js';
import { DIRS, explore, makeMaze, route } from '../engine/maze.js';
import { plural } from './shared.js';

const LEVELS = [
  { n: 8, branch: 0.05, gems: 0, dark: false, goals: [1.5, 2.5] },
  { n: 12, branch: 0.12, gems: 3, dark: false, goals: [1.5, 2.3] },
  { n: 12, branch: 0.08, gems: 0, dark: true, goals: [1.8, 3] },
];
const FREE_PEEKS = 2;
const STUDY = 10;

const wallPath = ({ cols, rows, open }) => {
  let d = '';
  for (let i = 0; i < cols * rows; i++) {
    const x = (i % cols) * 10;
    const y = Math.floor(i / cols) * 10;
    if (!(open[i] & DIRS[0].bit)) d += `M${x} ${y}h10`;
    if (!(open[i] & DIRS[3].bit)) d += `M${x} ${y}v10`;
    if (i % cols === cols - 1) d += `M${x + 10} ${y}v10`;
    if (i >= cols * (rows - 1)) d += `M${x} ${y + 10}h10`;
  }
  return d;
};

export const maze = {
  id: 'maze',
  name: 'Maze',
  family: 'puzzle',
  keep: true,
  best: { label: 'Fewest extra steps', unit: 'step', low: true },

  async start({ board, controls, status, level, clock, sound, buddy, finish, onkey }) {
    const { n, branch, gems, dark, goals } = LEVELS[level];
    const puzzle = makeMaze({ cols: n, rows: n, branch, gems });
    const at = (i) => ({ x: (i % n) * 10 + 5, y: Math.floor(i / n) * 10 + 5 });
    const star = 'M0-4 1.2-1.4 4-1.2 1.9.7 2.5 3.5 0 2 -2.5 3.5 -1.9.7 -4-1.2 -1.2-1.4Z';
    const goal = at(puzzle.goal);

    const view = h('div', { class: 'svg-board', art: `
      <svg class="maze" viewBox="-1 -1 ${n * 10 + 2} ${n * 10 + 2}" role="img" aria-label="Maze. Use the arrow keys or drag.">
        <defs>
          <radialGradient id="glow"><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
          <mask id="torch" maskUnits="userSpaceOnUse" x="-1" y="-1" width="${n * 10 + 2}" height="${n * 10 + 2}">
            <circle class="torch" r="21" fill="url(#glow)"/></mask>
        </defs>
        <polyline class="trail"/>
        <polyline class="guide"/>
        <g class="walls"><path d="${wallPath(puzzle)}"/></g>
        <rect class="edge" x="0" y="0" width="${n * 10}" height="${n * 10}"/>
        <g transform="translate(${goal.x} ${goal.y})"><path class="goal" d="${star}"/></g>
        ${puzzle.gems.map((g) => `<path class="gem" data-cell="${g}" transform="translate(${at(g).x} ${at(g).y})" d="M0-3.2 3-.6 0 3.4-3-.6Z"/>`).join('')}
        <g class="walker"><g transform="translate(-6.5 -7.2)">${buddy().replace('<svg', '<svg width="13" height="13"')}</g></g>
      </svg>` });
    board.append(view);
    const svg = view.querySelector('.maze');
    const walker = view.querySelector('.walker');
    const torch = view.querySelector('.torch');
    const walls = view.querySelector('.walls');
    const trail = view.querySelector('.trail');
    const guide = view.querySelector('.guide');
    const points = (cells) => cells.map((i) => `${at(i).x},${at(i).y}`).join(' ');

    let player = puzzle.start;
    let path = [player];
    let steps = 0;
    let helps = 0;
    let frozen = false;
    let over = false;
    const left = new Set(puzzle.gems);

    const draw = () => {
      const { x, y } = at(player);
      walker.style.transform = `translate(${x}px, ${y}px)`;
      torch.setAttribute('cx', x);
      torch.setAttribute('cy', y);
      trail.setAttribute('points', points(path));
    };
    const say = () => status(left.size ? `Collect ${plural(left.size, 'gem')}, then reach the star.` : 'Reach the star.');

    function stepTo(cell) {
      player = cell;
      steps++;
      if (path.at(-2) === cell) path.pop();
      else path.push(cell);
      if (left.delete(cell)) {
        view.querySelector(`[data-cell="${cell}"]`).classList.add('got');
        sound.good();
        // The trail starts again from each gem, so doubling back stays readable.
        path = [cell];
        say();
      }
      if (cell === puzzle.goal && !left.size) {
        over = true;
        walls.removeAttribute('mask');
        const ratio = steps / puzzle.best;
        const rating = ratio <= goals[0] ? 3 : ratio <= goals[1] ? 2 : 1;
        const helped = helps > (dark ? FREE_PEEKS : 0);
        const extra = steps - puzzle.best;
        finish({ rating: helped ? Math.min(2, rating) : rating, score: extra, note: extra ? `${plural(extra, 'extra step')}` : 'The perfect path!' });
      }
    }

    // Follow the finger, but only along open corridors: never solve a bend for the player.
    function follow(target) {
      if (frozen || over || target === player) return;
      const way = route(puzzle, player, target);
      const straight = Math.abs((target % n) - (player % n)) + Math.abs(Math.floor(target / n) - Math.floor(player / n));
      const oneLine = target % n === player % n || Math.floor(target / n) === Math.floor(player / n);
      if (way.length - 1 !== straight || (!oneLine && straight > 4)) return;
      for (const cell of way.slice(1)) {
        stepTo(cell);
        if (over) break;
      }
      draw();
    }
    const drag = (e) => {
      const cell = cellAt(svg, e, { cols: n });
      if (cell) follow(cell.r * n + cell.c);
    };
    dragBoard(svg, { down: drag, move: drag });
    onkey((key) => {
      const i = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(key);
      if (i < 0 || frozen || over) return false;
      const { dr, dc, bit } = DIRS[i];
      if (puzzle.open[player] & bit) {
        stepTo(player + dr * n + dc);
        draw();
      }
      return true;
    });
    draw();

    async function hint() {
      helps++;
      const next = left.size
        ? [...left].sort((a, b) => explore(puzzle, player).dist[a] - explore(puzzle, player).dist[b])[0]
        : puzzle.goal;
      guide.setAttribute('points', points(route(puzzle, player, next).slice(0, 8)));
      guide.classList.add('on');
      await clock.wait(2600);
      guide.classList.remove('on');
    }

    if (!dark) {
      say();
      controls.replaceChildren(button('Hint', hint, { icon: 'hint' }));
      return;
    }

    // Hard: study the whole maze, then carry it in your head.
    frozen = true;
    let ready = false;
    controls.replaceChildren(button("I'm ready", () => (ready = true), { kind: 'primary' }));
    for (let s = STUDY * 10; s > 0 && !ready; s--) {
      if (s % 10 === 0) status(`Study the maze. Lights out in ${s / 10}.`);
      await clock.wait(100);
    }
    const lightsOut = () => {
      walls.setAttribute('mask', 'url(#torch)');
      frozen = false;
    };
    lightsOut();
    status('Lights out! Find the star.');
    const peek = button(`Peek (${FREE_PEEKS} free)`, async () => {
      if (frozen || over) return;
      helps++;
      frozen = true;
      walls.removeAttribute('mask');
      await clock.wait(2500);
      lightsOut();
      const free = FREE_PEEKS - helps;
      peek.lastChild.textContent = free > 0 ? `Peek (${free} free)` : 'Peek';
      status(free === 0 ? 'No free peeks left. More peeks cost a star.' : 'Lights out! Find the star.');
    }, { icon: 'eye' });
    controls.replaceChildren(peek);
  },
};
