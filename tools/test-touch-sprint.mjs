import assert from 'node:assert/strict';
import { Input } from '../src/input.js';

// The input adapter only needs a small browser surface for this movement-state test.
globalThis.addEventListener = () => {};
Object.defineProperty(globalThis, 'document', {
  configurable: true,
  value: { activeElement: null, pointerLockElement: null },
});

const target = { addEventListener() {} };
const input = new Input(target, { pads: false });
input.web.enabled = true;
input.web.moveActive = true;
input.web.moveX = 0.35;
input.web.moveY = 0.94;
input.web.sprintHeld = true;

const running = input.read(1 / 60);
assert.equal(running.sprint, true, 'holding the touch sprint control must enable run speed');
assert.equal(running.device, 'touch', 'touch sprint must be classified as touch input');
assert.equal(running.move.x, 0.35, 'sprint must preserve joystick steering');
assert.equal(running.move.y, 0.94, 'sprint must preserve forward movement');

input.web.sprintHeld = false;
const walking = input.read(1 / 60);
assert.equal(walking.sprint, false, 'releasing the touch sprint control must restore normal speed');
assert.equal(walking.move.x, 0.35, 'releasing sprint must not change joystick direction');
assert.equal(walking.move.y, 0.94, 'releasing sprint must not stop movement');

console.log('Touch sprint enables run speed, preserves steering, and releases cleanly.');
