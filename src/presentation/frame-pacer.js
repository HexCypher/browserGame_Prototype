/** Limit expensive drawing without changing input sampling or fixed-step simulation. */
export function createFramePacer(rate = 60) {
  const period = 1 / rate;
  let budget = 0, elapsed = 0, first = true;
  return {
    advance(delta) {
      budget += delta; elapsed += delta;
      if (!first && budget + 1e-7 < period) return null;
      first = false;
      const frameElapsed = elapsed;
      elapsed = 0;
      // Keep fractional credit, but never catch up with a burst of redundant drawings.
      budget = Math.max(0, budget - period) % period;
      return frameElapsed;
    },
  };
}
