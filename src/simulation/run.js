import { createState } from './state.js';
import { stepSimulation } from './step.js';
import { characters } from './content.js';
import { seedNumber, random } from './random.js';
import { spawnEnemy } from './spawning.js';
import { offerBlessings } from './upgrades.js';
import { distance, event, updateEnemies, updateWeapons, updateProjectiles } from './combat.js';
import { scatterSupplies, updatePickups } from './pickups.js';
import { healPlayer, updateRecovery } from './stats.js';
import { buildFlowField } from '../world/navigation.js';
import { canOccupy } from '../world/grid.js';

export function createRun(world, characterId = 'penitent') {
  const character = characters[characterId];
  if (!character) throw new TypeError('Unknown covenant.');
  const state = createState(world, { speed: character.speed, radius: 12 });
  Object.assign(state, { characterId, status: 'ready', time: 0, kills: 0, souls: 0, wave: 1, nextId: 1,
    enemies: [], bullets: [], hazards: [], pickups: [], events: [], choices: [], supplyClock:14,
    metrics:{damageDealt:0,damageTaken:0,healing:0,blocked:0,supplies:0},
    randomSeed: seedNumber(world.seed + characterId), spawnClock: 1.2, flowCell: -1, flow: null, bossSpawned: false, bossDefeated: false,
    shrines: (world.shrines ?? []).map(shrine => ({ ...shrine, used: false })) });
  Object.assign(state.player, { hp: character.hp, maxHp: character.hp, damage: character.damage, interval: character.interval,
    magnet: character.magnet, multishot: character.multishot ?? 1, halo: character.halo ?? 0, censer: 0,
    armor:0,regeneration:0,areaScale:1,projectileSpeed:660,storm:0,bloom:0,stormClock:0,bloomClock:0,
    shield:1,shieldMax:1,shieldRecharge:8,shieldClock:0,rerolls:3,
    ranks: { bolt: 1, ward: 1, ...(character.halo ? { halo: character.halo } : {}) }, level: 1, xp: 0, xpNext: 9, invincible: 0, facingX: 0, facingY: 1,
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
  scatterSupplies(state,world);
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
  updateRecovery(state,dt);
  const length = Math.hypot(intent.x || 0, intent.y || 0);
  if (length > .05) { p.facingX = intent.x / length; p.facingY = intent.y / length; }
  stepSimulation(state, world, intent, dt);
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
  const enemyIndex = updateEnemies(state, world, dt);
  if (state.status !== 'playing') return;
  updateProjectiles(state, world, dt, enemyIndex);
  if (state.status !== 'playing') return;
  updatePickups(state,world,dt);
  if(state.status!=='playing')return;
  for (const shrine of state.shrines) {
    if (!shrine.used && distance(shrine, p) < 62) {
      shrine.used = true; healPlayer(state,50); p.xp += 12; state.souls += 12;
      event(state, 'shrine', shrine.x, shrine.y);
    }
  }
  if (p.xp >= p.xpNext) {
    p.xp -= p.xpNext; p.level++; p.xpNext = Math.round(p.xpNext * 1.28 + 4);
    healPlayer(state,8); state.choices = offerBlessings(state); state.status = 'upgrade';
    event(state, 'level', p.x, p.y);
  }
  // Consumers drain events every animation frame. Headless callers can safely ignore them.
  if (state.events.length > 160) state.events.splice(0, state.events.length - 160);
}
