// Seeded randomness for the mountain pass: one seed decides the whole run
// (regions, quest, clue, gear and monsters), so a run can be replayed exactly.

/** Turn a seed string into two 32-bit starting values. */
export function seedPair(seedText) {
  let a = 0x9e3779b9;
  let b = 0x85ebca6b;
  for (let i = 0; i < seedText.length; i++) {
    const code = seedText.charCodeAt(i);
    a = (Math.imul(a ^ code, 0x27d4eb2d) >>> 0) ^ (a >>> 15);
    b = (Math.imul(b ^ (code + i), 0x165667b1) >>> 0) ^ (b >>> 13);
  }
  return [a >>> 0, b >>> 0];
}

/** A small fast seeded generator (mulberry32). Returns floats in [0, 1). */
export function makeRng(seedText) {
  const [first] = seedPair(seedText);
  let state = first >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [low, high] inclusive, from `rng`. */
export function rollInt(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}

/** Pick one element of `items` with `rng`. */
export function rollPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** Fisher-Yates shuffle of a copy of `items`, driven by `rng`. */
export function rollShuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Chance check: true with probability `p` (0..1). */
export function rollChance(rng, p) {
  return rng() < p;
}
