import { CREATURES, NESTS } from './creatures.js';

const KEY = 'puzzle-nest-v1';
export const FONTS = {
  lexend: 'Lexend',
  atkinson: 'Atkinson',
  opendyslexic: 'OpenDyslexic',
};
export const GAME_IDS = ['echo', 'flash', 'pairs', 'shop', 'back', 'maze', 'words', 'sudoku', 'links', 'logic'];
const WORD_THEMES = ['animals', 'space', 'pokemon', 'mix'];

const count = (v, max = 1e6) => (Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);

/** Rebuilds a save from scratch, so an old, broken or edited one can never break the app. */
export function clean(raw = {}) {
  const save = raw && typeof raw === 'object' ? raw : {};
  const games = {};
  for (const id of GAME_IDS) {
    const g = save.games?.[id] ?? {};
    const three = (list, fn) => [0, 1, 2].map((i) => fn(list?.[i]));
    games[id] = {
      plays: three(g.plays, (v) => count(v)),
      stars: three(g.stars, (v) => count(v, 3)),
      best: three(g.best, (v) => (Number.isFinite(v) ? v : null)),
      recent: Array.isArray(g.recent) ? g.recent.filter((r) => Array.isArray(r) && r.length === 2).slice(-4).map(([l, s]) => [count(l, 2), count(s, 3)]) : [],
      helped: !!g.helped,
    };
  }
  const creatures = {};
  for (const id of Object.keys(CREATURES)) {
    const stage = count(save.creatures?.[id], 3);
    if (stage) creatures[id] = stage;
  }
  const buddy = save.buddy;
  const quests = Array.isArray(save.day?.quests) ? save.day.quests : [];
  return {
    name: typeof save.name === 'string' ? save.name.slice(0, 20) : '',
    font: oneOf(save.font, Object.keys(FONTS), 'lexend'),
    theme: oneOf(save.theme, ['auto', 'light', 'dark'], 'auto'),
    sound: save.sound !== false,
    wordTheme: oneOf(save.wordTheme, WORD_THEMES, 'animals'),
    nest: oneOf(save.nest, Object.keys(NESTS), 'nature'),
    stars: count(save.stars),
    total: count(save.total),
    hatched: count(save.hatched),
    creatures,
    buddy: buddy && creatures[buddy.id] >= count(buddy.stage) && count(buddy.stage) ? { id: buddy.id, stage: count(buddy.stage, 3) } : null,
    games,
    day: {
      date: typeof save.day?.date === 'string' ? save.day.date : '',
      quests: quests.filter((q) => typeof q?.id === 'string').slice(0, 3).map((q) => ({ id: q.id, done: count(q.done, 9) })),
    },
  };
}

function load() {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY)) ?? {});
  } catch {
    return clean();
  }
}

export const state = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private browsing or full storage: the game still works, it just won't remember.
  }
}

export function replaceState(raw) {
  Object.assign(state, clean(raw));
  save();
}

export const exportCode = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(state))));

export function importCode(code) {
  const bytes = Uint8Array.from(atob(code.trim()), (ch) => ch.charCodeAt(0));
  const raw = JSON.parse(new TextDecoder().decode(bytes));
  if (!raw?.games || !raw?.creatures) throw new Error('Not a backup code');
  replaceState(raw);
}
