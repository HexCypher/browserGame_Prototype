import { blessings } from './content.js';
import { random } from './random.js';

export function offerBlessings(state) {
  const pool = Object.keys(blessings).filter(key => (state.player.ranks[key] ?? 0) < blessings[key].max);
  for (let index = pool.length - 1; index > 0; index--) {
    const other = Math.floor(random(state) * (index + 1)); [pool[index], pool[other]] = [pool[other], pool[index]];
  }
  return pool.length ? pool.slice(0, 3) : ['restore'];
}

export function chooseBlessing(state, key) {
  if (state.status !== 'upgrade' || !state.choices.includes(key)) return false;
  const p = state.player;
  if (key === 'restore') p.hp = p.maxHp;
  else {
    p.ranks[key] = (p.ranks[key] ?? 0) + 1;
    if (key === 'might') p.damage *= 1.3;
    if (key === 'haste') p.interval *= .84;
    if (key === 'fork') p.multishot++;
    if (key === 'halo') p.halo++;
    if (key === 'censer') p.censer++;
    if (key === 'stride') { p.speed *= 1.1; p.dashRecovery *= .88; }
    if (key === 'vigor') { p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 40); }
    if (key === 'magnet') { p.magnet += 65; p.hp = Math.min(p.maxHp, p.hp + 15); }
    if (key === 'absolution') { p.novaDamage += 45; p.novaRadius += 35; p.novaRecovery *= .85; }
  }
  state.status = 'playing'; state.choices = [];
  state.events.push({ type: 'blessing', key, x: p.x, y: p.y });
  return true;
}
