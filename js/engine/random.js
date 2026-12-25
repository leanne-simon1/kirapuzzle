// Every generator takes an rng so tests can replay a puzzle from a seed.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (n, rng = Math.random) => Math.floor(rng() * n);
export const pick = (list, rng = Math.random) => list[randInt(list.length, rng)];

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const sample = (list, n, rng = Math.random) => shuffle(list, rng).slice(0, n);
export const range = (n) => Array.from({ length: n }, (_, i) => i);
