// Lower the camera and turn toward the street frontage as we move in. Every
// projection (including taps and minimap corners) uses this same orbit.
const degree = Math.PI / 180;
export const yaw = 27 * degree;
export const pitch = 38 * degree;
const streetPitch = 23.25 * degree;
const streetYaw = -9 * degree;
export function viewPitch(scale) {
  const t = Math.min(1, Math.max(0, (scale - 2.55) / 2.65));
  return pitch + t * t * (3 - 2 * t) * (streetPitch - pitch);
}
export function viewYaw(angle) {
  return yaw + (streetYaw - yaw) * ((pitch - angle) / (pitch - streetPitch));
}
export function project(x, z, height = 0, angle = pitch) {
  const heading = viewYaw(angle), c = Math.cos(heading), s = Math.sin(heading);
  return { x: c * x - s * z, y: Math.sin(angle) * (s * x + c * z) - height * Math.cos(angle) };
}
export function ground(x, y, angle = pitch) {
  const heading = viewYaw(angle), c = Math.cos(heading), s = Math.sin(heading);
  const depth = y / Math.sin(angle);
  return { x: c * x + s * depth, y: -s * x + c * depth };
}
