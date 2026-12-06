import { canOccupy } from '../world/grid.js';
import { lineClear, pursue } from '../world/navigation.js';
import { random } from './random.js';
import { SpatialIndex } from '../world/spatial-index.js';

const TAU = Math.PI * 2;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const distanceSquared = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export function event(state, type, x, y, extra = {}) { state.events.push({ type, x, y, ...extra }); }

export function hurtPlayer(state, amount) {
  const p = state.player;
  if (state.status !== 'playing' || p.invincible > 0) return false;
  p.hp = Math.max(0, p.hp - amount); p.invincible = .75;
  event(state, 'hurt', p.x, p.y, { amount });
  if (p.hp === 0) { state.status = 'dead'; event(state, 'death', p.x, p.y); }
  return true;
}

export function hitEnemy(state, enemy, damage) {
  if (enemy.dead) return;
  enemy.hp -= damage; enemy.flash = .1;
  if (enemy.hp > 0) return;
  enemy.dead = true; state.kills++;
  state.pickups.push({ x: enemy.x, y: enemy.y, value: enemy.souls, type: random(state) < .045 ? 'health' : 'soul', phase: random(state) * TAU });
  event(state, 'kill', enemy.x, enemy.y, { enemy: enemy.type });
  if (enemy.type === 'boss' && state.status === 'playing') {
    state.status = 'won'; state.bossDefeated = true; state.bullets = []; state.hazards = [];
    event(state, 'victory', enemy.x, enemy.y);
  }
}

function bullet(state, source, angle, speed, hostile, extra = {}) {
  if (state.bullets.length >= 650) return;
  state.bullets.push({ x: source.x, y: source.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    hostile, radius: hostile ? 5 : 4, damage: hostile ? 10 : state.player.damage, life: hostile ? 7 : 1.15, ...extra });
}

export function updateWeapons(state, world, dt) {
  const p = state.player;
  p.shotClock -= dt; p.censerClock -= dt;
  if (p.shotClock <= 0) {
    let target, closest = 650;
    for (const enemy of state.enemies) {
      const d = distance(enemy, p);
      if (!enemy.dead && d < closest && lineClear(world, p, enemy, 3)) { target = enemy; closest = d; }
    }
    if (target) {
      const angle = Math.atan2(target.y - p.y, target.x - p.x);
      for (let index = 0; index < p.multishot; index++) bullet(state, p, angle + (index - (p.multishot - 1) / 2) * .12, 660, false);
      p.shotClock = Math.max(.1, p.interval); event(state, 'shot', p.x, p.y);
    }
  }
  if (p.censer > 0 && p.censerClock <= 0) {
    const radius = 150 + p.censer * 15;
    for (const enemy of state.enemies) if (distance(enemy, p) < radius) hitEnemy(state, enemy, 24 + p.censer * 18);
    p.censerClock = 4; event(state, 'censer', p.x, p.y, { radius });
  }
  if (p.halo) {
    for (const enemy of state.enemies) {
      if (enemy.haloHit > 0 || distance(enemy, p) > 125) continue;
      for (let index = 0; index < p.halo + 1; index++) {
        const angle = state.time * 2 + index / (p.halo + 1) * TAU;
        const thorn = { x: p.x + Math.cos(angle) * 83, y: p.y + Math.sin(angle) * 83 };
        if (distance(enemy, thorn) < enemy.radius + 12) { hitEnemy(state, enemy, 20 + p.halo * 10); enemy.haloHit = .5; break; }
      }
    }
  }
}

export function updateEnemies(state, world, dt) {
  const p = state.player;
  for (const enemy of state.enemies) {
    if (enemy.dead) continue;
    const d = distance(enemy, p), angle = Math.atan2(p.y - enemy.y, p.x - enemy.x);
    enemy.flash = Math.max(0, enemy.flash - dt); enemy.haloHit = Math.max(0, enemy.haloHit - dt);
    enemy.shotClock -= dt; enemy.attackClock -= dt;
    const floating = enemy.type === 'wraith' || enemy.type === 'boss';
    const sight = floating || lineClear(world, enemy, p, enemy.radius);
    if (enemy.type === 'gargoyle' && enemy.telegraph > 0) {
      enemy.telegraph = Math.max(0, enemy.telegraph - dt);
      if (enemy.telegraph === 0) enemy.chargeTime = .65;
    } else if (enemy.type === 'gargoyle' && enemy.chargeTime > 0) {
      enemy.chargeTime -= dt;
      const x = enemy.x + Math.cos(enemy.chargeAngle) * 465 * dt, y = enemy.y + Math.sin(enemy.chargeAngle) * 465 * dt;
      if (canOccupy(world, x, y, enemy.radius)) { enemy.x = x; enemy.y = y; } else enemy.chargeTime = 0;
    } else {
      const stand = (enemy.type === 'acolyte' && d < 380 && sight) || (enemy.type === 'boss' && d < 330);
      if (!stand) {
        if (floating) { enemy.x += Math.cos(angle) * enemy.speed * dt; enemy.y += Math.sin(angle) * enemy.speed * dt; }
        else pursue(world, state.flow, enemy, p, dt, enemy.speed, sight);
      }
    }
    if (enemy.type === 'gargoyle' && enemy.attackClock <= 0 && d < 440 && sight && enemy.chargeTime <= 0) {
      enemy.telegraph = .8; enemy.chargeAngle = angle; enemy.attackClock = 4.5;
    }
    if (enemy.type === 'acolyte' && enemy.shotClock <= 0 && d < 660 && sight) {
      for (let index = -2; index <= 2; index++) bullet(state, enemy, angle + index * .20, 155, true);
      enemy.shotClock = 2.9; event(state, 'volley', enemy.x, enemy.y);
    }
    if (enemy.type === 'boss') {
      const enraged = enemy.hp < enemy.maxHp * .5;
      if (enemy.shotClock <= 0 && d < 950) {
        const count = enraged ? 24 : 18;
        for (let index = 0; index < count; index++) bullet(state, enemy, index / count * TAU + state.time * .35, enraged ? 175 : 145, true, { radius: 6, damage: 12 });
        for (let index = -2; index <= 2; index++) bullet(state, enemy, angle + index * .13, 225, true);
        enemy.shotClock = enraged ? 1.8 : 2.5;
        event(state, 'bell', enemy.x, enemy.y);
      }
      if (enemy.attackClock <= 0 && d < 1000) {
        state.hazards.push({ x: p.x, y: p.y, radius: 90, delay: 1.15, life: 1.5, fired: false });
        if (enraged) for (const sign of [-1, 1]) state.hazards.push({ x: p.x + sign * 140, y: p.y, radius: 70, delay: 1.15, life: 1.5, fired: false });
        enemy.attackClock = 4.5;
      }
    }
    if (distance(enemy, p) < p.radius + enemy.radius) hurtPlayer(state, enemy.damage);
  }
  const index = new SpatialIndex(state.enemies), nearby = [];
  // Soft separation only visits nearby cells. Any new overlap resolves next tick.
  for (let i = 0; i < state.enemies.length; i++) {
    const a = state.enemies[i];
    if (a.dead) continue;
    index.query(a.x, a.y, a.radius + index.maxRadius, nearby).sort((a, b) => a - b);
    for (const j of nearby) {
      if (j <= i) continue;
      const b = state.enemies[j], square = distanceSquared(a, b), minimum = a.radius + b.radius - 6;
      if (b.dead || square < .0001 || square >= minimum * minimum) continue;
      const d = Math.sqrt(square), amount = Math.min(1.5, (minimum - d) * .3);
      const dx = (b.x - a.x) / d * amount, dy = (b.y - a.y) / d * amount;
      if (canOccupy(world, a.x - dx, a.y - dy, Math.min(a.radius, 20))) { a.x -= dx; a.y -= dy; index.update(i); }
      if (canOccupy(world, b.x + dx, b.y + dy, Math.min(b.radius, 20))) { b.x += dx; b.y += dy; index.update(j); }
    }
  }
  return index;
}

export function updateProjectiles(state, world, dt, index = new SpatialIndex(state.enemies)) {
  const p = state.player, nearby = [];
  for (const shot of state.bullets) {
    shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.life -= dt;
    if (!canOccupy(world, shot.x, shot.y, shot.radius)) { shot.life = 0; continue; }
    if (shot.hostile) {
      if (distanceSquared(shot, p) < (shot.radius + p.radius) ** 2) { hurtPlayer(state, shot.damage); shot.life = 0; }
    } else {
      let target = Infinity;
      for (const i of index.query(shot.x, shot.y, shot.radius + index.maxRadius, nearby)) {
        const enemy = state.enemies[i];
        if (!enemy.dead && i < target && distanceSquared(shot, enemy) <= (shot.radius + enemy.radius) ** 2) target = i;
      }
      if (target !== Infinity) {
        hitEnemy(state, state.enemies[target], shot.damage); shot.life = 0; event(state, 'hit', shot.x, shot.y, { damage: shot.damage });
      }
    }
  }
  for (const hazard of state.hazards) {
    hazard.delay -= dt; hazard.life -= dt;
    if (hazard.delay <= 0 && !hazard.fired) {
      hazard.fired = true; event(state, 'rupture', hazard.x, hazard.y, { radius: hazard.radius });
      if (distance(hazard, p) < hazard.radius + p.radius) hurtPlayer(state, 24);
    }
  }
  state.hazards = state.hazards.filter(h => h.life > 0);
  state.bullets = state.bullets.filter(b => b.life > 0);
  state.enemies = state.enemies.filter(e => !e.dead);
}
