import * as THREE from 'three';
import { makeSkyfallPlan, SKYFALL_COOLDOWN } from './skyfall-plan.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

/**
 * A sandbox world event: a rift opens, marked meteor strikes rain down, and a giant meteor ends the storm.
 * The warning circles are deliberately visible before impact so the player can dodge.
 */
export function createSkyfall({ world, fire, fx, ruin, scene, walker, onNotify = () => {}, onSound = () => {} }) {
  const portal = new THREE.Group();
  const portalMaterial = [
    new THREE.MeshBasicMaterial({ color: 0x8b3dff, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ color: 0x54cfff, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ color: 0xff783a, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  ];
  const portalGeometry = new THREE.TorusGeometry(8.8, 0.16, 10, 72);
  const portalRings = portalMaterial.map((material, i) => {
    const ring = new THREE.Mesh(portalGeometry, material);
    ring.rotation.set(i * 0.35, i * 0.8, i * 0.6);
    portal.add(ring);
    return ring;
  });
  const riftFace = new THREE.Mesh(
    new THREE.CircleGeometry(8.65, 64),
    new THREE.MeshBasicMaterial({ color: 0x170d3c, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  riftFace.position.z = -0.08;
  portal.add(riftFace);
  const riftCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.2, 1),
    new THREE.MeshBasicMaterial({ color: 0xb77aff, wireframe: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }),
  );
  portal.add(riftCore);
  const portalLight = new THREE.PointLight(0x813cff, 32, 72, 2);
  portal.add(portalLight);
  portal.visible = false;
  scene.add(portal);

  const markerGeometry = new THREE.TorusGeometry(2.35, 0.075, 7, 38);
  const meteorGeometry = new THREE.IcosahedronGeometry(0.92, 1);
  const meteorMaterial = new THREE.MeshStandardMaterial({
    color: 0x332a2a, roughness: 0.72, metalness: 0.26,
    emissive: 0x9e2d08, emissiveIntensity: 2.1,
  });
  const meteorGlowGeometry = new THREE.SphereGeometry(1.12, 12, 10);
  const meteorGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xff6424, transparent: true, opacity: 0.24,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });

  let active = false, elapsed = 0, cooldown = 0, eventStrikes = [];
  const meteors = [];
  let shock = { centre: new THREE.Vector3(), radius: 0, power: 0, time: 1, duration: 0.8, scale: 1 };
  const rnd = (n) => (Math.random() - 0.5) * 2 * n;

  const makeMarker = (strike) => {
    const material = new THREE.MeshBasicMaterial({
      color: strike.final ? 0xffb24b : 0xff593e,
      transparent: true, opacity: 0, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const marker = new THREE.Mesh(markerGeometry, material);
    marker.rotation.x = Math.PI / 2;
    marker.position.set(strike.x, world.ground(strike.x, strike.z) + 0.14, strike.z);
    marker.scale.setScalar(strike.final ? 2.9 : 1);
    marker.visible = false;
    scene.add(marker);
    return marker;
  };

  const removeMarker = (strike) => {
    if (!strike.marker) return;
    scene.remove(strike.marker);
    strike.marker.material.dispose();
    strike.marker = null;
  };

  const removeMeteor = (meteor) => {
    scene.remove(meteor.mesh);
    if (meteor.glow) meteor.mesh.remove(meteor.glow);
  };

  const burst = (p, scale) => {
    const amount = scale > 2 ? 66 : 25;
    for (let i = 0; i < amount; i++) {
      const a = Math.random() * TAU, spread = (1.8 + Math.random() * 7) * scale;
      const pick = Math.random();
      if (pick < 0.56) {
        fx.spawn({ kind: 1, x: p.x + rnd(0.6 * scale), y: p.y + 0.6, z: p.z + rnd(0.6 * scale), vx: Math.cos(a) * spread, vy: 2 + Math.random() * 8 * scale, vz: Math.sin(a) * spread, life: 0.5 + Math.random() * 0.9, size: [0.045, 0.012], colour: [1, 0.52 + Math.random() * 0.25, 0.16], grav: -3, drag: 0.55 });
      } else if (pick < 0.84) {
        fx.spawn({ kind: 0, x: p.x + rnd(0.7 * scale), y: p.y + 0.35, z: p.z + rnd(0.7 * scale), vx: Math.cos(a) * spread * 0.22, vy: 1.2 + Math.random() * 4 * scale, vz: Math.sin(a) * spread * 0.22, life: 0.35 + Math.random() * 0.5, size: [0.18 * scale, 0.48 * scale], colour: [1, 1, 1], alpha: 0.94 });
      } else {
        fx.spawn({ kind: 2, x: p.x + rnd(1.5 * scale), y: p.y + 0.5, z: p.z + rnd(1.5 * scale), vx: rnd(2.2 * scale), vy: 1.5 + Math.random() * 2.4, vz: rnd(2.2 * scale), life: 1.4 + Math.random() * 1.7, size: [0.45 * scale, 2.3 * scale], colour: [0.16, 0.12, 0.15], alpha: 0.48, drag: 0.65, wind: 0.4 });
      }
    }
    fx.spawn({ kind: 6, x: p.x, y: p.y + 0.6, z: p.z, life: 0.32, size: [3 * scale, 9 * scale], colour: [1, 0.46, 0.18], alpha: 0.68 });
    fx.spawn({ kind: 6, x: p.x, y: p.y + 1.2, z: p.z, life: 1.0, size: [5 * scale, 14 * scale], colour: [0.85, 0.22, 0.08], alpha: 0.16 });
  };

  const impact = (strike) => {
    const { x, z, scale, final } = strike;
    const ground = world.ground(x, z), radius = final ? 7.2 : 2.5 + Math.random() * 0.65;
    const p = new THREE.Vector3(x, ground, z);
    fire.scorch(x, z, radius);
    fire.ignite(x, z, radius * 1.25, final ? 0.95 : 0.68);
    for (let i = 1; i < world.trees.length; i++) {
      const tree = world.trees[i];
      if (Math.hypot(tree.x - x, tree.z - z) < radius + tree.r * 0.7) {
        fire.kindle(tree);
        tree.shake = Math.max(tree.shake ?? 0, 1);
        world.treeChanged(tree);
      }
    }
    // Only the final titan strike hits the building physics; ordinary impacts leave scorched terrain and fire.
    if (final) ruin?.blast(p, 15.5, 1.65);
    burst(p, scale);

    const dx = walker.feet.x - x, dz = walker.feet.z - z, distance = Math.hypot(dx, dz);
    const danger = final ? 19 : 7.2;
    if (distance < danger) {
      const nx = distance > 0.001 ? dx / distance : Math.sin(Math.random() * TAU);
      const nz = distance > 0.001 ? dz / distance : Math.cos(Math.random() * TAU);
      const force = (final ? 12 : 4.8) * (1 - distance / danger);
      walker.shove(nx * force * 0.34, nz * force * 0.34);
      walker.vel.x += nx * force;
      walker.vel.z += nz * force;
      walker.vel.y = Math.max(walker.vel.y, final ? 5.2 : 1.8);
      walker.grounded = false;
      walker.hang = false;
    }

    shock = { centre: p.clone().setY(ground + 1.1), radius: final ? 22 : 8.5, power: final ? 1 : 0.58, time: 0, duration: final ? 1.0 : 0.62, scale };
    onSound(p, final);
    if (final) onNotify('TITAN IMPACT! The rift has closed. Look at what it did to the meadow.');
  };

  const launch = (strike) => {
    const floor = world.ground(strike.x, strike.z);
    const offsetX = rnd(strike.final ? 6.5 : 4.0), offsetZ = rnd(strike.final ? 6.5 : 4.0);
    const startY = floor + (strike.final ? 52 : 34 + Math.random() * 8);
    const mesh = new THREE.Mesh(meteorGeometry, meteorMaterial);
    mesh.scale.setScalar(strike.final ? 2.9 : 0.95 + Math.random() * 0.25);
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    const glow = new THREE.Mesh(meteorGlowGeometry, meteorGlowMaterial);
    glow.scale.setScalar(strike.final ? 2.4 : 1.05);
    mesh.add(glow);
    scene.add(mesh);
    const meteor = { mesh, startX: strike.x + offsetX, startZ: strike.z + offsetZ, startY, floor, t: 0, duration: strike.duration, trail: 0, strike };
    mesh.position.set(meteor.startX, startY, meteor.startZ);
    strike.meteor = meteor;
    meteors.push(meteor);
  };

  const finish = () => {
    active = false;
    portal.visible = false;
    for (const strike of eventStrikes) {
      removeMarker(strike);
      if (strike.meteor) {
        const at = meteors.indexOf(strike.meteor);
        if (at >= 0) meteors.splice(at, 1);
        removeMeteor(strike.meteor);
      }
    }
    eventStrikes = [];
    onNotify('SKYFALL SURVIVED. The craters and scorched ground remain.');
  };

  return {
    trigger(feet, yaw) {
      if (active) { onNotify('The rift is already open. Survive the meteor storm!'); return false; }
      if (cooldown > 0) { onNotify('The rift is recharging: ' + Math.ceil(cooldown) + ' seconds.'); return false; }
      const dx = Math.sin(yaw), dz = Math.cos(yaw);
      const centre = { x: feet.x + dx * 24, z: feet.z + dz * 24 };
      const ground = world.ground(centre.x, centre.z);
      portal.position.set(centre.x, ground + 43, centre.z);
      portal.rotation.set(0.12, -yaw, 0.06);
      portal.visible = true;
      elapsed = 0;
      eventStrikes = makeSkyfallPlan(centre).map((strike) => ({ ...strike, marker: null, meteor: null }));
      for (const strike of eventStrikes) strike.marker = makeMarker(strike);
      active = true;
      cooldown = SKYFALL_COOLDOWN;
      onNotify('RIFT OPENED! Nine meteors are inbound. Keep moving!');
      onSound(new THREE.Vector3(centre.x, ground + 32, centre.z), false, true);
      return true;
    },
    update(dt) {
      if (cooldown > 0) cooldown = Math.max(0, cooldown - Math.max(0, dt));
      if (shock.time < shock.duration) shock.time += Math.max(0, dt);
      if (!active || dt <= 0) return;

      elapsed += dt;
      portal.rotation.y -= dt * 0.28;
      portal.rotation.z = 0.08 + Math.sin(elapsed * 1.8) * 0.09;
      portalRings[0].rotation.x += dt * 0.34;
      portalRings[1].rotation.y -= dt * 0.5;
      portalRings[2].rotation.z += dt * 0.72;
      riftCore.rotation.set(elapsed * 0.45, elapsed * -0.7, elapsed * 0.32);

      for (const strike of eventStrikes) {
        const warningAt = strike.launchAt - 1.15;
        if (!strike.done && elapsed >= warningAt && !strike.meteor) {
          strike.marker.visible = true;
          const warning = clamp((elapsed - warningAt) / 1.15, 0, 1);
          const pulse = 0.84 + Math.sin(elapsed * 13 + strike.x) * 0.11;
          strike.marker.material.opacity = 0.2 + warning * 0.74;
          strike.marker.scale.setScalar((strike.final ? 2.9 : 1) * pulse);
        }
        if (!strike.done && !strike.meteor && elapsed >= strike.launchAt) {
          removeMarker(strike);
          launch(strike);
          if (strike.final) onNotify('TITAN METEOR! FINAL IMPACT — DODGE THE CENTRE!');
        }
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const meteor = meteors[i], strike = meteor.strike;
        meteor.t += dt;
        const u = clamp(meteor.t / meteor.duration, 0, 1);
        const eased = u * u;
        meteor.mesh.position.set(
          THREE.MathUtils.lerp(meteor.startX, strike.x, eased),
          meteor.floor + 0.9 + (meteor.startY - meteor.floor - 0.9) * Math.pow(1 - eased, 1.2),
          THREE.MathUtils.lerp(meteor.startZ, strike.z, eased),
        );
        meteor.mesh.rotation.x += dt * (strike.final ? 3.2 : 5.4);
        meteor.mesh.rotation.y += dt * (strike.final ? 2.1 : 4.1);
        meteor.trail -= dt;
        if (meteor.trail <= 0) {
          meteor.trail = 0.045;
          const p = meteor.mesh.position;
          for (let q = 0; q < (strike.final ? 5 : 2); q++) {
            fx.spawn({ kind: 1, x: p.x + rnd(0.6), y: p.y + rnd(0.6), z: p.z + rnd(0.6), vx: rnd(1.5), vy: -2 - Math.random() * 3, vz: rnd(1.5), life: 0.3 + Math.random() * 0.25, size: [0.05, 0.012], colour: [1, 0.45 + Math.random() * 0.3, 0.12], grav: -0.4, drag: 0.4 });
          }
        }
        if (u >= 1) {
          impact(strike);
          removeMeteor(meteor);
          meteors.splice(i, 1);
          strike.meteor = null;
          strike.done = true;
        }
      }

      const lastStrike = eventStrikes[eventStrikes.length - 1];
      if (lastStrike && elapsed > lastStrike.launchAt + lastStrike.duration + 1.6 && meteors.length === 0) finish();
    },
    reset() {
      active = false; elapsed = 0; cooldown = 0;
      for (const strike of eventStrikes) removeMarker(strike);
      for (const meteor of meteors) removeMeteor(meteor);
      meteors.length = 0; eventStrikes = []; portal.visible = false;
      shock = { centre: new THREE.Vector3(), radius: 0, power: 0, time: 1, duration: 0.8, scale: 1 };
    },
    get active() { return active; },
    get cooldown() { return cooldown; },
    get shake() { const u = clamp(1 - shock.time / shock.duration, 0, 1); return shock.power * u * u; },
    get white() { const u = clamp(1 - shock.time / shock.duration, 0, 1); return shock.power * u * 0.24; },
    get shockP() { const u = clamp(1 - shock.time / shock.duration, 0, 1); return shock.power * u * 0.82; },
    get shockR() { const u = clamp(1 - shock.time / shock.duration, 0, 1); return shock.radius * (1.7 - u * 0.7); },
    get centre() { return shock.centre; },
  };
}
