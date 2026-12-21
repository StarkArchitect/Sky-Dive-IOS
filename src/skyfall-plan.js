export const SKYFALL_METEORS = 9;
export const SKYFALL_COOLDOWN = 26;

export function makeSkyfallPlan(center, random = Math.random) {
  if (!center || !Number.isFinite(center.x) || !Number.isFinite(center.z)) return [];
  const strikes = [];
  for (let i = 0; i < SKYFALL_METEORS; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 4 + Math.sqrt(random()) * 13;
    strikes.push({
      x: center.x + Math.cos(angle) * radius,
      z: center.z + Math.sin(angle) * radius,
      launchAt: 0.9 + i * 0.55 + random() * 0.12,
      duration: 0.92 + random() * 0.2,
      scale: 1,
      final: false,
    });
  }
  const last = strikes[strikes.length - 1];
  strikes.push({
    x: center.x,
    z: center.z,
    launchAt: last.launchAt + 1.05,
    duration: 1.65,
    scale: 2.7,
    final: true,
  });
  return strikes;
}
