import * as THREE from 'three';
import { chooseWorldEvent, nextWorldEventDelay } from './living-world-plan.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

const EVENT_COPY = {
  storm: 'THUNDERSTORM! Rain is closing in. Watch the lightning strikes.',
  wind: 'WIND SURGE! A powerful crosswind is sweeping through the meadow.',
  quake: 'EARTHQUAKE! The ground is moving. Keep your balance!',
  bloom: 'ARCANE BLOOM! Burned ground is coming back to life.',
};

/** Unscripted sandbox events that alter weather, wind, fire, ground and nearby structures. */
export function createLivingWorld({ world, air, fire, fx, ruin, scene, walker, onNotify = () => {}, onSound = () => {} }) {
  const baseWind = air.uniforms.uWind.value.clone();
  const stormHaze = new THREE.Color(0.29, 0.37, 0.53);
  const baseHaze = air.uniforms.uHaze.value.clone();
  const baseAirK = air.uniforms.uAirK.value;
  let enabled = true;
  let active = null;
  let previous = null;
  let elapsed = 0;
  let duration = 0;
  let nextIn = 25 + Math.random() * 15;
  let pulseIn = 0;
  let lightningIn = 0;
  let windX = 1, windZ = 0;
  let flashPower = 0;
  let weatherMix = 0;
  let quakePhase = 0;
  const lightningBolts = [];
  const rings = [];
  const bloomPatches = [];
  const temp = new THREE.Vector3();
  const rnd = (r = 1) => (Math.random() - 0.5) * 2 * r;

  const setWeather = value => {
    weatherMix = clamp(value, 0, 1);
    world.setWeather?.(weatherMix);
    air.uniforms.uHaze.value.copy(baseHaze).lerp(stormHaze, weatherMix * 0.72);
    air.uniforms.uAirK.value = baseAirK + weatherMix * 0.0025;
  };

  const setWind = (x, z, strength) => {
    const length = Math.hypot(x, z) || 1;
    air.uniforms.uWind.value.set(x / length, z / length, strength, baseWind.w);
  };

  const restoreAtmosphere = () => {
    air.uniforms.uWind.value.copy(baseWind);
    air.uniforms.uHaze.value.copy(baseHaze);
    air.uniforms.uAirK.value = baseAirK;
    setWeather(0);
  };

  const removeBolt = bolt => {
    scene.remove(bolt.line);
    bolt.line.geometry.dispose();
    bolt.line.material.dispose();
    scene.remove(bolt.light);
  };

  const clearVisuals = () => {
    for (const bolt of lightningBolts) removeBolt(bolt);
    lightningBolts.length = 0;
    for (const ring of rings) {
      scene.remove(ring.mesh);
      ring.mesh.material.dispose();
    }
    rings.length = 0;
    for (const patch of bloomPatches) {
      scene.remove(patch.mesh);
      patch.mesh.material.dispose();
    }
    bloomPatches.length = 0;
  };

  const makeRing = (x, z, colour, maxRadius = 6.5, life = 1.25) => {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.055, 7, 48),
      new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, world.ground(x, z) + 0.16, z);
    scene.add(mesh);
    rings.push({ mesh, t: 0, life, maxRadius });
  };

  const lightning = () => {
    const angle = Math.random() * TAU, radius = 14 + Math.random() * 22;
    const x = walker.feet.x + Math.cos(angle) * radius;
    const z = walker.feet.z + Math.sin(angle) * radius;
    const floor = world.ground(x, z) + 0.35;
    const segments = 8, points = [];
    let px = x + rnd(2), pz = z + rnd(2);
    points.push(new THREE.Vector3(px, floor + 44, pz));
    for (let i = 1; i < segments; i++) {
      const f = i / segments;
      px = x + rnd(3.2 * (1 - f));
      pz = z + rnd(3.2 * (1 - f));
      points.push(new THREE.Vector3(px, floor + 44 * (1 - f), pz));
    }
    points.push(new THREE.Vector3(x, floor, z));
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: 0xa9e5ff, transparent: true, opacity: 0.98, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const line = new THREE.Line(geometry, material);
    line.frustumCulled = false;
    scene.add(line);
    const light = new THREE.PointLight(0x8ccfff, 42, 48, 2);
    light.position.set(x, floor + 1.5, z);
    scene.add(light);
    lightningBolts.push({ line, light, t: 0, life: 0.24 });
    flashPower = 1;

    fire.scorch(x, z, 1.15);
    fire.ignite(x, z, 1.7, 0.52);
    for (let i = 1; i < world.trees.length; i++) {
      const tree = world.trees[i];
      if (Math.hypot(tree.x - x, tree.z - z) < 2.2 + tree.r * 0.35) {
        fire.kindle(tree);
        world.treeChanged(tree);
      }
    }
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * TAU, speed = 1 + Math.random() * 5;
      fx.spawn({ kind: 1, x, y: floor + 0.4, z, vx: Math.cos(a) * speed, vy: 1 + Math.random() * 4, vz: Math.sin(a) * speed, life: 0.25 + Math.random() * 0.3, size: [0.045, 0.012], colour: [0.65, 0.84, 1], alpha: 0.95, drag: 0.5 });
    }
    const dx = walker.feet.x - x, dz = walker.feet.z - z, distance = Math.hypot(dx, dz);
    if (distance < 6.5) {
      const push = (1 - distance / 6.5) * 3.5;
      const inv = 1 / Math.max(distance, 0.001);
      walker.vel.x += dx * inv * push;
      walker.vel.z += dz * inv * push;
      walker.vel.y = Math.max(walker.vel.y, 1.4);
      walker.grounded = false;
    }
    onSound(new THREE.Vector3(x, floor, z), 0.65, 'lightning');
  };

  const beginBloom = () => {
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3 + Math.random() * 0.7;
      const radius = 7 + Math.random() * 8;
      const x = walker.feet.x + Math.cos(a) * radius;
      const z = walker.feet.z + Math.sin(a) * radius;
      world.mark(x, z, 7.5, 3, 0.9);
      fire.regrow(x, z, 7.5, 0.42);
      fire.quench(x, z, 4.5);
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.07, 8, 56),
        new THREE.MeshBasicMaterial({ color: 0x8dffb1, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, world.ground(x, z) + 0.22, z);
      scene.add(mesh);
      bloomPatches.push({ mesh, x, z, t: 0, phase: i * 1.9 });
    }
  };

  const begin = (type = chooseWorldEvent(previous)) => {
    if (active) return false;
    active = type;
    previous = type;
    elapsed = 0;
    pulseIn = 0.25;
    duration = type === 'storm' ? 18 : type === 'wind' ? 11 : type === 'quake' ? 8.5 : 13;
    if (type === 'storm') {
      lightningIn = 1.8 + Math.random() * 1.6;
      windX = Math.cos(Math.random() * TAU); windZ = Math.sin(Math.atan2(windX, Math.sqrt(Math.max(0, 1 - windX * windX))) + 1.1);
      onNotify(EVENT_COPY.storm);
      onSound(walker.feet, 0.55, 'storm-start');
    } else if (type === 'wind') {
      const a = Math.random() * TAU;
      windX = Math.cos(a); windZ = Math.sin(a);
      onNotify(EVENT_COPY.wind);
      onSound(walker.feet, 0.5, 'wind');
    } else if (type === 'quake') {
      quakePhase = 0;
      onNotify(EVENT_COPY.quake);
      onSound(walker.feet, 0.75, 'quake');
    } else if (type === 'bloom') {
      beginBloom();
      onNotify(EVENT_COPY.bloom);
      onSound(walker.feet, 0.5, 'bloom');
    }
    return true;
  };

  const finish = () => {
    const ended = active;
    active = null;
    elapsed = 0;
    pulseIn = 0;
    restoreAtmosphere();
    clearVisuals();
    nextIn = nextWorldEventDelay();
    if (ended) onNotify(ended === 'bloom' ? 'The Arcane Bloom settles. The meadow keeps its new growth.' : 'The event has passed. The meadow is quiet… for now.');
  };

  return {
    update(dt) {
      dt = Math.max(0, Number(dt) || 0);
      flashPower = Math.max(0, flashPower - dt * 5.8);
      if (!active) {
        if (enabled) {
          nextIn -= dt;
          if (nextIn <= 0) begin();
        }
      } else {
        elapsed += dt;
        const remaining = Math.max(0, duration - elapsed);
        const strength = Math.min(1, elapsed / 2.4, remaining / 2.1);
        if (active === 'storm') {
          setWeather(strength);
          setWind(windX, windZ, 1.05 + 0.25 * strength);
          const rate = 42 * dt, count = Math.floor(rate) + (Math.random() < rate % 1 ? 1 : 0);
          for (let i = 0; i < count; i++) {
            const a = Math.random() * TAU, radius = 12 + Math.random() * 32;
            const x = walker.feet.x + Math.cos(a) * radius, z = walker.feet.z + Math.sin(a) * radius;
            fx.spawn({ kind: 5, x, y: world.ground(x, z) + 12 + Math.random() * 13, z, vx: windX * 3, vy: -25 - Math.random() * 4, vz: windZ * 3, life: 0.45 + Math.random() * 0.2, size: [0.018, 0.018], colour: [0.55, 0.7, 0.92], alpha: 0.5, drag: 0.03 });
          }
          lightningIn -= dt;
          if (lightningIn <= 0) {
            lightning();
            lightningIn = 2.8 + Math.random() * 3.2;
          }
        } else if (active === 'wind') {
          setWeather(0);
          setWind(windX, windZ, 1.65);
          pulseIn -= dt;
          if (pulseIn <= 0) {
            pulseIn = 0.85 + Math.random() * 0.55;
            fire.fan(walker.feet.x + windX * 4, walker.feet.z + windZ * 4, windX, windZ, 18);
            walker.shove(windX * 0.9, windZ * 0.9);
            for (let i = 0; i < 30; i++) {
              const a = Math.random() * TAU, r = 3 + Math.random() * 18;
              fx.spawn({ kind: 4, x: walker.feet.x + Math.cos(a) * r, y: world.ground(walker.feet.x + Math.cos(a) * r, walker.feet.z + Math.sin(a) * r) + 0.2, z: walker.feet.z + Math.sin(a) * r, vx: windX * (5 + Math.random() * 5), vy: 1 + Math.random() * 3, vz: windZ * (5 + Math.random() * 5), life: 0.9 + Math.random(), size: [0.04, 0.09], colour: [0.58, 0.82, 0.39], grav: -3.5, drag: 0.4 });
            }
            for (let i = 1; i < world.trees.length; i++) {
              const tree = world.trees[i];
              if (Math.hypot(tree.x - walker.feet.x, tree.z - walker.feet.z) < 28) {
                tree.shake = Math.max(tree.shake ?? 0, 0.75);
                world.treeChanged(tree);
              }
            }
          }
        } else if (active === 'quake') {
          setWeather(0);
          quakePhase += dt;
          pulseIn -= dt;
          if (pulseIn <= 0) {
            pulseIn = 2.15 + Math.random() * 0.45;
            const a = Math.random() * TAU, r = 6 + Math.random() * 10;
            const x = walker.feet.x + Math.cos(a) * r, z = walker.feet.z + Math.sin(a) * r;
            makeRing(x, z, 0xffba67, 7.5, 1.45);
            const p = new THREE.Vector3(x, world.ground(x, z), z);
            ruin?.blast(p, 4.6, 0.3);
            for (let i = 0; i < 18; i++) {
              fx.spawn({ kind: 2, x: x + rnd(2.2), y: p.y + 0.18, z: z + rnd(2.2), vx: rnd(2), vy: 0.4 + Math.random() * 1.3, vz: rnd(2), life: 0.7 + Math.random() * 0.7, size: [0.3, 1.5], colour: [0.58, 0.48, 0.36], alpha: 0.34, drag: 1.0 });
            }
            const dx = walker.feet.x - x, dz = walker.feet.z - z, distance = Math.hypot(dx, dz);
            if (distance < 8) {
              const push = (1 - distance / 8) * 2.2, inv = 1 / Math.max(distance, 0.001);
              walker.vel.x += dx * inv * push;
              walker.vel.z += dz * inv * push;
              walker.vel.y = Math.max(walker.vel.y, 0.9);
            }
          }
        } else if (active === 'bloom') {
          setWeather(0);
          for (const patch of bloomPatches) {
            patch.t += dt;
            const pulse = 0.76 + Math.sin(elapsed * 3.1 + patch.phase) * 0.16;
            patch.mesh.scale.setScalar(pulse + 0.12 * Math.sin(elapsed * 1.7));
            patch.mesh.material.opacity = 0.42 + pulse * 0.4;
            if (Math.random() < dt * 12) {
              const a = Math.random() * TAU, r = Math.random() * 6.5;
              fx.spawn({ kind: 3, x: patch.x + Math.cos(a) * r, y: world.ground(patch.x + Math.cos(a) * r, patch.z + Math.sin(a) * r) + 0.25 + Math.random() * 1.5, z: patch.z + Math.sin(a) * r, vx: rnd(0.8), vy: 0.8 + Math.random() * 1.7, vz: rnd(0.8), life: 0.9 + Math.random(), size: [0.04, 0.02], colour: [0.62, 1, 0.73], alpha: 0.82 });
            }
          }
        }

        for (let i = rings.length - 1; i >= 0; i--) {
          const ring = rings[i];
          ring.t += dt;
          const u = clamp(ring.t / ring.life, 0, 1);
          ring.mesh.scale.setScalar(0.6 + u * ring.maxRadius);
          ring.mesh.material.opacity = (1 - u) * 0.85;
          if (u >= 1) {
            scene.remove(ring.mesh);
            ring.mesh.material.dispose();
            rings.splice(i, 1);
          }
        }

        if (elapsed >= duration) finish();
      }

      for (let i = lightningBolts.length - 1; i >= 0; i--) {
        const bolt = lightningBolts[i];
        bolt.t += dt;
        const u = clamp(1 - bolt.t / bolt.life, 0, 1);
        bolt.line.material.opacity = u;
        bolt.light.intensity = 42 * u;
        if (u <= 0) {
          removeBolt(bolt);
          lightningBolts.splice(i, 1);
        }
      }
    },
    toggle() {
      enabled = !enabled;
      if (!enabled && active) finish();
      if (enabled && !active) nextIn = 5 + Math.random() * 7;
      return enabled;
    },
    trigger() {
      if (active) { onNotify('A world event is already underway.'); return false; }
      return begin(chooseWorldEvent(previous));
    },
    reset() {
      active = null; elapsed = 0; duration = 0; pulseIn = 0; lightningIn = 0; flashPower = 0;
      restoreAtmosphere();
      clearVisuals();
      nextIn = 25 + Math.random() * 15;
    },
    get enabled() { return enabled; },
    get active() { return active; },
    get shake() {
      if (active !== 'quake') return flashPower * 0.75;
      return Math.max(flashPower * 0.75, (0.35 + 0.35 * Math.sin(quakePhase * 16)) * Math.max(0, 1 - elapsed / duration));
    },
    get white() { return flashPower * 0.32; },
    get name() { return active ? active.toUpperCase() : 'CALM'; },
  };
}
