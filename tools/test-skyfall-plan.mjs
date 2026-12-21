import assert from 'node:assert/strict';
import { makeSkyfallPlan, SKYFALL_METEORS, SKYFALL_COOLDOWN } from '../src/skyfall-plan.js';

let seed = 17;
const random = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const centre = { x: 120, z: -45 };
const plan = makeSkyfallPlan(centre, random);

assert.equal(SKYFALL_METEORS, 9);
assert.equal(plan.length, 10, 'nine regular meteors should be followed by one Titan');
assert.equal(SKYFALL_COOLDOWN, 26);
assert.equal(plan.at(-1).final, true, 'the final strike must be the Titan meteor');
assert.equal(plan.at(-1).x, centre.x, 'the Titan must target the rift centre');
assert.equal(plan.at(-1).z, centre.z, 'the Titan must target the rift centre');
assert.equal(plan.at(-1).scale, 2.7, 'the Titan must be substantially larger');

for (let i = 0; i < SKYFALL_METEORS; i++) {
  const strike = plan[i];
  assert.equal(strike.final, false);
  assert.ok(strike.launchAt >= 0.9, 'regular launch times must start after the rift warning');
  assert.ok(strike.duration >= 0.9 && strike.duration <= 1.12);
  assert.ok(Math.hypot(strike.x - centre.x, strike.z - centre.z) <= 17.001,
    'regular impacts must remain in the marked storm area');
  if (i) assert.ok(strike.launchAt > plan[i - 1].launchAt, 'regular meteor launches must be ordered');
}
assert.ok(plan.at(-1).launchAt > plan.at(-2).launchAt, 'the Titan must arrive after the regular meteor barrage');
assert.deepEqual(makeSkyfallPlan(null), [], 'invalid centres must produce no strikes');

console.log('Rift Skyfall plan tests passed: 9 meteors, warning area, ordered launches and Titan finale.');
