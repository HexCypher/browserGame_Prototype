export function seedNumber(text) {
  let number = 2166136261;
  for (const char of text) number = Math.imul(number ^ char.charCodeAt(0), 16777619);
  return number >>> 0;
}

// RNG state lives in the run, making replay and headless tests deterministic.
export function random(state) {
  state.randomSeed = (state.randomSeed + 0x6D2B79F5) | 0;
  let value = Math.imul(state.randomSeed ^ state.randomSeed >>> 15, state.randomSeed | 1);
  value ^= value + Math.imul(value ^ value >>> 7, value | 61);
  return ((value ^ value >>> 14) >>> 0) / 4294967296;
}
