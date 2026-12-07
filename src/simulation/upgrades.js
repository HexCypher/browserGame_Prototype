import { blessings } from './content.js';
import { random } from './random.js';
import { healPlayer } from './stats.js';
import { canUpgrade } from './loadout.js';

export function offerBlessings(state, excluded = []) {
  const pool = Object.keys(blessings).filter(key => canUpgrade(state.player, key));
  for (let index = pool.length - 1; index > 0; index--) {
    const other = Math.floor(random(state) * (index + 1)); [pool[index], pool[other]] = [pool[other], pool[index]];
  }
  // Prefer unseen choices; near completion fill remaining slots with eligible old choices.
  const fresh=pool.filter(key=>!excluded.includes(key)), previous=pool.filter(key=>excluded.includes(key));
  return pool.length ? [...fresh,...previous].slice(0, 3) : ['restore'];
}

export function canReroll(state) {
  return state.status==='upgrade'&&state.player.rerolls>0&&Object.keys(blessings).some(key=>
    canUpgrade(state.player,key)&&!state.choices.includes(key));
}
export function rerollBlessings(state) {
  if(!canReroll(state))return false;
  state.choices=offerBlessings(state,state.choices);state.player.rerolls--;
  return true;
}

export function chooseBlessing(state, key) {
  if (state.status !== 'upgrade' || !state.choices.includes(key)) return false;
  const p = state.player;
  if (key === 'restore') {
    if(Object.keys(blessings).some(candidate=>canUpgrade(p,candidate)))return false;
    healPlayer(state,p.maxHp);
  }
  else {
    if(!canUpgrade(p,key))return false;
    p.ranks[key] = (p.ranks[key] ?? 0) + 1;
    if (key === 'might') p.damage *= 1.3;
    if (key === 'haste') p.interval *= .84;
    if (key === 'fork') p.multishot++;
    if (key === 'halo') p.halo++;
    if (key === 'censer') p.censer++;
    if (key === 'stride') p.speed *= 1.1;
    if (key === 'vigor') { p.maxHp += 25; healPlayer(state,40); }
    if (key === 'magnet') { p.magnet += 65; healPlayer(state,15); }
    if (key === 'aegis') { p.shieldMax++;p.shield=p.shieldMax;p.shieldRecharge-=.75;p.shieldClock=0; }
    if (key === 'armor') p.armor+=2;
    if (key === 'regeneration') p.regeneration+=.6;
    if (key === 'reach') p.areaScale*=1.2;
    if (key === 'velocity') p.projectileSpeed*=1.2;
    if (key === 'storm') {p.storm++;p.stormClock=0;}
    if (key === 'bloom') {p.bloom++;p.bloomClock=0;}
  }
  state.status = 'playing'; state.choices = [];
  state.events.push({ type: 'blessing', key, x: p.x, y: p.y });
  return true;
}
