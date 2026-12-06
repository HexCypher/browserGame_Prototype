/** Presentation only: sustained missed frames lower pixel cost; recovery has hysteresis. */
export function createQuality() {
  const caps = [1.5, 1.25, 1];
  let level = 0, slow = 0, fast = 0;
  return {
    get pixelRatioCap() { return caps[level]; },
    get economical() { return level > 0; },
    observe(elapsed, active) {
      if (!active || elapsed <= 0) { slow = fast = 0; return false; }
      // A single stall has little weight, but repeated sub-10-FPS frames must still adapt.
      const weight = Math.min(elapsed, .1);
      slow = elapsed > .022 ? slow + weight : Math.max(0, slow - weight * .5);
      fast = elapsed < .019 ? fast + elapsed : 0;
      if (slow >= 1.5 && level < caps.length - 1) { level++; slow = fast = 0; return true; }
      if (fast >= 10 && level > 0) { level--; slow = fast = 0; return true; }
      return false;
    },
  };
}
