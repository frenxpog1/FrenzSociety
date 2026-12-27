// Utility functions
export function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function formatHour(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function relationshipKey(idA, idB) {
  return [idA, idB].sort().join("|");
}

// In-game minutes and clockwise hand angles, shared by both views and the HUD.
export function stationTime({hour, hourProgress = 0}) {
  const tau = 2 * Math.PI;
  const minute = Math.max(0, Math.min(59, Math.floor(hourProgress * 60 / 28000)));
  const label = String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
  return {label, shortHand: (hour % 12 + minute / 60) * tau / 12, longHand: minute * tau / 60};
}

export function residentSeed(text) {
  let n = 2166136261;
  for (const c of String(text)) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0;
  return n;
}
