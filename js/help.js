// Picture-led guides. Each step is one drawing and one or two short sentences.
import { creatureSVG } from './creatures.js';

const frame = (body) => `<svg class="step-art" viewBox="0 0 90 90" aria-hidden="true">${body}</svg>`;
const box = (x, y, s, cls, r = 3) => `<rect class="${cls}" x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}"/>`;
const label = (x, y, t, cls = 'ink', size = 13) => `<text class="${cls}" x="${x}" y="${y}" dy=".36em" font-size="${size}">${t}</text>`;
const wire = (d, cls = 'wire') => `<path class="${cls}" d="${d}"/>`;
const mini = (id, stage, x, y, s) => creatureSVG(id, stage).replace('<svg', `<svg x="${x}" y="${y}" width="${s}" height="${s}"`);
const finger = (x, y) => `<circle class="finger" cx="${x}" cy="${y}" r="7"/><circle class="finger-dot" cx="${x}" cy="${y}" r="3"/>`;

/** 3x3 tiles. on: lit tiles. nums: {tile: number}. */
const tiles = ({ on = [], nums = {}, round = false, turn = 0, extra = '' }) =>
  frame(`<g transform="rotate(${turn} 45 45)">${Array.from({ length: 9 }, (_, i) => {
    const x = 12 + (i % 3) * 23;
    const y = 12 + Math.floor(i / 3) * 23;
    return box(x, y, 20, on.includes(i) ? 'lit' : 'blank', round ? 10 : 4) + (nums[i] ? label(x + 10, y + 10, nums[i], 'on-lit') : '');
  }).join('')}</g>${extra}`);

const letters = (rows, extra = '', cls = '') =>
  frame(`${extra}${rows.map((row, r) => [...row].map((ch, c) => label(15 + c * 20, 15 + r * 20, ch, `ink ${cls}`, 13)).join('')).join('')}`);

const sudoku = (nums, strong = {}, shade = []) =>
  frame(`${shade.map(([x, y, w, hgt]) => `<rect class="wash" x="${9 + x * 18}" y="${9 + y * 18}" width="${w * 18}" height="${hgt * 18}"/>`).join('')}
    ${wire('M27 9v72M63 9v72M9 27h72M9 63h72', 'thin')}${wire('M9 9h72v72h-72zM45 9v72M9 45h72', 'thick')}
    ${nums.map((n, i) => (n ? label(18 + (i % 4) * 18, 18 + Math.floor(i / 4) * 18, n, strong[i] ? 'accent' : 'ink') : '')).join('')}`);

const dots = (paths, washes = []) => {
  const ends = [[0, 8, 'A', 0], [1, 4, 'B', 1]];
  const p = (i) => [21 + (i % 3) * 24, 21 + Math.floor(i / 3) * 24];
  return frame(`${washes.map(([i, hue]) => `<rect class="hue-${hue} washbox" x="${p(i)[0] - 12}" y="${p(i)[1] - 12}" width="24" height="24"/>`).join('')}
    ${wire('M9 9h72v72h-72zM33 9v72M57 9v72M9 33h72M9 57h72', 'thin')}
    ${paths.map(([cells, hue]) => `<polyline class="path hue-${hue}" points="${cells.map((i) => p(i).join()).join(' ')}"/>`).join('')}
    ${ends.flatMap(([a, b, t, hue]) => [a, b].map((i) => `<circle class="dot hue-${hue}" cx="${p(i)[0]}" cy="${p(i)[1]}" r="8"/>${label(...p(i), t, 'on-dot', 10)}`)).join('')}`);
};

/** 4x4 nonogram with clues. fill: '#' filled, 'x' crossed. */
const picture = (rows, showDone = false) => {
  const sideClues = ['2', '4', '4', '2'];
  const topClues = ['2', '4', '4', '2'];
  return frame(`${rows.flatMap((row, r) => [...row].map((ch, c) => {
    const x = 24 + c * 15;
    const y = 24 + r * 15;
    return ch === '#' ? box(x + 1, y + 1, 13, 'lit', 2) : ch === 'x' ? wire(`M${x + 5} ${y + 5}l5 5M${x + 10} ${y + 5}l-5 5`, 'crossed') : '';
  })).join('')}
    ${showDone ? '' : wire('M24 24h60v60h-60zM39 24v60M54 24v60M69 24v60M24 39h60M24 54h60M24 69h60', 'thin')}
    ${sideClues.map((v, r) => label(14, 31.5 + r * 15, v, 'ink', 10)).join('')}${topClues.map((v, c) => label(31.5 + c * 15, 14, v, 'ink', 10)).join('')}`);
};

const mazeWalls = 'M9 9h72v72h-72zM33 9v24M33 57h24v-24M57 33h24M9 57h0M57 57v0M33 57v0';
const mazeArt = (extra) => frame(`${wire(mazeWalls, 'thick')}<path class="yolk" transform="translate(69 69) scale(.8)" d="M0-10 2.9-3.6 9.8-3 4.6 1.7 6.2 8.6 0 5 -6.2 8.6 -4.6 1.7 -9.8-3 -2.9-3.6Z"/>${extra}`);

const cardBack = (x, y, w = 24, hgt = 32) => `<rect class="cardback" x="${x}" y="${y}" width="${w}" height="${hgt}" rx="5"/><ellipse class="cardegg" cx="${x + w / 2}" cy="${y + hgt / 2}" rx="${w * 0.2}" ry="${w * 0.27}"/>`;
const cardFace = (x, y, id, w = 24, hgt = 32, cls = 'cardface') => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${hgt}" rx="5"/>${mini(id, 2, x + 1, y + (hgt - w) / 2, w - 2)}`;
const emoji = (x, y, t, size = 17) => `<text x="${x}" y="${y}" dy=".36em" font-size="${size}" text-anchor="middle">${t}</text>`;

export const GUIDES = {
  echo: {
    what: 'A creature hops across the stones. Remember its path, then tap it back.',
    steps: [
      { art: tiles({ on: [4], round: true, extra: mini('puddlet', 1, 33, 32, 24) }), text: 'Watch the creature hop from stone to stone.' },
      { art: tiles({ on: [1, 4, 5], nums: { 1: 1, 4: 2, 5: 3 }, round: true, extra: finger(72, 60) }), text: 'Tap the same stones in the same order.' },
      { art: tiles({ on: [1, 4, 5, 8], nums: { 1: 1, 4: 2, 5: 3, 8: 4 }, round: true }), text: 'Get it right and the next path is one hop longer.' },
    ],
    levels: ['9 stones. Copy the path.', '16 stones and longer paths.', '16 stones. Tap the path backwards!'],
    stars: 'Reach the longest path you can in 6 rounds. Easy and Hard: 5 hops for 3 stars. Medium: 6 hops.',
    trains: 'Holding places and their order in your head.',
    tip: 'Picture the path as a shape, like a letter or a lightning bolt.',
  },
  flash: {
    what: 'Tiles light up for a moment, then go dark. Find them all.',
    steps: [
      { art: tiles({ on: [0, 4, 5, 7] }), text: 'Look at the bright tiles. They will not stay for long.' },
      { art: tiles({ on: [0, 4], extra: finger(68, 46) }), text: 'When they go dark, tap where they were. Any order is fine.' },
      { art: tiles({ on: [0, 4, 5, 7], turn: 20 }), text: 'On Hard, the whole board turns first. Turn the picture in your mind too.' },
    ],
    levels: ['16 tiles. Start with 4 bright ones.', '25 tiles. Start with 5 bright ones.', '25 tiles, and the board turns.'],
    stars: 'One slip per round is fine. For 3 stars, reach 6 tiles on Easy and Hard, or 8 on Medium.',
    trains: 'Taking a quick photo with your mind.',
    tip: 'Look for one big shape, not lots of single tiles.',
  },
  pairs: {
    what: 'Every creature is hiding twice. Turn over two cards at a time to match them.',
    steps: [
      { art: frame(`<g class="deck">${cardFace(8, 8, 'sprig') + cardBack(33, 8) + cardBack(58, 8) + cardBack(8, 48) + cardBack(33, 48) + cardFace(58, 48, 'embercub')}</g>`), text: 'Turn over two cards. No match? They flip back.' },
      { art: frame(`<g class="deck">${cardBack(8, 8) + cardBack(33, 8) + cardBack(58, 8) + cardBack(8, 48) + cardBack(33, 48) + cardBack(58, 48) + finger(20, 26)}</g>`), text: 'Remember where each creature was.' },
      { art: frame(`<g class="deck">${cardFace(8, 8, 'sprig', 24, 32, 'cardwon') + cardBack(33, 8) + cardBack(58, 8) + cardBack(8, 48) + cardFace(33, 48, 'sprig', 24, 32, 'cardwon') + cardBack(58, 48)}</g>`), text: 'Match two and they turn gold with a tick. Find every pair to win.' },
    ],
    levels: ['6 pairs.', '10 pairs.', '12 pairs of lookalike families.'],
    stars: 'Use fewer turns to win more stars. For 3 stars: 13 turns on Easy, 22 on Medium, 26 on Hard.',
    trains: 'Remembering what is where, and updating it as you go.',
    tip: 'Say the name and the place to yourself: "hare, top corner".',
  },
  shop: {
    what: 'Read the shopping list, then find everything on the shelf from memory.',
    steps: [
      { art: frame(`<rect class="paper" x="18" y="8" width="54" height="74" rx="5"/>${emoji(32, 24, '🍎')}${emoji(32, 45, '🥛')}${emoji(32, 66, '🥕')}${wire('M46 24h16M46 45h16M46 66h16', 'soft-line')}`), text: 'Read the list. Take as long as you like, then press Got it.' },
      { art: frame(`${[['🍋', 0], ['🍎', 1], ['🧀', 0], ['🥕', 0], ['🍇', 0], ['🥛', 1]].map(([e, on], i) => box(9 + (i % 3) * 25, 18 + Math.floor(i / 3) * 28, 22, on ? 'lit' : 'blank', 5) + emoji(20 + (i % 3) * 25, 29 + Math.floor(i / 3) * 28, e, 14)).join('')}`), text: 'Now tap each thing on the shelf that was on your list.' },
      { art: frame(`${emoji(24, 45, '🥛', 24)}${wire('M12 58L36 32', 'crossed')}${wire('M42 45h12M50 40l5 5-5 5', 'arrow')}${emoji(70, 45, '🍯', 24)}`), text: 'On Hard the list changes after you read it. Swap the new item into the same spot.' },
    ],
    levels: ['Pick the items in any order.', 'Pick the items in list order.', 'In order, and the list changes!'],
    stars: 'Lists grow over 5 rounds. For 3 stars, reach 6 items on Easy, or 5 on Medium and Hard.',
    trains: 'Holding a list, and changing it without writing it down.',
    tip: 'Make a silly story: an apple swims in the milk and pokes a carrot.',
  },
  back: {
    what: 'Cards come one at a time. Decide if each card matches an earlier one.',
    steps: [
      { art: frame(cardBack(8, 28) + cardBack(33, 28) + cardFace(58, 28, 'quollet')), text: 'Remember each card. It turns face down when the next one comes.' },
      { art: frame(cardFace(8, 32, 'quollet', 24, 32, 'cardwon') + cardBack(33, 32) + cardFace(58, 32, 'quollet', 24, 32, 'cardwon') + wire('M20 26C28 10 62 10 70 26M64 23l6 3 2-7', 'arrow')), text: 'On Medium and Hard, compare with 2 cards ago, not the last one.' },
      { art: frame(`${cardFace(33, 6, 'quollet')}<rect class="blank" x="6" y="54" width="36" height="22" rx="7"/><rect class="lit" x="48" y="54" width="36" height="22" rx="7"/>${label(24, 65, 'Different', 'ink', 6.6)}${label(66, 65, 'Same', 'on-lit', 8)}`), text: 'Press Same or Different. There is no rush.' },
    ],
    levels: ['Compare with the last card.', 'Compare with 2 cards ago.', '2 cards ago, with tricky colours. Cards hide fast.'],
    stars: 'There are 14 questions. 13 or more right wins 3 stars. 10 or more wins 2.',
    trains: 'Updating your memory while new things keep coming.',
    tip: 'Whisper the last few names in a loop: "quoll, cat, bear".',
  },
  maze: {
    what: 'Find a way through the maze to the star. Every maze is brand new.',
    steps: [
      { art: mazeArt(mini('sprig', 1, 10, 9, 22) + finger(26, 40)), text: 'Drag your finger along the path. Your creature follows.' },
      { art: mazeArt(`${wire('M21 21V69H69', 'trail')}`), text: 'Hit a dead end? Go back and try another way. Reach the star to win.' },
      { art: frame(`<circle class="torchlight" cx="36" cy="48" r="26"/>${wire('M24 30v18h16M52 36v24', 'thick')}${mini('sprig', 1, 25, 37, 22)}<path class="yolk" transform="translate(76 74) scale(.7)" d="M0-10 2.9-3.6 9.8-3 4.6 1.7 6.2 8.6 0 5 -6.2 8.6 -4.6 1.7 -9.8-3 -2.9-3.6Z"/>`), text: 'On Hard the lights go out. Study the maze first, then use your memory.' },
    ],
    levels: ['A small maze. Reach the star.', 'A bigger maze. Collect 3 gems first.', 'Study it, then the lights go out.'],
    stars: 'Fewer extra steps win more stars. Using a hint means 2 stars at most. On Hard, 2 peeks are free.',
    trains: 'Planning ahead and remembering where you have been.',
    tip: 'Trace the way back from the star with your eyes before you move.',
  },
  words: {
    what: 'Find the hidden words in the letter grid. You choose the theme.',
    steps: [
      { art: letters(['KSFB', 'OAUT', 'ALNE', 'LRYE'], '<path class="capsule" d="M15 15v60"/>'), text: 'Look for a word from the list.' },
      { art: letters(['SEAL', 'TBOR', 'AUKE', 'RMIP'], '<path class="capsule" d="M15 15h60"/>') .replace('</svg>', `${finger(75, 15)}</svg>`), text: 'Drag from the first letter to the last. Or tap the first letter, then the last.' },
      { art: letters(['MOTS', 'OBUK', 'ONLA', 'NEDR'], '<path class="capsule" d="M15 15v60"/><path class="capsule b" d="M75 75L75 15"/>'), text: 'Words can go across, down or diagonal. On Hard they can go backwards too.' },
    ],
    levels: ['5 short words. Across and down.', '7 words. Diagonals too.', '9 words, any direction. The list hides!'],
    stars: 'No hints wins 3 stars. One or two hints wins 2. On Hard, 3 peeks at the list are free.',
    trains: 'Spotting patterns while holding a word in mind.',
    tip: 'Hunt for rare letters first, like K, Q, X or Z.',
  },
  sudoku: {
    what: 'Fill the grid with numbers so that nothing repeats.',
    steps: [
      { art: sudoku([1, 2, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], {}, [[0, 0, 4, 1]]), text: 'Each row and each column uses every number once.' },
      { art: sudoku([1, 2, 0, 0, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], {}, [[0, 0, 2, 2]]), text: 'Each box with thick lines uses every number once too.' },
      { art: sudoku([1, 2, 3, 4, 3, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0], { 12: 1 }, [[0, 0, 1, 4]]).replace('</svg>', `${label(18, 72, '4', 'accent')}</svg>`), text: 'This column has 1, 3 and 2. So the last square must be 4.' },
    ],
    levels: ['4 by 4 grid.', '6 by 6 grid.', '6 by 6 grid with very few clues.'],
    stars: 'No hints wins 3 stars. One or two hints wins 2.',
    trains: 'Step-by-step thinking and holding choices in mind.',
    tip: 'Start with the row, column or box that is almost full.',
  },
  links: {
    what: 'Join the matching dots with lines, and fill every square on the board.',
    steps: [
      { art: dots([[[0, 3], 0]]).replace('</svg>', `${finger(21, 45)}</svg>`), text: 'Drag from a dot to the dot with the same letter. Lines can bend, but they cannot cross.' },
      { art: dots([[[0, 3, 6, 7, 8], 0], [[1, 4], 1]], [[2, 2], [5, 2]]), text: 'Every square needs a line. Here both pairs are joined, but two squares are still empty.' },
      { art: dots([[[0, 3, 6, 7, 8], 0], [[1, 2, 5, 4], 1]]), text: 'So line B takes the long way round. Now the board is full. Solved!' },
    ],
    levels: ['5 by 5 board.', '6 by 6 board.', '7 by 7 board.'],
    stars: 'No hints wins 3 stars. One or two hints wins 2.',
    trains: 'Planning several moves ahead.',
    tip: 'Corners and edges have the fewest choices. Begin there.',
  },
  logic: {
    what: 'Use the number clues to fill in squares and uncover a hidden picture.',
    steps: [
      { art: picture(['    ', '####', '    ', '    ']), text: 'A number tells you how many squares in that line are filled in a row. Here, 4 fills the whole line.' },
      { art: picture(['x##x', '####', '####', 'x  x']), text: 'Put a cross where a square must stay empty.' },
      { art: picture(['x##x', '####', '####', 'x##x'], true), text: 'Two numbers, like 2 1, mean 2 filled, a gap, then 1 filled. Finish every line to see the picture.' },
    ],
    levels: ['5 by 5 picture.', '8 by 8 picture.', '10 by 10 picture.'],
    stars: 'No hints wins 3 stars. One or two hints wins 2.',
    trains: 'Careful reasoning and keeping track of clues.',
    tip: 'Start with the biggest numbers. They have the fewest places to go.',
  },
};

// ---- Home screen pictures ----------------------------------------------------

const pictogram = (body) => `<svg class="pictogram" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
const grid3 = (fn) => Array.from({ length: 9 }, (_, i) => fn(i % 3, Math.floor(i / 3), i)).join('');

export const PICTOGRAMS = {
  echo: pictogram(`${grid3((c, r) => `<circle class="faint" cx="${14 + c * 18}" cy="${14 + r * 18}" r="6"/>`)}<path class="stroke" d="M14 50L32 32 32 14 50 14"/><circle class="solid" cx="14" cy="50" r="6"/><circle class="solid" cx="32" cy="32" r="6"/><circle class="solid" cx="32" cy="14" r="6"/><circle class="pop" cx="50" cy="14" r="6"/>`),
  flash: pictogram(grid3((c, r, i) => `<rect class="${[0, 4, 5].includes(i) ? 'solid' : i === 7 ? 'pop' : 'faint'}" x="${7 + c * 18}" y="${7 + r * 18}" width="14" height="14" rx="3.5"/>`)),
  pairs: pictogram('<rect class="faint" x="8" y="12" width="26" height="36" rx="5" transform="rotate(-8 21 30)"/><rect class="solid" x="29" y="15" width="26" height="36" rx="5" transform="rotate(7 42 33)"/><ellipse class="pop" cx="42" cy="33" rx="6" ry="8" transform="rotate(7 42 33)"/><ellipse class="pop" cx="20" cy="30" rx="6" ry="8" transform="rotate(-8 20 30)"/>'),
  shop: pictogram('<rect class="solid" x="13" y="7" width="38" height="50" rx="6"/><path class="cut" d="M31 20h12M31 32h12M31 44h12"/><circle class="pop" cx="22" cy="20" r="3.6"/><circle class="pop" cx="22" cy="32" r="3.6"/><circle class="pop" cx="22" cy="44" r="3.6"/>'),
  back: pictogram('<rect class="solid" x="5" y="26" width="16" height="24" rx="4"/><rect class="faint" x="24" y="26" width="16" height="24" rx="4"/><rect class="solid" x="43" y="26" width="16" height="24" rx="4"/><circle class="pop" cx="13" cy="38" r="4"/><circle class="pop" cx="51" cy="38" r="4"/><path class="stroke" d="M51 19C43 9 21 9 13 19M13 11v8h8"/>'),
  maze: pictogram('<path class="stroke" d="M8 8h48v48H20M8 20v36M20 20h24v24H32M20 32v12M32 32v0"/><circle class="pop" cx="32" cy="32" r="4.5"/>'),
  words: pictogram(`<path class="capsule-line" d="M14 14L50 50"/>${['KPA', 'EIB', 'LOT'].map((row, r) => [...row].map((ch, c) => `<text class="${c === r ? 'on-solid' : 'letter'}" x="${14 + c * 18}" y="${14 + r * 18}" dy=".36em">${ch}</text>`).join('')).join('')}`),
  sudoku: pictogram('<rect class="faint" x="7" y="7" width="23" height="23" rx="5"/><rect class="solid" x="34" y="7" width="23" height="23" rx="5"/><rect class="solid" x="7" y="34" width="23" height="23" rx="5"/><rect class="pop" x="34" y="34" width="23" height="23" rx="5"/><text class="letter" x="18.5" y="18.5" dy=".36em">1</text><text class="on-solid" x="45.5" y="18.5" dy=".36em">2</text><text class="on-solid" x="18.5" y="45.5" dy=".36em">3</text>'),
  links: pictogram('<path class="stroke" d="M12 14h22v20h18"/><path class="stroke light" d="M12 50V34h10v16h30"/><circle class="solid" cx="12" cy="14" r="6"/><circle class="solid" cx="52" cy="34" r="6"/><circle class="pop" cx="12" cy="50" r="6"/><circle class="pop" cx="52" cy="50" r="6"/>'),
  logic: pictogram(['#...#', '#####', '#.#.#', '#####', '.#.#.'].map((row, r) => [...row].map((ch, c) => (ch === '#' ? `<rect class="solid" x="${7 + c * 10}" y="${7 + r * 10}" width="9" height="9" rx="1.5"/>` : r === 2 ? `<rect class="pop" x="${7 + c * 10}" y="${7 + r * 10}" width="9" height="9" rx="1.5"/>` : '')).join('')).join('')),
  dice: pictogram('<rect class="outline" x="10" y="10" width="44" height="44" rx="11"/><circle class="solid" cx="22" cy="22" r="4"/><circle class="solid" cx="42" cy="22" r="4"/><circle class="pop" cx="32" cy="32" r="4"/><circle class="solid" cx="22" cy="42" r="4"/><circle class="solid" cx="42" cy="42" r="4"/>'),
};
