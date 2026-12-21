// Device-aware render scaling and adaptive frame pacing for the browser game.
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const roundScale = value => Math.round(value * 100) / 100;

/** Measure rendered frames over a real elapsed-time window, not from the smoothed frame-time estimate. */
export function estimateFps(frameCount, elapsedMs) {
  if (!Number.isFinite(frameCount) || !Number.isFinite(elapsedMs) || frameCount <= 0 || elapsedMs <= 0) return 0;
  return Math.max(1, Math.min(240, Math.round(frameCount * 1000 / elapsedMs)));
}

export function deviceProfile({
  dpr = 1,
  deviceMemory = 4,
  cores = 4,
  mobile = false,
  saveData = false,
} = {}) {
  const memory = Number.isFinite(Number(deviceMemory)) ? Number(deviceMemory) : 4;
  const threads = Number.isFinite(Number(cores)) ? Number(cores) : 4;
  const constrained = memory <= 3 || threads <= 4;
  const powerful = memory >= 8 && threads >= 8;
  const hardwareCap = constrained ? 1.0 : powerful ? 1.5 : 1.35;
  const maxRatio = Math.max(0.6, Math.min(Number(dpr) || 1, hardwareCap));
  const autoCap = Math.min(maxRatio, saveData ? 0.82 : constrained ? 0.9 : mobile ? 1.2 : 1.35);
  return {
    tier: constrained ? 'constrained' : powerful ? 'high-headroom' : 'standard',
    memory: Math.round(memory),
    cores: Math.round(threads),
    mobile: Boolean(mobile),
    maxRatio: roundScale(maxRatio),
    autoCap: roundScale(autoCap),
    minRatio: roundScale(Math.min(autoCap, 0.6)),
  };
}

/** Hysteresis: reduce resolution after sustained slow frames; restore it only after a long stable period. */
export function nextAdaptiveScale({ scale, min, max, averageMs, slowMs, fastMs }) {
  if (averageMs > 21 && slowMs >= 1400) return roundScale(clamp(scale - 0.08, min, max));
  if (averageMs < 17.5 && fastMs >= 5200) return roundScale(clamp(scale + 0.04, min, max));
  return roundScale(clamp(scale, min, max));
}

const PRESETS = {
  auto: { label: 'AUTO', effects: 1 },
  high: { label: 'HIGH', effects: 1 },
  balanced: { label: 'BALANCED', effects: 0.86 },
  performance: { label: 'PERFORMANCE', effects: 0.64 },
  battery: { label: 'BATTERY', effects: 0.46 },
};

export function createQualityManager({ renderer, onResize = () => {}, disabled = false }) {
  const dpr = Math.max(0.6, Number(window.devicePixelRatio) || 1);
  const profile = deviceProfile({
    dpr,
    deviceMemory: navigator.deviceMemory,
    cores: navigator.hardwareConcurrency,
    mobile: Boolean(navigator.maxTouchPoints || matchMedia('(pointer: coarse)').matches),
    saveData: Boolean(navigator.connection?.saveData),
  });
  const minRatio = Math.min(profile.maxRatio, 0.6);
  let mode = 'auto';
  let ratio = disabled ? 1 : profile.autoCap;
  let effects = 1;
  let averageMs = 16.7;
  let slowMs = 0, fastMs = 0, statsElapsed = 0, statsFrames = 0, currentFps = 0, lastChange = -Infinity;
  let frames = 0, listener = () => {}, changeListener = () => {};
  let status = 'Starting adaptive quality';
  const persist = () => {
    try {
      localStorage.setItem('sky-dive.quality', mode);
      localStorage.setItem('sky-dive.resolution', String(Math.round(ratio * 100)));
    } catch { /* Preferences are optional in private browsing. */ }
  };
  const notify = () => {
    const snapshot = getStats();
    changeListener(snapshot);
    listener(snapshot);
  };
  const applyScale = (next, force = false) => {
    next = roundScale(clamp(next, minRatio, profile.maxRatio));
    if (!force && Math.abs(next - ratio) < 0.025) return false;
    ratio = next;
    if (!disabled) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      onResize();
    }
    return true;
  };
  const effectsForMode = () => {
    if (mode === 'high') return 1;
    if (mode === 'balanced') return 0.86;
    if (mode === 'performance') return 0.64;
    if (mode === 'battery') return 0.46;
    if (mode === 'custom') return clamp(0.46 + 0.54 * ((ratio - minRatio) / Math.max(0.01, profile.maxRatio - minRatio)), 0.46, 1);
    return clamp(0.45 + 0.55 * ((ratio - minRatio) / Math.max(0.01, profile.autoCap - minRatio)), 0.45, 1);
  };
  const getStats = () => ({
    mode,
    label: mode === 'custom' ? 'CUSTOM' : PRESETS[mode].label,
    fps: currentFps,
    frameMs: averageMs,
    pixelRatio: ratio,
    scalePercent: Math.round(ratio * 100),
    width: Math.round(window.innerWidth * ratio),
    height: Math.round(window.innerHeight * ratio),
    effects,
    particles: frames,
    tier: profile.tier,
    memory: profile.memory,
    cores: profile.cores,
    adaptive: mode === 'auto',
    status,
    maxPercent: Math.round(profile.maxRatio * 100),
  });
  const setMode = (key, save = true) => {
    if (!PRESETS[key] || disabled) return;
    mode = key;
    slowMs = fastMs = 0;
    status = key === 'auto' ? 'Auto quality active' : PRESETS[key].label.toLowerCase() + ' preset active';
    let target = profile.autoCap;
    if (key === 'high') target = profile.maxRatio;
    else if (key === 'balanced') target = Math.min(profile.maxRatio, 1.0);
    else if (key === 'performance') target = Math.min(profile.maxRatio, 0.84);
    else if (key === 'battery') target = Math.min(profile.maxRatio, 0.68);
    effects = effectsForMode();
    applyScale(target, true);
    effects = effectsForMode();
    if (save) persist();
    notify();
  };
  const setScale = percent => {
    if (disabled || !Number.isFinite(Number(percent))) return;
    mode = 'custom';
    slowMs = fastMs = 0;
    const requested = clamp(Number(percent) / 100, minRatio, profile.maxRatio);
    applyScale(requested);
    effects = effectsForMode();
    status = 'Custom render scale';
    persist();
    notify();
  };
  const onStats = fn => { listener = typeof fn === 'function' ? fn : () => {}; listener(getStats()); };
  const onChange = fn => { changeListener = typeof fn === 'function' ? fn : () => {}; changeListener(getStats()); };

  let savedMode = 'auto', savedResolution = null;
  if (!disabled) {
    try {
      savedMode = localStorage.getItem('sky-dive.quality') || 'auto';
      savedResolution = Number(localStorage.getItem('sky-dive.resolution'));
    } catch { /* Default to automatic quality. */ }
    if (savedMode === 'custom' && Number.isFinite(savedResolution)) {
      mode = 'custom';
      applyScale(savedResolution / 100, true);
      effects = effectsForMode();
    } else setMode(PRESETS[savedMode] ? savedMode : 'auto', false);
  }
  // Keep stored preferences compatible with v1.1.x while applying the new device profile.
  if (!disabled) persist();

  const sample = (frameMs, particleCount = 0) => {
    if (disabled || !Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 1000) return;
    const measured = clamp(frameMs, 1, 250);
    averageMs += (measured - averageMs) * 0.075;
    frames = Math.max(0, Math.round(particleCount));
    if (mode === 'auto') {
      if (averageMs > 21) { slowMs += measured; fastMs = 0; }
      else if (averageMs < 17.5) { fastMs += measured; slowMs = 0; }
      else { slowMs = Math.max(0, slowMs - measured * 0.6); fastMs = Math.max(0, fastMs - measured); }
      const now = performance.now();
      if (now - lastChange > 1500) {
        const next = nextAdaptiveScale({ scale: ratio, min: profile.minRatio, max: profile.autoCap, averageMs, slowMs, fastMs });
        if (Math.abs(next - ratio) >= 0.025) {
          const down = next < ratio;
          applyScale(next);
          effects = effectsForMode();
          status = down ? 'Reduced resolution to protect frame rate' : 'Raised resolution after stable frames';
          lastChange = now;
          slowMs = fastMs = 0;
          persist();
          changeListener(getStats());
        }
      }
    }
    statsElapsed += measured;
    statsFrames++;
    if (statsElapsed >= 500) {
      currentFps = estimateFps(statsFrames, statsElapsed);
      statsElapsed = 0;
      statsFrames = 0;
      notify();
    }
  };

  return {
    modes: Object.keys(PRESETS).map(key => ({ key, label: PRESETS[key].label })),
    setMode,
    setScale,
    sample,
    onStats,
    onChange,
    getStats,
    get mode() { return mode; },
    get pixelRatio() { return ratio; },
  };
}
