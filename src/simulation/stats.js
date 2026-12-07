import { playerLoadout } from './loadout.js';

/** Shared derived combat values. UI reads these same values instead of guessing formulas. */
export function combatStats(p) {
  return {
    volleyInterval: Math.max(.1, p.interval), boltSpeed: p.projectileSpeed,
    boltCount: p.multishot, boltDamage: p.damage,
    thornCount: p.halo ? p.halo + 1 : 0, thornRadius: 83 * p.areaScale,
    thornSize: 12 * p.areaScale, thornDamage: 20 + p.halo * 10,
    pulseRadius: (150 + p.censer * 15) * p.areaScale, pulseDamage: 24 + p.censer * 18,
    stormTargets: p.storm ? p.storm + 1 : 0, stormRange: 190 * p.areaScale,
    stormDamage: 18 + p.storm * 12, stormInterval: 3.5,
    bloomCount: p.bloom ? 6 + p.bloom * 2 : 0, bloomDamage: p.damage * .7,
    bloomInterval: 5, wardRadius: 36,
  };
}

export function playerStats(state) {
  const p = state.player, combat = combatStats(p);
  return { ...combat, hp:p.hp, maxHp:p.maxHp, speed:p.speed, magnet:p.magnet,
    armor:p.armor, regeneration:p.regeneration, areaScale:p.areaScale,
    shield:p.shield, shieldMax:p.shieldMax, shieldRecharge:p.shieldRecharge,
    shieldRemaining:p.shield < p.shieldMax ? Math.max(0,p.shieldRecharge-p.shieldClock) : 0,
    rerolls:p.rerolls, level:p.level, souls:state.souls, kills:state.kills, time:state.time,
    damageDealt:state.metrics.damageDealt, damageTaken:state.metrics.damageTaken,
    healing:state.metrics.healing, blocked:state.metrics.blocked, supplies:state.metrics.supplies,
    pulseUnlocked:p.censer>0, ranks:{...p.ranks}, loadout:playerLoadout(p) };
}

export function healPlayer(state, amount) {
  const p=state.player, healed=Math.max(0,Math.min(amount,p.maxHp-p.hp));
  p.hp+=healed;state.metrics.healing+=healed;return healed;
}

export function updateRecovery(state, dt) {
  const p=state.player;
  if(p.regeneration>0) healPlayer(state,p.regeneration*dt);
  if(p.shield<p.shieldMax) {
    p.shieldClock+=dt;
    while(p.shieldClock>=p.shieldRecharge&&p.shield<p.shieldMax) {p.shield++;p.shieldClock-=p.shieldRecharge;}
  }
  if(p.shield===p.shieldMax)p.shieldClock=0;
}
