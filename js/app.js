import { button, Clock, h, iconButton, ICONS, sheet, starRow } from './ui.js';
import { FONTS, exportCode, importCode, replaceState, save, state } from './store.js';
import {
  COLLECTION_SIZE, LEVELS, QUEST_BONUS, bookFull, eggCost, eggReady, finishGame, found, hatch, nestFound,
  nestFull, quest, refreshDay, suggestLevel,
} from './rewards.js';
import { CREATURES, NESTS, creatureSVG, eggSVG, nestOf } from './creatures.js';
import { GUIDES, PICTOGRAMS } from './help.js';
import { THEMES } from './words.js';
import { pick } from './engine/random.js';
import { sound } from './sound.js';
import { echo } from './games/echo.js';
import { flash } from './games/flash.js';
import { pairs } from './games/pairs.js';
import { shop } from './games/shop.js';
import { back } from './games/back.js';
import { maze } from './games/maze.js';
import { words } from './games/words.js';
import { sudoku } from './games/sudoku.js';
import { links } from './games/links.js';
import { logic } from './games/logic.js';

const GAMES = [echo, flash, pairs, shop, back, maze, words, sudoku, links, logic];
const game = (id) => GAMES.find((g) => g.id === id);
const NAMES = Object.fromEntries(GAMES.map((g) => [g.id, g.name]));
const app = document.getElementById('app');
const go = (path) => (location.hash = `#/${path}`);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** The puzzle on screen, or one left half-finished to come back to. */
let session = null;

// ---- Look and feel -----------------------------------------------------------

function applySettings() {
  const root = document.documentElement;
  root.dataset.font = state.font;
  root.dataset.theme = state.theme;
}

const buddyArt = () => (state.buddy ? creatureSVG(state.buddy.id, state.buddy.stage) : eggSVG(state.nest, state.stars, eggCost()));

function screen(className, { title, backTo, right }, ...content) {
  const el = h('div', { class: `screen ${className}` },
    h('header', { class: 'bar' },
      backTo === undefined ? null : iconButton('Back', 'back', () => go(backTo)),
      h('h1', {}, title),
      h('div', { class: 'bar-right' }, right)),
    h('main', {}, ...content));
  return el;
}

function show(el) {
  app.replaceChildren(el);
  scrollTo(0, 0);
}

// ---- Home --------------------------------------------------------------------

function nestCard() {
  if (bookFull()) {
    return h('a', { class: 'hero', href: '#/nest' },
      h('span', { class: 'hero-art', art: buddyArt() }),
      h('span', { class: 'hero-text' }, h('strong', {}, 'Your book is full!'), h('span', {}, `You found all ${COLLECTION_SIZE} creatures.`)));
  }
  const cost = eggCost();
  const left = Math.max(0, cost - state.stars);
  return h('a', { class: 'hero', href: eggReady() ? '#/hatch' : '#/nest' },
    h('span', { class: `hero-art ${eggReady() ? 'wobble' : ''}`, art: eggSVG(state.nest, state.stars, cost) }),
    h('span', { class: 'hero-text' },
      h('strong', {}, eggReady() ? 'Your egg is ready!' : `Hi ${state.name || 'there'}`),
      h('span', {}, eggReady() ? 'Tap to hatch it.' : `${left} more star${left === 1 ? '' : 's'} to hatch your egg.`)),
    state.buddy && h('span', { class: 'hero-buddy', art: creatureSVG(state.buddy.id, state.buddy.stage) }));
}

function questList() {
  refreshDay();
  return h('section', { class: 'quests' },
    h('h2', {}, "Today's quests"),
    h('ul', {}, ...state.day.quests.map((entry) => {
      const q = quest(entry.id, NAMES);
      if (!q) return null;
      const done = entry.done >= q.goal;
      return h('li', { class: done ? 'done' : '' },
        h('span', { class: 'check', art: done ? ICONS.tick : '' }),
        h('span', {}, q.text, q.goal > 1 && !done && entry.done ? h('small', {}, ` ${entry.done} of ${q.goal}`) : null),
        h('span', { class: 'bonus' }, `+${QUEST_BONUS}`, h('span', { art: ICONS.star })));
    })));
}

function gameTile(g) {
  const won = state.games[g.id].stars.reduce((a, b) => a + b, 0);
  return h('a', { class: `tile-link ${g.family}`, href: `#/game/${g.id}` },
    h('span', { class: 'tile-art', art: PICTOGRAMS[g.id] }),
    h('span', { class: 'tile-name' }, g.name),
    h('span', { class: 'tile-stars', 'aria-label': `${won} of 9 stars` }, h('span', { class: won ? 'on' : '', art: ICONS.star }), `${won}/9`));
}

const surpriseTile = (family) =>
  h('button', { type: 'button', class: `tile-link ${family}`, onclick: () => {
    const g = pick(GAMES.filter((x) => x.family === family));
    startNew(g.id, suggestLevel(g.id));
  } },
  h('span', { class: 'tile-art surprise', art: PICTOGRAMS.dice }),
  h('span', { class: 'tile-name' }, 'Surprise me'),
  h('span', { class: 'tile-stars' }, 'Any game'));

function home() {
  const family = (id, title) => h('section', { class: 'shelf-row' },
    h('h2', {}, title),
    h('div', { class: 'tile-grid' }, ...GAMES.filter((g) => g.family === id).map(gameTile), surpriseTile(id)));
  show(screen('home', {
    title: 'Puzzle Nest',
    right: [
      h('a', { class: 'pill', href: '#/nest' }, h('span', {}, 'My nest'), h('b', {}, `${found()}/${COLLECTION_SIZE}`)),
      iconButton('Settings', 'settings', () => go('settings')),
    ],
  },
  h('div', { class: 'top-row' }, nestCard(), questList()),
  family('memory', 'Memory games'),
  family('puzzle', 'Puzzle games')));
}

// ---- Game page ---------------------------------------------------------------

function gamePage(id) {
  const g = game(id);
  if (!g) return go('');
  const mine = state.games[id];
  const guide = GUIDES[id];
  const kept = session?.id === id && !session.over ? session : null;

  const bestText = (level) => {
    const best = mine.best[level];
    return g.best && best !== null ? `${g.best.label}: ${best}` : mine.plays[level] ? `Finished ${mine.plays[level]} time${mine.plays[level] === 1 ? '' : 's'}` : null;
  };

  const themes = id === 'words' && h('fieldset', { class: 'chips' },
    h('legend', {}, 'Word theme'),
    ...[...Object.entries(THEMES).map(([key, t]) => [key, t.label]), ['mix', 'Mix it up']].map(([key, label]) =>
      h('label', {}, h('input', { type: 'radio', name: 'theme', checked: state.wordTheme === key, onchange: () => {
        state.wordTheme = key;
        save();
      } }), h('span', {}, label))));

  show(screen(`game-page ${g.family}`, { title: g.name, backTo: '', right: iconButton('How to play', 'help', () => openGuide(id)) },
    h('div', { class: 'game-intro' },
      h('div', { class: 'big-art', art: PICTOGRAMS[id] }),
      h('p', {}, guide.what)),
    themes,
    kept && button(`Keep going (${LEVELS[kept.level]})`, () => go(`play/${id}/${kept.level}`), { kind: 'primary wide' }),
    h('div', { class: 'levels' }, ...LEVELS.map((name, level) =>
      h('button', { type: 'button', class: 'level', onclick: () => startNew(id, level) },
        h('span', { class: 'level-text' }, h('strong', {}, name), h('span', {}, guide.levels[level]), bestText(level) && h('small', {}, bestText(level))),
        starRow(mine.stars[level])))),
    button('How to play', () => openGuide(id), { icon: 'help', kind: 'quiet wide' })));
}

function openGuide(id, onclose) {
  const g = game(id);
  const guide = GUIDES[id];
  session?.clock.pause('help');
  const s = sheet({
    title: `How to play ${g.name}`,
    className: `guide ${g.family}`,
    body: [
      h('p', { class: 'lead' }, guide.what),
      h('ol', { class: 'steps' }, ...guide.steps.map((step) => h('li', {}, h('div', { art: step.art }), h('p', {}, step.text)))),
      h('dl', { class: 'facts' },
        h('dt', {}, 'Levels'), h('dd', {}, h('ul', {}, ...guide.levels.map((text, i) => h('li', {}, h('b', {}, `${LEVELS[i]}: `), text)))),
        h('dt', {}, 'Stars'), h('dd', {}, guide.stars, ' Harder levels are worth more: each star counts double on Medium and triple on Hard.'),
        h('dt', {}, 'What it practises'), h('dd', {}, guide.trains),
        h('dt', {}, 'Tip'), h('dd', {}, guide.tip)),
    ],
    actions: [button(onclose ? "Let's play" : 'Got it', () => s.close(), { kind: 'primary wide' })],
    onclose: () => {
      state.games[id].helped = true;
      save();
      session?.clock.resume('help');
      onclose?.();
    },
  });
}

// ---- Playing -----------------------------------------------------------------

function startNew(id, level) {
  endSession();
  if (location.hash === `#/play/${id}/${level}`) playPage(id, level);
  else go(`play/${id}/${level}`);
}

function endSession() {
  session?.clock.stop();
  session = null;
}

function playPage(id, level) {
  const g = game(id);
  if (!g || !LEVELS[level]) return go('');
  if (session?.id === id && session.level === level && !session.over) {
    show(session.el);
    session.clock.resume('away');
    return;
  }
  endSession();

  const clock = new Clock();
  const board = h('div', { class: 'board' });
  const controls = h('div', { class: 'controls' });
  const statusLine = h('p', { class: 'status', 'aria-live': 'polite' });
  const el = screen(`play ${g.family}`, {
    title: h('span', {}, g.name, h('small', {}, LEVELS[level])),
    backTo: `game/${id}`,
    right: iconButton('How to play', 'help', () => openGuide(id)),
  }, statusLine, board, controls);
  const mine = { id, level, el, clock, over: false, keep: !!g.keep, onkey: null };
  session = mine;
  show(el);

  const begin = () => {
    if (session !== mine) return;
    g.start({
      board, controls, level, clock, sound, buddy: buddyArt,
      options: { wordTheme: state.wordTheme },
      status: (text) => (statusLine.textContent = text),
      onkey: (fn) => (mine.onkey = fn),
      finish: (result) => finished(mine, g, result),
    });
  };
  if (state.games[id].helped) begin();
  else openGuide(id, begin);
}

async function finished(mine, g, { rating, score, note, delay = 900 }) {
  mine.over = true;
  const result = finishGame({ game: g.id, family: g.family, level: mine.level, rating, score, lowIsBest: g.best?.low }, NAMES);
  sound.win();
  await mine.clock.wait(delay);
  showResult(mine, g, result, note);
}

function showResult(mine, g, r, note) {
  const heading = ['', 'You finished it!', 'Nice work!', 'Brilliant!'][r.rating];
  const { cost, before, after } = r;
  const full = bookFull();
  const eggText = h('p', { class: 'egg-text' });
  const eggBox = h('div', { class: 'egg-box', art: eggSVG(state.nest, before, cost) });
  let choice = 'back';
  const leave = (value) => () => {
    choice = value;
    s.close();
  };
  const actions = [];
  if (eggReady()) actions.push(button('Hatch your egg', leave('hatch'), { kind: 'primary wide' }));
  const up = LEVELS[mine.level + r.move];
  if (r.move === 1) actions.push(button(`Try ${up}`, leave('move'), { kind: eggReady() ? 'wide' : 'primary wide' }));
  actions.push(button('Play again', leave('again'), { kind: eggReady() || r.move === 1 ? '' : 'primary' }));
  if (r.move === -1) actions.push(button(`Try ${up}`, leave('move')));
  actions.push(button('All games', leave('home')));

  const s = sheet({
    title: heading,
    className: 'result',
    body: [
      h('div', { class: 'big-stars' }, starRow(r.rating)),
      h('p', { class: 'lead' }, note, r.newBest ? h('b', { class: 'new-best' }, ' New best!') : null),
      ...r.quests.map((text) => h('p', { class: 'quest-done' }, h('span', { art: ICONS.tick }), `Quest done: ${text}`, h('b', {}, ` +${QUEST_BONUS}`))),
      h('div', { class: 'egg-row' }, full ? null : eggBox,
        h('div', {}, h('p', { class: 'earned' }, `+${r.earned} star${r.earned === 1 ? '' : 's'}`),
          r.level ? h('small', {}, `${r.rating} × ${r.level + 1} for ${LEVELS[r.level]}${r.quests.length ? `, plus ${r.quests.length * QUEST_BONUS} for quests` : ''}`) : r.quests.length ? h('small', {}, `Includes ${r.quests.length * QUEST_BONUS} for quests`) : null,
          eggText)),
    ],
    actions,
    onclose: () => {
      if (choice === 'again') startNew(g.id, mine.level);
      else if (choice === 'move') startNew(g.id, mine.level + r.move);
      else if (choice === 'hatch') go('hatch');
      else if (choice === 'home') go('');
      else go(`game/${g.id}`);
    },
  });

  // The signature moment: each star lands on the egg as a speckle.
  const left = Math.max(0, cost - after);
  const sayEgg = () => (eggText.textContent = full ? '' : left ? `${left} more to hatch your egg.` : 'Your egg is ready to hatch!');
  if (full) return;
  let shown = Math.min(before, cost);
  const timer = setInterval(() => {
    if (shown >= Math.min(after, cost) || !s.el.isConnected) {
      clearInterval(timer);
      sayEgg();
      return;
    }
    const dot = eggBox.querySelector(`[data-i="${shown}"]`);
    dot.setAttribute('opacity', '0.92');
    dot.classList.add('land');
    sound.speckle(shown++);
  }, calm.matches ? 30 : 150);
}

// ---- Hatching and the nest ---------------------------------------------------

function hatchPage() {
  if (!eggReady()) return go('nest');
  let taps = 0;
  const cost = eggCost();
  const nest = nestFull(state.nest) ? Object.keys(NESTS).find((n) => !nestFull(n)) : state.nest;
  const egg = h('button', { type: 'button', class: 'hatch-egg', 'aria-label': 'Tap the egg', art: eggSVG(nest, cost, cost) });
  const text = h('p', { class: 'lead', 'aria-live': 'polite' }, 'Tap the egg three times.');
  const stage = h('div', { class: 'hatch' }, egg, text);

  egg.addEventListener('click', () => {
    taps++;
    if (taps < 3) {
      sound.crack();
      egg.innerHTML = eggSVG(nest, cost, cost, { crack: taps + 1 });
      egg.classList.remove('shake');
      void egg.offsetWidth;
      egg.classList.add('shake');
      text.textContent = ['', 'Crack! Two more.', 'Almost there...'][taps];
      return;
    }
    const born = hatch();
    if (!born) return;
    sound.hatch();
    const c = CREATURES[born.id];
    const name = c.names[born.stage - 1];
    const grew = born.stage > 1;
    const buddyBtn = button('Make my buddy', () => {
      state.buddy = { ...born };
      save();
      buddyBtn.replaceWith(h('p', { class: 'soft' }, `${name} is your buddy now.`));
    });
    stage.replaceChildren(
      h('div', { class: 'born', art: creatureSVG(born.id, born.stage, { label: name }) }),
      h('h2', {}, name),
      h('p', { class: 'lead' }, grew ? `Another ${c.names[0]} hatched! ${c.names[born.stage - 2]} was so happy that it grew into ${name}.` : `A new friend! ${c.kind}.`),
      h('p', { class: 'soft' }, c.facts[born.stage - 1]),
      h('div', { class: 'row' },
        state.buddy?.id === born.id && state.buddy.stage === born.stage ? null : buddyBtn,
        button(eggReady() ? 'Hatch another' : 'See my nest', () => (eggReady() ? hatchPage() : go('nest')), { kind: 'primary' })));
  });
  show(screen('hatch-page', { title: 'Hatch your egg', backTo: '' }, stage));
}

function nestPage() {
  const cost = eggCost();
  const picker = bookFull() ? null : h('fieldset', { class: 'nests' },
    h('legend', {}, 'Which egg are you warming?'),
    ...Object.entries(NESTS).map(([id, n]) => {
      const full = nestFull(id);
      return h('label', { class: full ? 'full' : '' },
        h('input', { type: 'radio', name: 'nest', checked: state.nest === id, disabled: full, onchange: () => {
          state.nest = id;
          save();
        } }),
        h('span', { class: 'nest-egg', art: eggSVG(id, state.stars, cost) }),
        h('b', {}, n.label),
        h('small', {}, full ? 'All found' : `${nestFound(id)} of ${n.lines.length * 3} found`));
    }));

  const slot = (id, stage) => {
    const c = CREATURES[id];
    const have = (state.creatures[id] ?? 0) >= stage;
    const art = h('span', { class: 'slot-art', art: creatureSVG(id, stage) });
    if (!have) return h('div', { class: 'slot unknown', role: 'img', 'aria-label': 'Not found yet' }, art, h('span', {}, '?'));
    const isBuddy = state.buddy?.id === id && state.buddy.stage === stage;
    return h('button', { type: 'button', class: `slot ${isBuddy ? 'buddy' : ''}`, onclick: () => creatureSheet(id, stage) }, art, h('span', {}, c.names[stage - 1]));
  };

  show(screen('nest-page', { title: 'My nest', backTo: '', right: h('span', { class: 'pill' }, h('b', {}, `${found()}/${COLLECTION_SIZE}`)) },
    bookFull() ? h('p', { class: 'lead' }, 'Your book is full. You found every creature!') : h('p', { class: 'lead' }, eggReady() ? 'Your egg is ready.' : `${cost - state.stars} more star${cost - state.stars === 1 ? '' : 's'} to hatch your egg.`),
    eggReady() && button('Hatch your egg', () => go('hatch'), { kind: 'primary wide' }),
    picker,
    ...Object.values(NESTS).map((n) => h('section', { class: 'book' },
      h('h2', {}, `${n.label} creatures`),
      h('div', { class: 'families' }, ...n.lines.map((id) => h('div', { class: 'family' }, slot(id, 1), slot(id, 2), slot(id, 3))))))));
}

function creatureSheet(id, stage) {
  const c = CREATURES[id];
  const name = c.names[stage - 1];
  const next = state.creatures[id] < 3 ? `Hatch another ${NESTS[nestOf(id)].label} egg for a chance to help it grow.` : `All three ${c.names[0]} forms found!`;
  const isBuddy = state.buddy?.id === id && state.buddy.stage === stage;
  const s = sheet({
    title: name,
    className: 'creature-sheet',
    body: [h('div', { class: 'born', art: creatureSVG(id, stage) }), h('p', { class: 'lead' }, `${c.kind}. ${c.facts[stage - 1]}`), h('p', { class: 'soft' }, next)],
    actions: [isBuddy ? h('p', { class: 'soft' }, 'This is your buddy.') : button('Make my buddy', () => {
      state.buddy = { id, stage };
      save();
      s.close();
      nestPage();
    }, { kind: 'primary wide' })],
  });
}

// ---- Settings and welcome ----------------------------------------------------

function choices(name, legend, options, current, onpick) {
  return h('fieldset', { class: 'chips' }, h('legend', {}, legend),
    ...Object.entries(options).map(([key, label]) =>
      h('label', { 'data-sample': name === 'font' ? key : null }, h('input', { type: 'radio', name, checked: current === key, onchange: () => onpick(key) }), h('span', {}, label))));
}

const setAndApply = (key) => (value) => {
  state[key] = value;
  save();
  applySettings();
};

function settingsPage() {
  const message = h('p', { class: 'soft', 'aria-live': 'polite' });
  const code = h('textarea', { rows: 3, 'aria-label': 'Backup code', placeholder: 'Paste a backup code here', spellcheck: 'false', autocomplete: 'off' });
  show(screen('settings', { title: 'Settings', backTo: '' },
    h('label', { class: 'field' }, h('span', {}, 'Your name'),
      h('input', { type: 'text', maxlength: 20, value: state.name, autocomplete: 'off', oninput: (e) => {
        state.name = e.target.value.trim();
        save();
      } })),
    choices('font', 'Pick the letters that are easiest to read', FONTS, state.font, setAndApply('font')),
    choices('theme', 'Colours', { auto: 'Same as device', light: 'Light', dark: 'Dark' }, state.theme, setAndApply('theme')),
    choices('sound', 'Sound', { on: 'On', off: 'Off' }, state.sound ? 'on' : 'off', (v) => {
      state.sound = v === 'on';
      save();
      sound.good();
    }),
    h('section', { class: 'grown-ups' },
      h('h2', {}, 'For grown-ups'),
      h('p', {}, 'Progress is saved on this device only. Nothing is sent anywhere. Add this page to the Home Screen so the browser does not clear it.'),
      h('p', {}, 'To move to another device, copy a backup code here and paste it there.'),
      code,
      h('div', { class: 'row' },
        button('Copy backup code', async () => {
          code.value = exportCode();
          code.select();
          try {
            await navigator.clipboard.writeText(code.value);
            message.textContent = 'Code copied.';
          } catch {
            message.textContent = 'Select the code above and copy it.';
          }
        }),
        button('Use pasted code', () => {
          try {
            importCode(code.value);
            endSession();
            applySettings();
            settingsPage();
            sheet({ title: 'Backup restored', body: [h('p', {}, `Welcome back${state.name ? `, ${state.name}` : ''}. You have ${found()} of ${COLLECTION_SIZE} creatures.`)] });
          } catch {
            message.textContent = 'That code did not work. Check that all of it was pasted.';
          }
        })),
      message,
      button('Start again from zero', () => {
        const s = sheet({
          title: 'Erase everything?',
          body: [h('p', {}, 'This removes all stars and creatures from this device. It cannot be undone.')],
          actions: [button('Keep my progress', () => s.close(), { kind: 'primary' }), button('Erase everything', () => {
            endSession();
            replaceState({});
            applySettings();
            s.close();
            go('');
          }, { kind: 'danger' })],
        });
      }, { kind: 'quiet' }),
      h('p', { class: 'soft small' }, 'Pokémon names are trademarks of Nintendo, Creatures Inc. and GAME FREAK. This site is not connected with them. They appear only as words in Word Search.'))));
}

function welcome() {
  const input = h('input', { type: 'text', maxlength: 20, autocomplete: 'off', 'aria-label': 'Your name' });
  const start = (e) => {
    e.preventDefault();
    state.name = input.value.trim() || 'Explorer';
    save();
    navigator.storage?.persist?.();
    home();
  };
  show(h('div', { class: 'screen welcome' }, h('main', {},
    h('div', { class: 'welcome-eggs' }, ...Object.keys(NESTS).map((n, i) => h('span', { art: eggSVG(n, [5, 9, 7][i], 12) }))),
    h('h1', {}, 'Puzzle Nest'),
    h('p', { class: 'lead' }, 'Solve puzzles to win stars. Stars put speckles on your egg. When the egg is covered, it hatches!'),
    h('form', { onsubmit: start }, h('label', { class: 'field' }, h('span', {}, "What's your name?"), input), h('button', { class: 'btn primary wide', type: 'submit' }, 'Start')))));
}

// ---- Routing -----------------------------------------------------------------

function route() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  const [page, id, level] = location.hash.replace(/^#\/?/, '').split('/');
  if (session && !(page === 'play' && session.id === id && session.level === +level)) {
    // Puzzles wait for you. Memory rounds don't: a paused flash would be unfair.
    if (session.keep && !session.over) session.clock.pause('away');
    else endSession();
  }
  if (!state.name) return welcome();
  if (page === 'game') gamePage(id);
  else if (page === 'play') playPage(id, +level);
  else if (page === 'nest') nestPage();
  else if (page === 'hatch') hatchPage();
  else if (page === 'settings') settingsPage();
  else home();
}

addEventListener('hashchange', route);
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (session?.el.isConnected && session.onkey?.(e.key)) e.preventDefault();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) session?.clock.pause('hidden');
  else {
    session?.clock.resume('hidden');
    if (app.querySelector('.home')) home();
  }
});

applySettings();
route();

const local = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && !local) navigator.serviceWorker.register('sw.js');
