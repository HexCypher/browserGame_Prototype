import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeTarget, FakeButton } from './helpers.js';
import { createKeyboard } from '../src/input/keyboard.js';
import { createPointerPad } from '../src/input/pointer.js';
import { createInput } from '../src/input/controller.js';

test('keyboard handles key release, text fields, shortcuts, focus cleanup and disposal', () => {
  const target = new FakeTarget(), keyboard = createKeyboard(target);
  assert.ok(target.emit('keydown', { code: 'KeyD' }).defaultPrevented);
  assert.deepEqual(keyboard.read(), { x: 1, y: 0 });
  target.emit('keyup', { code: 'KeyD' }); assert.equal(keyboard.read().x, 0);
  target.emit('keydown', { code: 'KeyA', target: { tagName: 'INPUT' } }); assert.equal(keyboard.read().x, 0);
  target.emit('keydown', { code: 'KeyA', ctrlKey: true }); assert.equal(keyboard.read().x, 0);
  target.emit('keydown', { code: 'KeyW' }); target.emit('focusin', { target: { isContentEditable: true } });
  assert.equal(keyboard.read().y, 0);
  keyboard.dispose(); target.emit('keydown', { code: 'KeyD' }); assert.equal(keyboard.read().x, 0);
});
test('touch directions combine; cancellation, lost capture and clear release movement', () => {
  const up = new FakeButton('up'), right = new FakeButton('right');
  const pointer = createPointerPad({ querySelectorAll: () => [up, right] });
  up.emit('pointerdown', { button: 0, pointerId: 1 }); right.emit('pointerdown', { button: 0, pointerId: 2 });
  assert.deepEqual(pointer.read(), { x: 1, y: -1 });
  up.emit('pointercancel', { pointerId: 1 }); assert.deepEqual(pointer.read(), { x: 1, y: 0 });
  right.emit('lostpointercapture', { pointerId: 2 }); assert.deepEqual(pointer.read(), { x: 0, y: 0 });
  up.emit('pointerdown', { button: 0, pointerId: 3 }); pointer.clear();
  assert.equal(up.hasPointerCapture(3), false); assert.deepEqual(pointer.read(), { x: 0, y: 0 });
  pointer.dispose(); right.emit('pointerdown', { button: 0, pointerId: 4 }); assert.equal(pointer.read().x, 0);
});
test('input controller caps combined keyboard/touch magnitude', () => {
  const target = new FakeTarget(), up = new FakeButton('up');
  const input = createInput({ keyboardTarget: target, pad: { querySelectorAll: () => [up] } });
  target.emit('keydown', { code: 'KeyD' }); up.emit('pointerdown', { button: 0, pointerId: 1 });
  assert.ok(Math.abs(Math.hypot(input.read().x, input.read().y) - 1) < 1e-10);
  input.clear(); assert.deepEqual(input.read(), { x: 0, y: 0 }); input.dispose();
});
