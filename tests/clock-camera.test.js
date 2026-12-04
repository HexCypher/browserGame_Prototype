import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixedStep } from '../src/core/fixed-step.js';
import { createCamera, worldToScreen, screenToWorld } from '../src/presentation/camera.js';

test('clock produces equal simulation time across display refresh rates', () => {
  for (const hz of [30, 60, 90, 120, 144]) {
    let steps = 0;
    const clock = createFixedStep({ step: dt => { assert.equal(dt, 1/60); steps++; } });
    for (let index = 0; index < hz * 3; index++) clock.advance(1/hz);
    assert.equal(steps, 180, `${hz} Hz`);
  }
});
test('clock caps catch-up and drops leftover time on reset', () => {
  let steps = 0;
  const clock = createFixedStep({ step: () => steps++ });
  clock.advance(30); assert.equal(steps, 6);
  clock.advance(.008); clock.reset(); clock.advance(.009); assert.equal(steps, 6);
  clock.advance(NaN); clock.advance(-1); assert.equal(steps, 6);
});
test('camera centers the player at any world position and viewport, with reversible coordinates', () => {
  for (const [width, height] of [[360, 600], [1440, 900], [800, 320]]) {
    for (const point of [{x: 50, y: 50}, {x: 1870, y: 1550}, {x: 960, y: 800}]) {
      const camera = createCamera(point, { width, height, zoom: .8 });
      assert.deepEqual(worldToScreen(camera, point), { x: width / 2, y: height / 2 });
      const object = { x: 123, y: 456 };
      const roundtrip = screenToWorld(camera, worldToScreen(camera, object));
      assert.ok(Math.abs(roundtrip.x - object.x) < 1e-9 && Math.abs(roundtrip.y - object.y) < 1e-9);
    }
  }
});
