// The street camera drops toward eye level as the player zooms in. All map
// taps, glides, labels, cutaways and minimap corners use the same projection.
export const yaw = (27 * Math.PI) / 180;
export const pitch = (38 * Math.PI) / 180;
const c = Math.cos(yaw), s = Math.sin(yaw);

export function viewPitch(scale) {
  const t = Math.min(1, Math.max(0, (scale - 2.8) / 4));
  return pitch - t * t * (3 - 2 * t) * (14 * Math.PI / 180);
}
export function project(x, z, height = 0, angle = pitch) {
  return { x: c * x - s * z, y: Math.sin(angle) * (s * x + c * z) - height * Math.cos(angle) };
}
export function ground(x, y, angle = pitch) {
  const depth = y / Math.sin(angle);
  return { x: c * x + s * depth, y: -s * x + c * depth };
}
