// A small seeded random number generator (mulberry32): the same seed gives the
// same garden, which is what makes the screenshot scenes repeatable.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry from a weighted table of {weight} objects. */
export function pickWeighted(random, entries) {
  let total = 0;
  for (const e of entries) total += e.weight;
  let roll = random() * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e;
  }
  return entries[entries.length - 1];
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
