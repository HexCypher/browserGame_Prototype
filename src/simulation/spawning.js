import { canOccupy } from '../world/grid.js';
import { random } from './random.js';
import { enemyTypes } from './content.js';

export function spawnEnemy(state, world, exclusion, requestedType) {
  if (state.enemies.length >= 145 && requestedType !== 'boss') return null;
  const p = state.player;
  const rect = exclusion ?? { left: p.x - 640, right: p.x + 640, top: p.y - 400, bottom: p.y + 400 };
  const roll = random(state);
  const type = requestedType ?? (state.time > 65 && roll < .14 ? 'gargoyle' : state.time > 22 && roll < .37 ? 'acolyte' : state.time > 10 && roll < .61 ? 'wraith' : 'ghoul');
  const template = enemyTypes[type];
  if (!template) throw new TypeError('Unknown enemy type.');
  for (let attempt = 0; attempt < 80; attempt++) {
    const side = Math.floor(random(state) * 4), gap = 90 + random(state) * 130;
    const x = side < 2 ? (side === 0 ? rect.left - gap : rect.right + gap) : rect.left + random(state) * (rect.right - rect.left);
    const y = side >= 2 ? (side === 2 ? rect.top - gap : rect.bottom + gap) : rect.top + random(state) * (rect.bottom - rect.top);
    if (!canOccupy(world, x, y, type === 'boss' ? 18 : template.radius)) continue;
    const hp = template.hp * (type === 'boss' ? 1 : 1 + Math.floor(state.time / 45) * .17);
    const enemy = { ...template, id: state.nextId++, type, x, y, hp, maxHp: hp, phase: random(state) * Math.PI * 2,
      flash: 0, shotClock: 1 + random(state), attackClock: 3, chargeTime: 0, telegraph: 0, haloHit: 0, dead: false };
    state.enemies.push(enemy); return enemy;
  }
  return null;
}
