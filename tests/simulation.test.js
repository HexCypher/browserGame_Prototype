import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorld } from './helpers.js';
import { createState } from '../src/simulation/state.js';
import { stepSimulation } from '../src/simulation/step.js';
import { canOccupy } from '../src/world/grid.js';

const player = { speed: 180, radius: 10 };
test('identical command streams give identical state; the map is never mutated', () => {
  const world = openWorld(), original = structuredClone(world);
  const first = createState(world, player), second = createState(world, player);
  for (let index = 0; index < 120; index++) {
    const intent = { x: Math.cos(index), y: Math.sin(index) };
    stepSimulation(first, world, intent, 1/60); stepSimulation(second, world, intent, 1/60);
  }
  assert.deepEqual(first, second); assert.deepEqual(world, original);
});

test('diagonal intent is normalized and previous position supports interpolation', () => {
  const world = openWorld(), straight = createState(world, player), diagonal = createState(world, player);
  const { x, y } = straight.player;
  stepSimulation(straight, world, { x: 1, y: 0 }, 0.1);
  stepSimulation(diagonal, world, { x: 1, y: 1 }, 0.1);
  assert.ok(Math.abs(Math.hypot(straight.player.x-x, straight.player.y-y)-Math.hypot(diagonal.player.x-x, diagonal.player.y-y)) < 1e-10);
  assert.equal(diagonal.player.previousX, x); assert.equal(diagonal.player.previousY, y);
});

test('walls stop movement, permit sliding, and cannot be tunneled through', () => {
  const world = openWorld();
  for (let row = 1; row < world.rows - 1; row++) world.tiles[row * world.columns + 10] = 1;
  const state = createState(world, { ...player, speed: 1500 });
  stepSimulation(state, world, { x: 1, y: 0 }, 0.1);
  assert.ok(state.player.x <= 390); assert.ok(canOccupy(world, state.player.x, state.player.y, player.radius));
  const previousY = state.player.y;
  stepSimulation(state, world, { x: 1, y: 1 }, 0.1);
  assert.ok(state.player.x <= 390); assert.ok(state.player.y > previousY);
});

test('world boundaries and invalid restored positions are handled', () => {
  const world = openWorld(), state = createState(world, player, { x: -100, y: NaN });
  assert.equal(state.player.x, 340);
  for (let index = 0; index < 300; index++) stepSimulation(state, world, { x: -1, y: -1 }, 1/60);
  assert.ok(state.player.x >= 50 && state.player.y >= 50);
  assert.ok(canOccupy(world, state.player.x, state.player.y, player.radius));
  assert.throws(() => createState(world, { speed: 180, radius: 21 }), TypeError);
  assert.throws(() => stepSimulation(state, world, {}, Infinity), RangeError);
});
