import { canOccupy } from '../world/grid.js';

/** One deterministic simulation tick. Intent is a plain { x, y } action, not a DOM event. */
export function stepSimulation(state, world, intent, dt) {
  if (!Number.isFinite(dt) || dt <= 0 || dt > 0.1) throw new RangeError('Simulation dt must be in (0, 0.1].');
  const p = state.player;
  p.previousX = p.x; p.previousY = p.y;
  let x = Number.isFinite(intent.x) ? intent.x : 0;
  let y = Number.isFinite(intent.y) ? intent.y : 0;
  const magnitude = Math.hypot(x, y);
  if (magnitude > 1) { x /= magnitude; y /= magnitude; }
  // Substeps prevent tunneling if an experiment increases movement speed.
  const dx = x * p.speed * dt, dy = y * p.speed * dt;
  const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / Math.min(p.radius, world.tileSize / 4)));
  for (let index = 0; index < count; index++) {
    if (canOccupy(world, p.x + dx / count, p.y, p.radius)) p.x += dx / count;
    if (canOccupy(world, p.x, p.y + dy / count, p.radius)) p.y += dy / count;
  }
  state.tick++;
}
