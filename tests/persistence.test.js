import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/persistence/store.js';
import { validateSession } from '../src/persistence/session.js';

const session = { seed: 'test', generatorVersion: 1, position: { x: 120, y: 80 } };
function setup() {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  return { values, store: createStore({ storage, key: 'test', version: 1, validate: validateSession }) };
}
test('versioned sessions round-trip without serializing live state', () => {
  const { store, values } = setup(); assert.equal(store.load().status, 'empty');
  assert.equal(store.save(session).status, 'saved'); assert.deepEqual(store.load().value, session);
  assert.equal(JSON.parse(values.get('test')).version, 1);
});
test('corrupt data, unknown versions and non-finite positions are rejected', () => {
  const { store, values } = setup();
  values.set('test', '{oops'); assert.equal(store.load().status, 'invalid');
  values.set('test', JSON.stringify({ version: 9, data: session })); assert.equal(store.load().status, 'incompatible');
  values.set('test', JSON.stringify({ version: 1, data: { ...session, position: { x: '120', y: 0 } } })); assert.equal(store.load().status, 'invalid');
  assert.equal(store.save({ ...session, position: { x: Infinity, y: 0 } }).status, 'invalid');
});
test('disabled storage and quota errors do not escape the adapter', () => {
  const storage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('quota'); } };
  for (const adapter of [undefined, storage]) {
    const store = createStore({ storage: adapter, key: 'test', version: 1, validate: validateSession });
    assert.equal(store.load().status, 'unavailable'); assert.equal(store.save(session).status, 'unavailable');
  }
});
