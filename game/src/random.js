// A tiny seeded random number generator (mulberry32), so a screenshot scene staged
// from a seed always plays out the same way, and runs stay fair but varied.

/** Make a generator that returns a float in [0, 1) from the given integer seed. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `list` with the generator. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** A float between `low` and `high` (inclusive of low) from the generator. */
export function range(random, low, high) {
  return low + random() * (high - low);
}
