/** A local PRNG: never modifies Math.random and never reads time. */
export function createRandom(seed) {
  if (typeof seed !== 'string' || seed.length === 0 || seed.length > 80) {
    throw new TypeError('Seed must contain 1–80 characters.');
  }
  let state = 2166136261;
  for (let index = 0; index < seed.length; index++) {
    state = Math.imul(state ^ seed.charCodeAt(index), 16777619);
  }
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
