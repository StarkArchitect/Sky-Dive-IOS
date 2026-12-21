import assert from 'node:assert/strict';
import { chooseWorldEvent, LIVING_WORLD_EVENTS, nextWorldEventDelay } from '../src/living-world-plan.js';

assert.equal(LIVING_WORLD_EVENTS.length, 4);
assert.deepEqual([...LIVING_WORLD_EVENTS].sort(), ['bloom', 'quake', 'storm', 'wind']);

for (const previous of [null, ...LIVING_WORLD_EVENTS]) {
  const chosen = chooseWorldEvent(previous, () => 0);
  assert.ok(LIVING_WORLD_EVENTS.includes(chosen), 'planner must select a supported event');
  if (previous) assert.notEqual(chosen, previous, 'the same event must not repeat immediately');
}
assert.equal(chooseWorldEvent(null, () => 0), 'storm');
assert.equal(chooseWorldEvent('storm', () => 0), 'wind');
assert.equal(chooseWorldEvent('wind', () => 0.99), 'bloom');

assert.equal(nextWorldEventDelay(() => 0), 24);
assert.equal(nextWorldEventDelay(() => 1), 46);
assert.equal(nextWorldEventDelay(() => 0.5), 35);
assert.ok(nextWorldEventDelay(() => NaN) >= 24);

console.log('Living World planner tests passed: supported events, no immediate repeats and 24–46 second scheduling.');
