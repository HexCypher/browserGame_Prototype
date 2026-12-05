import { createState } from './state.js';
import { stepSimulation } from './step.js';
import { characters } from './content.js';
import { seedNumber, random } from './random.js';
import { spawnEnemy } from './spawning.js';
import { offerBlessings } from './upgrades.js';
import { distance, event, castNova, updateEnemies, updateWeapons, updateProjectiles } from './combat.js';
import { buildFlowField } from '../world/navigation.js';
import { canOccupy } from '../world/grid.js';

export function createRun(world, characterId = 'penitent') {
  const character = characters[characterId];
  if (!character) throw new TypeError('Unknown covenant.');
  const state = createState(world, { speed: character.speed, radius: 12 });
  Object.assign(state, { characterId, status: 'ready', time: 0, kills: 0, souls: 0, wave: 1, nextId: 1,
    enemies: [], bullets: [], hazards: [], pickups: [], events: [], choices: [],
    randomSeed: seedNumber(world.seed + characterId), spawnClock: 1.2, flowCell: -1, flow: null, bossSpawned: false, bossDefeated: false,
    shrines: (world.shrines ?? []).map(shrine => ({ ...shrine, used: false })) });
  Object.assign(state.player, { hp: character.hp, maxHp: character.hp, damage: character.damage, interval: character.interval,
    magnet: character.magnet, multishot: character.multishot ?? 1, halo: character.halo ?? 0, censer: 0,
    ranks: {}, level: 1, xp: 0, xpNext: 9, invincible: 0, dashTime: 0, dashCooldown: 0, dashRecovery: 2.4,
    facingX: 0, facingY: 1, dashX: 0, dashY: 1, novaCooldown: 0, novaRecovery: 15, novaDamage: 90, novaRadius: 260,
    shotClock: 0, censerClock: 2 });
  for (let i = 0; i < 140; i++) {
    const x = (1 + random(state) * (world.columns - 2)) * world.tileSize;
    const y = (1 + random(state) * (world.rows - 2)) * world.tileSize;
    if (canOccupy(world, x, y, 5)) state.pickups.push({ x, y, value: 1, type: 'soul', phase: random(state) * Math.PI * 2 });
  }
  for (let i = 0; i < 20; i++) {
    const angle = i * .83, radius = 115 + i * 16, x = state.player.x + Math.cos(angle) * radius, y = state.player.y + Math.sin(angle) * radius;
    if (canOccupy(world, x, y, 5)) state.pickups.push({ x, y, value: 1, type: 'soul', phase: angle });
  }
  return state;
}

export function stepRun(state, world, intent, dt, context = {}) {
  if (state.status !== 'playing') return;
  if (!Number.isFinite(dt) || dt <= 0 || dt > .1) throw new RangeError('Invalid run time step.');
  const p = state.player;
  state.time += dt;
  const wave = 1 + Math.floor(state.time / 30);
  if (wave !== state.wave) { state.wave = wave; event(state, 'wave', p.x, p.y, { wave }); }
  p.invincible = Math.max(0, p.invincible - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt); p.novaCooldown = Math.max(0, p.novaCooldown - dt);
  const length = Math.hypot(intent.x || 0, intent.y || 0);
  if (length > .05) { p.facingX = intent.x / length; p.facingY = intent.y / length; }
  if (intent.dash && p.dashCooldown === 0) {
    p.dashTime = .21; p.dashCooldown = p.dashRecovery; p.dashX = p.facingX; p.dashY = p.facingY;
    event(state, 'dash', p.x, p.y);
  }
  if (p.dashTime > 0) {
    const speed = p.speed; p.speed = 760;
    stepSimulation(state, world, { x: p.dashX, y: p.dashY }, dt); p.speed = speed;
    p.dashTime = Math.max(0, p.dashTime - dt);
  } else stepSimulation(state, world, intent, dt);
  if (intent.nova) castNova(state);
  if (state.status !== 'playing') return;
  const cell = Math.floor(p.y / world.tileSize) * world.columns + Math.floor(p.x / world.tileSize);
  if (cell !== state.flowCell) { state.flow = buildFlowField(world, p); state.flowCell = cell; }
  state.spawnClock -= dt;
  if (state.spawnClock <= 0) {
    const count = Math.min(5, 1 + Math.floor(state.time / 38));
    for (let i = 0; i < count; i++) spawnEnemy(state, world, context.spawnExclusion);
    state.spawnClock = Math.max(.42, 1.05 - state.time * .003);
  }
  if (state.time >= 150 && !state.bossSpawned) {
    const boss = spawnEnemy(state, world, context.spawnExclusion, 'boss');
    if (boss) { state.bossSpawned = true; event(state, 'boss', boss.x, boss.y); }
  }
  updateWeapons(state, world, dt);
  if (state.status !== 'playing') return;
  updateEnemies(state, world, dt);
  if (state.status !== 'playing') return;
  updateProjectiles(state, world, dt);
  if (state.status !== 'playing') return;
  for (const pickup of state.pickups) {
    const d = distance(pickup, p);
    if (d < p.magnet && d > 1) {
      const step = Math.min(d, (260 + 450 * (1 - d / p.magnet)) * dt);
      pickup.x += (p.x - pickup.x) / d * step; pickup.y += (p.y - pickup.y) / d * step;
    }
    if (distance(pickup, p) < 23) {
      pickup.taken = true;
      if (pickup.type === 'health') { p.hp = Math.min(p.maxHp, p.hp + 24); event(state, 'heal', p.x, p.y); }
      else { p.xp += pickup.value; state.souls += pickup.value; event(state, 'soul', pickup.x, pickup.y); }
    }
  }
  for (const shrine of state.shrines) {
    if (!shrine.used && distance(shrine, p) < 62) {
      shrine.used = true; p.hp = Math.min(p.maxHp, p.hp + 50); p.xp += 12; state.souls += 12;
      p.novaCooldown = 0; event(state, 'shrine', shrine.x, shrine.y);
    }
  }
  state.pickups = state.pickups.filter(pickup => !pickup.taken);
  if (state.pickups.length > 1400) state.pickups.splice(0, state.pickups.length - 1400);
  if (p.xp >= p.xpNext) {
    p.xp -= p.xpNext; p.level++; p.xpNext = Math.round(p.xpNext * 1.28 + 4);
    p.hp = Math.min(p.maxHp, p.hp + 8); state.choices = offerBlessings(state); state.status = 'upgrade';
    event(state, 'level', p.x, p.y);
  }
  // Consumers drain events every animation frame. Headless callers can safely ignore them.
  if (state.events.length > 160) state.events.splice(0, state.events.length - 160);
}
