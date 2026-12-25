import { NESTS } from './creatures.js';
import { pick, seeded } from './engine/random.js';
import { GAME_IDS, save, state } from './store.js';

export const LEVELS = ['Easy', 'Medium', 'Hard'];
export const QUEST_BONUS = 2;
export const COLLECTION_SIZE = Object.values(NESTS).reduce((sum, n) => sum + n.lines.length * 3, 0);

// The first egg hatches fast so the reward is clear early on.
export const eggCost = (hatched = state.hatched) => [6, 10][hatched] ?? 15;
export const eggReady = () => !bookFull() && state.stars >= eggCost();

export const found = () => Object.values(state.creatures).reduce((sum, stage) => sum + stage, 0);
export const bookFull = () => found() >= COLLECTION_SIZE;
export const nestFound = (nest) => NESTS[nest].lines.reduce((sum, id) => sum + (state.creatures[id] ?? 0), 0);
export const nestFull = (nest) => nestFound(nest) >= NESTS[nest].lines.length * 3;
export const openNests = () => Object.keys(NESTS).filter((n) => !nestFull(n));

const played = (id) => state.games[id].plays.reduce((a, b) => a + b, 0);

// ---- Daily quests ------------------------------------------------------------

const QUESTS = {
  memory: { text: 'Finish 2 memory games', goal: 2, hit: (r) => r.family === 'memory' },
  puzzle: { text: 'Finish 2 puzzle games', goal: 2, hit: (r) => r.family === 'puzzle' },
  three: { text: 'Win 3 stars in any game', goal: 1, hit: (r) => r.rating === 3 },
  brave: { text: 'Finish any game on Medium or Hard', goal: 1, hit: (r) => r.level > 0 },
};

export function quest(id, names) {
  if (id.startsWith('game:')) {
    const game = id.slice(5);
    return GAME_IDS.includes(game) ? { text: `Finish a game of ${names[game]}`, goal: 1, hit: (r) => r.game === game } : null;
  }
  return Object.hasOwn(QUESTS, id) ? QUESTS[id] : null;
}

const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Three small goals a day. Missing a day costs nothing: there are no streaks. */
export function refreshDay() {
  const date = localDate();
  if (state.day.date === date && state.day.quests.length === 3) return;
  const rng = seeded([...date].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0), 7));
  const fewest = Math.min(...GAME_IDS.map(played));
  const game = pick(GAME_IDS.filter((id) => played(id) === fewest), rng);
  const ids = [`game:${game}`, pick(['memory', 'puzzle'], rng), pick(['three', 'brave'], rng)];
  state.day = { date, quests: ids.map((id) => ({ id, done: 0 })) };
  save();
}

// ---- Finishing a game --------------------------------------------------------

/** Records a finished game and says what it was worth. */
export function finishGame({ game, family, level, rating, score = null, lowIsBest = false }, names) {
  refreshDay();
  const g = state.games[game];
  const before = state.stars;
  const cost = eggCost();
  const oldBest = g.best[level];
  const newBest = score !== null && oldBest !== null && (lowIsBest ? score < oldBest : score > oldBest);
  if (score !== null && (oldBest === null || newBest)) g.best[level] = score;

  g.plays[level]++;
  g.stars[level] = Math.max(g.stars[level], rating);
  g.recent = [...g.recent, [level, rating]].slice(-4);

  const quests = [];
  for (const entry of state.day.quests) {
    const q = quest(entry.id, names);
    if (!q || entry.done >= q.goal || !q.hit({ game, family, level, rating })) continue;
    entry.done++;
    if (entry.done === q.goal) quests.push(q.text);
  }

  const base = rating * (level + 1);
  const earned = base + quests.length * QUEST_BONUS;
  state.stars += earned;
  state.total += earned;
  save();
  return { rating, level, base, earned, quests, newBest, before, after: state.stars, cost, move: adviseMove(g, level) };
}

/** Two great games in a row: suggest harder. Two tough ones: suggest easier. Never forced. */
function adviseMove(g, level) {
  const last = g.recent.slice(-2);
  if (last.length < 2 || last.some(([l]) => l !== level)) return 0;
  if (level < 2 && last.every(([, s]) => s === 3)) return 1;
  if (level > 0 && last.every(([, s]) => s === 1)) return -1;
  return 0;
}

export const suggestLevel = (id) => {
  const { stars } = state.games[id];
  return stars[1] === 3 ? 2 : stars[0] === 3 ? 1 : 0;
};

// ---- Hatching ----------------------------------------------------------------

/** Spends an egg. A creature already in the book grows into its next form instead. */
export function hatch(rng = Math.random) {
  if (!eggReady()) return null;
  if (nestFull(state.nest)) state.nest = openNests()[0];
  const open = NESTS[state.nest].lines.filter((id) => (state.creatures[id] ?? 0) < 3);
  // New creatures are three times as likely as growing one.
  const id = pick(open.flatMap((l) => (state.creatures[l] ? [l] : [l, l, l])), rng);
  state.stars -= eggCost();
  state.hatched++;
  const stage = (state.creatures[id] ?? 0) + 1;
  state.creatures[id] = stage;
  if (!state.buddy || (state.buddy.id === id && state.buddy.stage === stage - 1)) state.buddy = { id, stage };
  if (nestFull(state.nest) && !bookFull()) state.nest = openNests()[0];
  save();
  return { id, stage };
}
