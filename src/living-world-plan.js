export const LIVING_WORLD_EVENTS = Object.freeze(['storm', 'wind', 'quake', 'bloom']);

export function chooseWorldEvent(previous = null, random = Math.random) {
  const choices = LIVING_WORLD_EVENTS.filter((event) => event !== previous);
  const value = Number(random());
  const index = Math.min(choices.length - 1, Math.max(0, Math.floor((Number.isFinite(value) ? value : 0) * choices.length)));
  return choices[index] ?? LIVING_WORLD_EVENTS[0];
}

export function nextWorldEventDelay(random = Math.random) {
  const value = Number(random());
  const fraction = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  return 24 + fraction * 22;
}
