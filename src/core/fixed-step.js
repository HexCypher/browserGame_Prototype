/** Clock only: no DOM, simulation, or rendering dependency. Delta values are seconds. */
export function createFixedStep({ step, fixedDelta = 1 / 60, maxFrameDelta = 0.1 }) {
  if (typeof step !== 'function' || !Number.isFinite(fixedDelta) || fixedDelta <= 0 ||
      !Number.isFinite(maxFrameDelta) || maxFrameDelta < fixedDelta) {
    throw new TypeError('A step callback and valid timing limits are required.');
  }
  let accumulator = 0;
  return {
    advance(elapsed) {
      if (!Number.isFinite(elapsed) || elapsed < 0) return accumulator / fixedDelta;
      accumulator += Math.min(elapsed, maxFrameDelta);
      const steps = Math.floor((accumulator + Number.EPSILON) / fixedDelta);
      for (let index = 0; index < steps; index++) step(fixedDelta);
      accumulator = Math.max(0, accumulator - steps * fixedDelta);
      return accumulator / fixedDelta;
    },
    reset() { accumulator = 0; },
  };
}
