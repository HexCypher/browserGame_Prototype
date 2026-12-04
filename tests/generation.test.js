import test from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { createRandom } from '../src/generation/random.js';
import { generateWorld, GenerationError } from '../src/generation/generate-world.js';
import { allFloorConnected, outsideSafeZone, preservesWalkableRatio } from '../src/generation/constraints.js';

test('seeded generation is repeatable and independent of other calls', () => {
  const first = generateWorld('repeat-me', config.world);
  generateWorld('unrelated', config.world);
  assert.deepEqual(generateWorld('repeat-me', config.world), first);
  assert.notDeepEqual(generateWorld('another', config.world).world.tiles, first.world.tiles);
  assert.throws(() => { first.world.tiles[0] = 0; }, TypeError);
});

test('PRNG values are bounded and invalid seeds are rejected', () => {
  const random = createRandom('range');
  for (let index = 0; index < 1000; index++) { const value = random(); assert.ok(value >= 0 && value < 1); }
  for (const seed of ['', null, 12, 'a'.repeat(81)]) assert.throws(() => createRandom(seed), TypeError);
});

test('many seeds satisfy borders, safe spawn, exact density and connectivity', () => {
  for (let index = 0; index < 32; index++) {
    const { world, diagnostics } = generateWorld(`seed-${index}`, config.world);
    assert.equal(diagnostics.placed, config.world.obstacleCount);
    assert.ok(allFloorConnected(world)); assert.ok(preservesWalkableRatio(world));
    let interiorSolid = 0;
    for (let row = 0; row < world.rows; row++) for (let column = 0; column < world.columns; column++) {
      const tile = world.tiles[row * world.columns + column];
      if (row === 0 || column === 0 || row === world.rows - 1 || column === world.columns - 1) assert.equal(tile, 1);
      else if (tile === 1) { interiorSolid++; assert.ok(outsideSafeZone(world, { row, column })); }
    }
    assert.equal(interiorSolid, config.world.obstacleCount);
  }
});

test('custom placement constraints compose with mandatory rules', () => {
  const { world } = generateWorld('open-row', config.world, {
    placement: [{ name: 'keep-row-open', test: (map, candidate) => candidate.row !== map.spawn.row }],
  });
  for (let column = 1; column < world.columns - 1; column++) assert.equal(world.tiles[world.spawn.row * world.columns + column], 0);
  assert.ok(allFloorConnected(world));
});

test('contradictions fail promptly with an exact attempt budget and rejection reason', () => {
  assert.throws(() => generateWorld('impossible', { ...config.world, obstacleCount: 9999 }), GenerationError);
  assert.throws(() => generateWorld('budget', { ...config.world, maxAttempts: 7 }, {
    placement: [{ name: 'deny-all', test: () => false }],
  }), error => {
    assert.ok(error instanceof GenerationError);
    assert.equal(error.diagnostics.attempts, 7); assert.equal(error.diagnostics.placed, 0);
    assert.ok(error.diagnostics.rejected['deny-all'] > 0); return true;
  });
  assert.throws(() => generateWorld('bad', { ...config.world, columns: 3 }), GenerationError);
  assert.throws(() => generateWorld('bad', config.world, { world: [{ name: 'connected-floor', test: () => true }] }), /unique/);
});
