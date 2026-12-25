// Original creatures, drawn in code. Every one keeps the egg shape it hatched from.
const INK = '#1b2a2c';

const oval = (cx, cy, rx, ry, fill, turn = 0) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${cx} ${cy})"` : ''}/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, stroke, w) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const both = (s) => `${s}<g transform="matrix(-1 0 0 1 120 0)">${s}</g>`;
const at = (x, y, s, scale = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${s}</g>`;

const star = (fill) => shape('M0-10 2.9-3.6 9.8-3 4.6 1.7 6.2 8.6 0 5 -6.2 8.6 -4.6 1.7 -9.8-3 -2.9-3.6Z', fill);
const leaf = (fill, vein) => shape('M0 0C-9-6-8-18 0-24 8-18 9-6 0 0Z', fill) + line('M0-2V-15', vein, 1.6);
const flame = (outer, inner) =>
  shape('M0 0C-12-2-13-14-6-20-6-15-3-14-2-17 -1-23 2-27 5-29 4-22 12-18 11-9 10-3 6 0 0 0Z', outer) +
  shape('M1-1C-5-2-5-8-1-12 0-8 4-9 4-13 8-8 7-2 1-1Z', inner);
const bolt = (fill) => shape('M3-16-7 1H-1L-4 15 8-4H1Z', fill);
const crystal = (fill, shine) => shape('M0 0-6-8 0-24 6-8Z', fill) + shape('M0 0V-24L6-8Z', shine);

const SIZE = [
  { w: 62, h: 56 },
  { w: 66, h: 70 },
  { w: 74, h: 82 },
];
const FLOOR = 106;

function body(stage, fill, belly) {
  const { w, h } = SIZE[stage - 1];
  const top = FLOOR - h;
  const egg = (hw, t, b) => {
    const tall = b - t;
    return `M60 ${t}C${60 + hw * 0.66} ${t} ${60 + hw} ${t + tall * 0.34} ${60 + hw} ${t + tall * 0.64}C${60 + hw} ${b - tall * 0.08} ${60 + hw * 0.62} ${b} 60 ${b}C${60 - hw * 0.62} ${b} ${60 - hw} ${b - tall * 0.08} ${60 - hw} ${t + tall * 0.64}C${60 - hw} ${t + tall * 0.34} ${60 - hw * 0.66} ${t} 60 ${t}Z`;
  };
  return {
    top,
    half: w / 2,
    eye: top + h * (stage === 1 ? 0.48 : 0.36),
    svg:
      both(oval(60 - w * 0.24, FLOOR, 9, 5, fill)) +
      shape(egg(w / 2, top, FLOOR), fill) +
      (belly ? shape(egg(w * 0.31, top + h * 0.56, FLOOR - 1), belly) : ''),
  };
}

const eyes = (y, gap = 12, r = 4.4, fill = INK) =>
  both(`<circle cx="${60 - gap}" cy="${y}" r="${r}" fill="${fill}"/>`) +
  `<circle cx="${60 - gap + 1.5}" cy="${y - 1.6}" r="1.5" fill="#fff"/><circle cx="${60 + gap + 1.5}" cy="${y - 1.6}" r="1.5" fill="#fff"/>`;
const cheeks = (y, fill, gap = 20) => both(oval(60 - gap, y + 7, 4.4, 2.8, fill));
const smile = (y) => line(`M56 ${y}q4 4 8 0`, INK, 2);
const nose = (y, fill = INK, rx = 3.4) => oval(60, y, rx, 2.5, fill);

// c: main, light, accent, extra
const DRAW = {
  sprig(s, c) {
    const b = body(s, c[0], c[1]);
    const ear = [15, 20, 23][s - 1];
    const antler = `${line(`M50 ${b.top + 6}C46 ${b.top - 8} 40 ${b.top - 14} 32 ${b.top - 20}M43 ${b.top - 11}l-1-12`, c[3], 3.6)}${at(32, b.top - 18, leaf(c[2], c[1]), 0.5, -50)}${at(42, b.top - 21, leaf(c[2], c[1]), 0.5, 5)}`;
    return (
      both(oval(48 - s * 2, b.top - ear + 10, 7, ear, c[0], -14 - s * 5) + oval(48 - s * 2, b.top - ear + 11, 3.4, ear - 6, c[1], -14 - s * 5)) +
      b.svg +
      (s === 3 ? both(antler) : at(60, b.top + 3, leaf(c[2], c[1]), s === 1 ? 0.6 : 0.85)) +
      (s > 1 ? both(at(44, b.eye + 26, leaf(c[2], c[1]), 0.55, 120)) + at(60, b.eye + 24, leaf(c[2], c[1]), 0.6, 180) : '') +
      eyes(b.eye) + cheeks(b.eye, '#f2a6a0') + nose(b.eye + 6, '#8a4b4b', 2.6) + smile(b.eye + 10)
    );
  },
  puddlet(s, c) {
    const b = body(s, c[0], c[1]);
    const gill = (dy, len, turn) => at(62 - b.half, b.eye + dy, line(`M0 0H${-len}`, c[2], 5) + line(`M${-len * 0.45} 0l-3-5M${-len * 0.75} 0l-3-4`, c[2], 2.4), 1, turn);
    const len = [13, 16, 21][s - 1];
    return (
      shape(`M${54 + b.half} 98C${70 + b.half} 100 ${76 + b.half} ${84 - s * 4} ${70 + b.half} ${74 - s * 6}C${62 + b.half} ${84} ${58 + b.half} 84 ${50 + b.half} 88Z`, c[2]) +
      both(gill(-7, len, 28) + gill(1, len + 2, 4) + gill(9, len, -20)) +
      b.svg +
      (s > 1 ? shape(`M60 ${b.top + 5}C54 ${b.top - 2} 55 ${b.top - 8 - s * 3} 60 ${b.top - 9 - s * 4}C65 ${b.top - 8 - s * 3} 66 ${b.top - 2} 60 ${b.top + 5}Z`, c[2]) : '') +
      (s === 3 ? both(shape(`M50 ${b.top + 8}C42 ${b.top + 1} 42 ${b.top - 7} 45 ${b.top - 13}C51 ${b.top - 8} 54 ${b.top} 53 ${b.top + 6}Z`, c[2])) + both(line('M39 84q4 5 8 0', c[1], 2.4) + line('M35 75q4 5 8 0', c[1], 2.4)) : '') +
      eyes(b.eye, 15, 3.8) + cheeks(b.eye, '#f3a9bd', 21) + line(`M53 ${b.eye + 5}q7 6 14 0`, INK, 2)
    );
  },
  quollet(s, c) {
    const b = body(s, c[0], c[1]);
    const spots = [[34, 88, 3], [84, 84, 3.4], [80, 95, 2.4], [38, 76, 2.4], [83, 72, 2.6], [36, 98, 2.4], [40, 64, 2.6], [79, 60, 2.4]].slice(0, 2 + s * 2);
    return (
      line(`M${56 + b.half} 96C${74 + b.half} 98 ${74 + b.half} ${78 - s * 6} ${66 + b.half} ${70 - s * 7}`, c[0], 9 + s) +
      oval(66 + b.half, 70 - s * 7, 5 + s / 2, 6 + s, c[1], -20) +
      both(oval(41, b.top + 5, 9 + s, 11 + s, c[0], -24) + oval(41, b.top + 6, 5 + s / 2, 6 + s, '#e9a59a', -24)) +
      b.svg +
      spots.map(([x, y, r]) => (s === 3 ? at(x, y, star(c[2]), r / 6.4, x) : `<circle cx="${x}" cy="${y}" r="${r}" fill="${c[2]}"/>`)).join('') +
      (s > 1 ? at(60, b.top + 9, star(c[2]), s === 3 ? 0.62 : 0.4) : '') +
      oval(60, b.eye + 8, 9, 6, c[1]) + eyes(b.eye, 13) + nose(b.eye + 5, '#d9697a', 3.6) + smile(b.eye + 9)
    );
  },
  kookling(s, c) {
    const b = body(s, c[0], c[1]);
    const crest = s === 1 ? line(`M60 ${b.top + 2}l-3-8M62 ${b.top + 2}l4-8`, c[2], 4)
      : line(`M54 ${b.top + 4}l-6-${6 + s * 3}M60 ${b.top + 2}V${b.top - 7 - s * 3}M66 ${b.top + 4}l6-${6 + s * 3}`, s === 3 ? c[3] : c[2], 5);
    const wing = `M${61 - b.half} ${b.eye + 12}C${46 - b.half - s * 3} ${b.eye + 18} ${44 - b.half - s * 4} ${96 - s * 2} ${52 - b.half - s * 2} ${102 - s * 2}C${66 - b.half} 98 ${74 - b.half} ${b.eye + 28} ${61 - b.half} ${b.eye + 12}Z`;
    return (
      crest + b.svg + both(shape(wing, c[2])) +
      both(oval(61 - b.half - s * 2, b.eye + 23 + s * 3, 2.6, 4 + s * 0.6, c[3], 18)) +
      both(shape(`M44 ${b.eye - 5}C36 ${b.eye - 6} ${66 - b.half} ${b.eye} ${64 - b.half} ${b.eye + 6}C${68 - b.half} ${b.eye + 8} 42 ${b.eye + 5} 50 ${b.eye + 2}Z`, c[2])) +
      eyes(b.eye, 14) +
      shape(`M50 ${b.eye + 5}C54 ${b.eye - 1} 66 ${b.eye - 1} 70 ${b.eye + 5}L60 ${b.eye + 15 + s}Z`, '#4a4a50') + shape(`M54 ${b.eye + 9}L66 ${b.eye + 9} 60 ${b.eye + 15 + s}Z`, '#e7b07a')
    );
  },
  cometkit(s, c) {
    const b = body(s, c[0], c[1]);
    const tx = 72 + b.half;
    const ty = 62 - s * 7;
    return (
      line(`M${54 + b.half} 96C${72 + b.half} 98 ${78 + b.half} 84 ${tx} ${ty + 6}`, c[0], 8) +
      (s > 1 ? line(`M${tx - 9} ${ty + 16}l-7 8M${tx - 14} ${ty + 6}l-6 5`, c[2], 2.6) : '') + at(tx, ty, star(c[2]), 0.8 + s * 0.2, 12) +
      both(shape(`M${62 - b.half} ${b.top + 24}C${58 - b.half} ${b.top + 6} ${60 - b.half} ${b.top - 6} ${64 - b.half} ${b.top - 9 - s * 2}C${72 - b.half} ${b.top - 7} 50 ${b.top - 2} 56 ${b.top + 6}Z`, c[0]) + shape(`M${67 - b.half} ${b.top + 14}C${65 - b.half} ${b.top + 6} ${65 - b.half} ${b.top} ${67 - b.half} ${b.top - 3}C${72 - b.half} ${b.top - 1} 46 ${b.top + 3} 48 ${b.top + 7}Z`, c[3])) +
      b.svg + at(60, b.top + 11, star(c[2]), s === 1 ? 0.45 : 0.6) +
      (s === 3 ? both(line(`M${62 - b.half} 78l8 3M${61 - b.half} 87l9 1`, c[3], 3.4) + `<circle cx="42" cy="${b.eye - 12}" r="1.8" fill="${c[1]}"/><circle cx="36" cy="66" r="1.5" fill="${c[1]}"/>`) : '') +
      both(oval(48, b.eye, 6.4, 7, '#f7f4e3')) + eyes(b.eye, 12, 4.4) + nose(b.eye + 8, '#f3a3b8', 2.6) + line(`M55 ${b.eye + 11}q2.5 3 5 0q2.5 3 5 0`, '#e6e9fb', 1.8)
    );
  },
  moonlet(s, c) {
    const b = body(s, c[0], c[1]);
    const k = 0.62 + s * 0.2;
    const wing = at(62 - b.half * 0.7, 74 - s * 3, shape('M0 0C-12-34-40-36-42-18-43-4-24 6 0 6Z', c[2]) + shape('M0 4C-22 4-32 16-24 26-14 32-2 20 2 8Z', c[3]) + `<circle cx="-27" cy="-15" r="6.4" fill="${c[1]}"/><circle cx="-24.6" cy="-16.4" r="5" fill="${c[2]}"/>` + (s === 3 ? `<circle cx="-15" cy="18" r="3" fill="${c[1]}"/>` : ''), k);
    const feeler = line(`M54 ${b.top + 4}C50 ${b.top - 8} 44 ${b.top - 12 - s * 2} 36 ${b.top - 12 - s * 2}M50 ${b.top - 5}l-6 2M45 ${b.top - 10}l-6 4`, c[3], 3);
    return (
      both(wing) + both(feeler) + b.svg + (s > 1 ? both(oval(50, b.eye + 17, 8, 5, c[1], 14)) + oval(60, b.eye + 19, 8, 6, c[1]) : '') +
      (s === 3 ? at(60, b.top + 12, shape('M3-9A9 9 0 1 0 3 9 7 7 0 1 1 3-9Z', c[2]), 0.62) : '') +
      eyes(b.eye, 12, 5.2) + cheeks(b.eye, '#e9a9c4') + smile(b.eye + 7)
    );
  },
  nebjoey(s, c) {
    const b = body(s, c[0], c[1]);
    return (
      line(`M${50 + b.half} 98C${66 + b.half} 104 ${80 + b.half} 100 ${82 + b.half} ${88 - s * 2}`, c[0], 11) +
      both(oval(44 - s, b.top - 4 - s * 2, 6.6, 14 + s * 2.4, c[0], -20) + oval(44 - s, b.top - 3 - s * 2, 3, 9 + s * 2, c[1], -20)) +
      b.svg +
      line(`M47 ${88 - s}q13 7 26 0`, c[2], 2.6) + at(60, 84 - s, star('#ffd97a'), 0.34 + s * 0.12) +
      (s > 1 ? both(`<circle cx="36" cy="76" r="2" fill="${c[1]}"/><circle cx="33" cy="86" r="1.5" fill="#ffd97a"/>`) : '') +
      (s === 3 ? both(line(`M31 92C29 80 34 70 40 66`, c[2], 4)) + `<circle cx="60" cy="${b.top + 8}" r="3" fill="#ffd97a"/>` + both(`<circle cx="50" cy="${b.top + 10}" r="2" fill="${c[1]}"/>`) : '') +
      oval(60, b.eye + 9, 9, 7, c[1]) + eyes(b.eye, 13) + nose(b.eye + 5, INK, 3.6) + smile(b.eye + 10)
    );
  },
  blip(s, c) {
    const b = body(s, c[0], c[1]);
    const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x}" cy="${y + 0.6}" r="${r * 0.52}" fill="${INK}"/><circle cx="${x + r * 0.2}" cy="${y - r * 0.2}" r="${r * 0.18}" fill="#fff"/>`;
    const y = b.eye;
    const ring = (front) => at(60, 88, `<path d="M${-b.half - 14} 0A${b.half + 14} 9 0 0 ${front ? 0 : 1} ${b.half + 14} 0" fill="none" stroke="${c[3]}" stroke-width="5" stroke-linecap="round"/>`, 1, -9);
    return (
      (s > 1 ? ring(false) : '') +
      (s === 2 ? both(line(`M52 ${b.top + 5}q-3-10-10-13`, c[2], 3.4) + `<circle cx="42" cy="${b.top - 9}" r="4.4" fill="${c[3]}"/>`)
        : line(`M60 ${b.top + 4}V${b.top - 9 - s}`, c[2], 3.4) + `<circle cx="60" cy="${b.top - 11 - s}" r="${4.4 + s / 2}" fill="${c[3]}"/>`) +
      (s === 3 ? both(line(`M48 ${b.top + 6}q-4-9-12-11`, c[2], 3.4) + `<circle cx="36" cy="${b.top - 6}" r="4" fill="${c[3]}"/>`) : '') +
      b.svg + (s > 1 ? ring(true) + `<circle cx="${60 + b.half + 9}" cy="80" r="5" fill="${c[2]}"/>` : '') +
      (s === 3 ? `<circle cx="${60 - b.half - 9}" cy="96" r="3.6" fill="#ffd97a"/>` : '') +
      (s === 1 ? eye(60, y, 11) : s === 2 ? eye(49, y, 9) + eye(71, y, 9) : eye(43, y + 3, 7.4) + eye(77, y + 3, 7.4) + eye(60, y - 4, 9.4)) +
      line(`M54 ${y + 15}q6 5 12 0`, INK, 2.2)
    );
  },
  embercub(s, c) {
    const b = body(s, c[0], c[1]);
    const mane = s === 3 ? both(at(30, b.eye + 14, flame(c[2], c[3]), 0.85, -58) + at(33, b.eye - 6, flame(c[2], c[3]), 0.9, -42) + at(43, b.top + 6, flame(c[2], c[3]), 0.95, -20)) : '';
    return (
      at(56 + b.half, 96, flame(c[2], c[3]), 0.7 + s * 0.2, 40) + mane +
      both(`<circle cx="${68 - b.half}" cy="${b.top + 9}" r="${8 + s}" fill="${c[0]}"/><circle cx="${68 - b.half}" cy="${b.top + 9}" r="${4 + s / 2}" fill="${c[2]}"/>`) +
      b.svg + at(60, b.top + 5, flame(c[2], c[3]), 0.46 + s * 0.2) +
      (s > 1 ? both(line(`M${61 - b.half} 84l8 2M${62 - b.half} 93l8-1`, c[2], 3.6)) : '') +
      oval(60, b.eye + 8, 10, 7, c[1]) + eyes(b.eye, 14) + nose(b.eye + 5, INK, 4) + smile(b.eye + 9)
    );
  },
  zaplet(s, c) {
    const b = body(s, c[0], c[1]);
    const r = 11 + s * 1.6;
    const tuft = both(line(`M${61 - b.half} 74l-6 2 6 4-7 4 7 3-5 5`, c[0], 4));
    return (
      line(`M${54 + b.half} 96c14 4 20-6 16-14s-14-4-10 3`, c[0], 6.5) + (s > 1 ? at(72 + b.half, 66 - s * 2, bolt(c[2]), 0.5 + s * 0.16, 14) : '') +
      both(`<circle cx="${66 - b.half}" cy="${b.top + 4}" r="${r}" fill="${c[0]}"/><circle cx="${66 - b.half}" cy="${b.top + 4}" r="${r - 5}" fill="${c[3]}"/>`) +
      tuft + b.svg +
      (s === 3 ? both(at(48, b.top + 4, bolt(c[2]), 0.85, -24) + at(37, 84, bolt(c[2]), 0.5, 10)) + at(60, b.top - 6, bolt(c[2]), 1) : at(60, b.top + 9, bolt(c[2]), 0.4 + s * 0.14)) +
      both(line(`M${66 - b.half} ${b.eye + 6}l-11-2M${66 - b.half} ${b.eye + 10}l-10 3`, c[2], 1.8)) +
      eyes(b.eye, 13, 5) + nose(b.eye + 6, '#e58fa0', 2.8) + smile(b.eye + 10)
    );
  },
  snowpup(s, c) {
    const b = body(s, c[0], c[1]);
    return (
      shape(`M${52 + b.half} 100C${76 + b.half} 104 ${82 + b.half} ${80 - s * 4} ${70 + b.half} ${66 - s * 6}C${70 + b.half} 78 ${58 + b.half} 80 ${50 + b.half} 88Z`, c[0]) + shape(`M${73.5 + b.half} ${80 - s * 5}C${76 + b.half} ${76 - s * 6} ${74 + b.half} ${70 - s * 6} ${70 + b.half} ${66 - s * 6}C${70 + b.half} ${74 - s * 5} ${68 + b.half} ${77 - s * 4} ${66 + b.half} ${79 - s * 4}Z`, c[2]) +
      both(shape(`M${62 - b.half} ${b.top + 22}L${64 - b.half} ${b.top - 12 - s * 2} 54 ${b.top + 5}Z`, c[0]) + shape(`M${67 - b.half} ${b.top + 12}L${67 - b.half} ${b.top - 3 - s} 48 ${b.top + 7}Z`, c[2])) +
      b.svg +
      both(shape(`M${60 - b.half} ${b.eye + 8}l-7 6 9 2-6 7 11-1Z`, c[1])) +
      (s > 1 ? at(60, b.top + 8, crystal(c[2], c[3]), 0.5 + s * 0.13) : oval(60, b.top + 9, 4, 6, c[2])) +
      (s === 3 ? both(at(48, b.top + 7, crystal(c[2], c[3]), 0.72, -24) + at(35, 92, crystal(c[2], c[3]), 0.6, -14)) : '') +
      both(oval(48, b.eye + 5, 11, 9, c[1], -12)) + oval(60, b.eye + 10, 10, 7, c[1]) +
      eyes(b.eye, 13) + nose(b.eye + 6, INK, 3.8) + smile(b.eye + 11)
    );
  },
  wombit(s, c) {
    const b = body(s, c[0], c[1]);
    const rock = (x, y, k, turn) => at(x, y, shape('M-11 4-8-7 2-11 11-4 10 5Z', c[2]) + shape('M-8-7 2-11 1-2-5 1Z', c[3]), k, turn);
    return (
      (s > 1 ? both(rock(64 - b.half, 74, 0.8, -70) + rock(64 - b.half, 90, 0.7, -90)) : '') +
      (s === 3 ? both(rock(32, b.eye + 4, 0.9, -58) + rock(40, b.top + 8, 1, -34)) : '') +
      both(oval(66 - b.half, b.top + 8, 7 + s, 8 + s, c[0], -30) + oval(66 - b.half, b.top + 9, 3.6 + s / 2, 4.6 + s / 2, c[1], -30)) +
      b.svg + (s > 1 ? rock(60, b.top + 1, 0.7 + s * 0.14, 0) : '') +
      (s === 3 ? both(line(`M48 ${b.top + 9}q-3 4-7 5`, '#7fb069', 4)) + line(`M54 ${b.top + 11}q6 4 12 0`, '#7fb069', 4) : '') +
      oval(60, b.eye + 9, 12, 8, c[1]) + eyes(b.eye, 15, 4) + oval(60, b.eye + 6, 6.4, 4.2, '#3d3230') + smile(b.eye + 12)
    );
  },
};

export const NESTS = {
  nature: { label: 'Nature', egg: ['#a9d9d3', '#3f7f77'], lines: ['sprig', 'puddlet', 'quollet', 'kookling'] },
  space: { label: 'Space', egg: ['#39477f', '#f3dd9a'], lines: ['cometkit', 'moonlet', 'nebjoey', 'blip'] },
  spark: { label: 'Element', egg: ['#f3a071', '#8e3320'], lines: ['embercub', 'zaplet', 'snowpup', 'wombit'] },
};

export const CREATURES = {
  sprig: { names: ['Sprig', 'Fernhop', 'Briarhare'], colours: ['#8dbd72', '#ecf4d2', '#3f8248', '#7a5b3e'], kind: 'Leaf hare', facts: ['Sniffs out four-leaf clovers.', 'Grows a fresh leaf scarf every spring.', 'Birds nest in its antlers.'] },
  puddlet: { names: ['Puddlet', 'Ripplox', 'Tidalotl'], colours: ['#79c1df', '#e1f4f9', '#e57c9d', '#ffffff'], kind: 'Water axolotl', facts: ['Naps in teacups.', 'Hums to calm rough water.', 'Can regrow a lost fin in one night.'] },
  quollet: { names: ['Quollet', 'Quollow', 'Quollstar'], colours: ['#9c6644', '#f3dfc6', '#fff0d6', '#ffffff'], kind: 'Spotted quoll', facts: ['Counts its spots at bedtime.', 'Moves without a sound.', 'Its spots match the stars above it.'] },
  kookling: { names: ['Kookling', 'Kookabeam', 'Kookacrown'], colours: ['#eee0c8', '#fdf8ee', '#6f4e37', '#3fa0d1'], kind: 'Laughing bird', facts: ['Giggles at its own jokes.', 'One laugh wakes the whole bush.', 'Leads the dawn choir.'] },
  cometkit: { names: ['Cometkit', 'Cometail', 'Cometlynx'], colours: ['#434f91', '#cbd3f6', '#ffd166', '#8c9ae0'], kind: 'Star cat', facts: ['Chases torch light across walls.', 'Leaves glitter wherever it runs.', 'Laps the Moon before breakfast.'] },
  moonlet: { names: ['Moonlet', 'Moonmote', 'Lunaflit'], colours: ['#e4dcf3', '#fffaf0', '#8b83cf', '#5c6db5'], kind: 'Moon moth', facts: ['Glows softly when it is happy.', 'Its wings change with the Moon.', 'Pulls the tide with one flap.'] },
  nebjoey: { names: ['Nebjoey', 'Nebbound', 'Nebularoo'], colours: ['#b2608c', '#f6d5e4', '#5d3b80', '#ffffff'], kind: 'Nebula roo', facts: ['Keeps a tiny star in its pouch.', 'Bounces higher on small planets.', 'Its pouch holds a whole galaxy.'] },
  blip: { names: ['Blip', 'Orbloop', 'Galaxloop'], colours: ['#74cf9d', '#d9f8e6', '#2b7a62', '#f49ac1'], kind: 'Friendly alien', facts: ['Sees well with one big eye.', 'Uses its ring as a hula hoop.', 'Three eyes, so it never loses at Pairs.'] },
  embercub: { names: ['Embercub', 'Cinderbear', 'Blazebruin'], colours: ['#d9793f', '#fbe3bd', '#c23f22', '#ffc94d'], kind: 'Fire bear', facts: ['Toasts its own marshmallows.', 'Sneezes sparks.', 'Its mane warms a whole cave.'] },
  zaplet: { names: ['Zaplet', 'Voltuft', 'Thunderfluff'], colours: ['#8a9db3', '#e8eef4', '#f7c531', '#f4d7dc'], kind: 'Storm chinchilla', facts: ['Its fur crackles when brushed.', 'Charges up by rolling on carpet.', 'Brings its own thunder.'] },
  snowpup: { names: ['Snowpup', 'Frosthound', 'Glacierwolf'], colours: ['#a9cbe4', '#f7fbff', '#5b93c2', '#8fd0ee'], kind: 'Ice wolf', facts: ['Catches snowflakes on its nose.', 'Its paw prints never melt.', 'Its howl can freeze a waterfall.'] },
  wombit: { names: ['Wombit', 'Wombould', 'Wombolith'], colours: ['#96816f', '#d6c8b8', '#6a6f78', '#9aa1ab'], kind: 'Rock wombat', facts: ['Digs a new tunnel every day.', 'Rolls downhill for fun.', 'Often mistaken for a mountain.'] },
};

export const LINE_IDS = Object.keys(CREATURES);
export const nestOf = (id) => Object.keys(NESTS).find((n) => NESTS[n].lines.includes(id));

/** stage is 1 to 3. `colours` swaps the palette, for lookalikes. */
export function creatureSVG(id, stage = 1, { colours = CREATURES[id].colours, label = '' } = {}) {
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="creature" viewBox="-15 -22 150 136" ${a11y}>${DRAW[id](stage, colours)}</svg>`;
}

const EGG = 'M50 6C72 6 88 38 88 64 88 86 72 98 50 98 28 98 12 86 12 64 12 38 28 6 50 6Z';
// Speckles spread by the golden angle, squeezed to follow the egg.
const speckle = (i, total) => {
  const turn = i * 2.39996 + 0.6;
  const far = Math.sqrt((i + 0.6) / total) * 0.86;
  const y = 58 + Math.sin(turn) * far * 40;
  const width = y < 46 ? 32 * (0.5 + (y - 10) / 72) : 34;
  return { x: 50 + Math.cos(turn) * far * width, y, r: 3.1 + ((i * 7) % 4) * 0.7, turn: (i * 47) % 180 };
};

/** One speckle per star. When every speckle is in, the egg is ready. */
export function eggSVG(nest, filled, total, { crack = 0 } = {}) {
  const [shell, spot] = NESTS[nest].egg;
  const dots = Array.from({ length: total }, (_, i) => {
    const p = speckle(i, total);
    const on = i < filled;
    return `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.turn})"><ellipse class="speckle" data-i="${i}" rx="${p.r.toFixed(1)}" ry="${(p.r * 0.78).toFixed(1)}" fill="${spot}" opacity="${on ? 0.92 : 0.13}"/></g>`;
  }).join('');
  const cracks = ['M50 34l-7 9 9 7-8 9', 'M44 59l10 7-7 9M52 50l12-5 5 8 9-4', 'M43 43l-11 2-4 9-9 1M47 75l-10 3'].slice(0, crack);
  return `<svg class="egg" viewBox="0 0 100 104" aria-hidden="true"><path d="${EGG}" fill="${shell}"/><path d="M31 26C24 35 20 48 20 58" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>${dots}${cracks.map((d) => line(d, '#fffdf6', 3.4) + line(d, INK, 1.6)).join('')}</svg>`;
}
