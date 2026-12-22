// Simulation coordinates are X (east) and Y (south). In the scene, south is +Z.
export const yaw = (27 * Math.PI) / 180;
export const pitch = (38 * Math.PI) / 180;
const c = Math.cos(yaw),
  s = Math.sin(yaw),
  tilt = Math.sin(pitch);

export function project(x, z, height = 0) {
  return { x: c * x - s * z, y: tilt * (s * x + c * z) - height * Math.cos(pitch) };
}
export function ground(x, y) {
  return { x: c * x + (s * y) / tilt, y: -s * x + (c * y) / tilt };
}
