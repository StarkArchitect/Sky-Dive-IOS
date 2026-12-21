import assert from 'node:assert/strict';
import { deviceProfile, nextAdaptiveScale, estimateFps } from '../src/quality.js';

const low = deviceProfile({ dpr: 3, deviceMemory: 2, cores: 4, mobile: true });
assert.equal(low.tier, 'constrained');
assert.equal(low.maxRatio, 1);
assert.equal(low.autoCap, 0.9);

const strong = deviceProfile({ dpr: 3, deviceMemory: 8, cores: 8, mobile: false });
assert.equal(strong.tier, 'high-headroom');
assert.equal(strong.maxRatio, 1.5);
assert.equal(strong.autoCap, 1.35);

const saveData = deviceProfile({ dpr: 2, deviceMemory: 8, cores: 8, mobile: true, saveData: true });
assert.equal(saveData.autoCap, 0.82, 'Save Data preference should select a lower Auto starting scale');

assert.equal(
  nextAdaptiveScale({ scale: 1, min: 0.6, max: 1.3, averageMs: 25, slowMs: 1500, fastMs: 0 }),
  0.92,
  'sustained slow frames should lower render resolution',
);
assert.equal(
  nextAdaptiveScale({ scale: 1, min: 0.6, max: 1.3, averageMs: 16.7, slowMs: 0, fastMs: 0 }),
  1,
  'normal frame pacing should leave render resolution unchanged',
);
assert.equal(
  nextAdaptiveScale({ scale: 0.9, min: 0.6, max: 1.3, averageMs: 16.7, slowMs: 0, fastMs: 5300 }),
  0.94,
  'a long stable period should gradually restore render resolution',
);
assert.equal(
  nextAdaptiveScale({ scale: 0.6, min: 0.6, max: 1.3, averageMs: 30, slowMs: 3000, fastMs: 0 }),
  0.6,
  'adaptive resolution must respect its minimum floor',
);

assert.equal(estimateFps(30, 500), 60, '30 rendered frames over 500 ms should report 60 FPS');
assert.equal(estimateFps(24, 500), 48, 'the FPS display must follow actual frame count');
assert.equal(estimateFps(1, 200), 5, 'slow frame rates must remain measurable');
assert.equal(estimateFps(1000, 500), 240, 'the readout must cap impossible display values');
assert.equal(estimateFps(0, 500), 0, 'no rendered frames should be shown as unavailable');
assert.equal(estimateFps(30, 0), 0, 'an invalid time window must be rejected');

console.log('Device profiling, adaptive render-scale and real FPS measurement tests passed.');
