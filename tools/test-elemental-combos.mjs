import assert from 'node:assert/strict';
import { findWindCombo, rememberElement } from '../src/elemental-combos.js';

const start = { x: 0, z: 0 };
const forward = { x: 0, z: 1 };

const fire = rememberElement('fire', 0.5, 12, 10);
assert.equal(findWindCombo(fire, 12, start, forward, 30, 6), 'firestorm',
  'a fresh Fire patch in the forward gust path should create Firestorm');

const frost = rememberElement('frost', -1, 18, 20);
assert.equal(findWindCombo(frost, 25, start, forward, 30, 6), 'blizzard',
  'a fresh Frost patch in the forward gust path should create Blizzard');

assert.equal(findWindCombo(fire, 17.01, start, forward, 30, 6), null,
  'expired elemental patches must not create combos');

const offPath = rememberElement('fire', 12, 12, 10);
assert.equal(findWindCombo(offPath, 11, start, forward, 30, 6), null,
  'a patch outside the gust corridor must not create a combo');

const behind = rememberElement('frost', 0, -4, 10);
assert.equal(findWindCombo(behind, 11, start, forward, 30, 6), null,
  'a patch behind the player must not create a combo');

assert.equal(rememberElement('growth', 0, 10, 10), null,
  'unsupported elements must not prime a Wind combo');
assert.equal(findWindCombo(fire, 11, start, { x: 0, z: 0 }, 30, 6), null,
  'a zero direction must be rejected safely');

console.log('Firestorm and Blizzard path, range, and expiry tests passed.');
