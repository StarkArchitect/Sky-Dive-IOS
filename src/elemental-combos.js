// A recent elemental spell can be carried into the next Wind cast when its patch lies in the gust's path.
export const ELEMENTAL_COMBO_WINDOW = 7;

export function rememberElement(key, x, z, now, windowSeconds = ELEMENTAL_COMBO_WINDOW) {
  if (key !== 'fire' && key !== 'frost') return null;
  if (![x, z, now, windowSeconds].every(Number.isFinite) || windowSeconds <= 0) return null;
  return { key, x, z, expiresAt: now + windowSeconds };
}

/**
 * Returns the elemental reaction when a recent Fire or Frost patch is in front of a Wind cast.
 * start/direction describe the horizontal gust path; distance is its reach in metres.
 */
export function findWindCombo(recent, now, start, direction, distance, corridor) {
  if (!recent || !Number.isFinite(now) || now > recent.expiresAt) return null;
  if (recent.key !== 'fire' && recent.key !== 'frost') return null;
  if (![start?.x, start?.z, direction?.x, direction?.z, distance, corridor].every(Number.isFinite)) return null;

  const magnitude = Math.hypot(direction.x, direction.z);
  if (magnitude < 1e-6 || distance <= 0 || corridor < 0) return null;
  const dx = recent.x - start.x, dz = recent.z - start.z;
  const along = (dx * direction.x + dz * direction.z) / magnitude;
  const across = Math.abs(dx * direction.z - dz * direction.x) / magnitude;
  if (along < 0 || along > distance || across > corridor) return null;

  return recent.key === 'fire' ? 'firestorm' : 'blizzard';
}
