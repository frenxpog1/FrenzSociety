// Local forward is +Z. The vehicle and its occupants use the same transform.
// Every vehicle is drawn from a resident's current trip, including the loop bus.
import { yaw } from "./projection.js";
import { BUS_STOPS } from "../transit.js";
import { drawJeepney } from "./jeepney.js";
import { bicycle, paints, patrolCar, roadster } from "./cars.js";
export { bicycle };

const tires = "#263239", steel = "#a6b8b9", glass = "#6795a0", trim = "#fff1cf";
const leather = "#845137", teal = "#147e7a", gold = "#f7b747", cherry = "#bc4538";
export const turns = { north: Math.PI, south: 0, east: Math.PI / 2, west: -Math.PI / 2 };

export function busStops(k, visible) {
  for (const { curb, facing, side } of BUS_STOPS) {
    if (!visible(curb.x, curb.y, 38)) continue;
    const turn = turns[facing];
    k.at(curb.x, 1.15, curb.y, turn);
    k.box(7, .2, 0, 2.2, .45, 48, gold);
    for (let i = -2; i <= 2; i++) k.box(4.5, .22, i * 9, 2.7, .45, 1.5, trim);
    // Route pole with a little enamel bus on the sign.
    const x = curb.x + 7 * Math.cos(turn) + 14 * Math.sin(turn);
    const z = curb.y - 7 * Math.sin(turn) + 14 * Math.cos(turn);
    k.at(x, 1.3, z, side === "north" ? .02 : yaw);
    if (side === "north") {
      // Park Street has a slim, folded enamel flag above a paper timetable.
      const navy = "#214a76";
      k.cylinder(0, 1, 0, .76, 1.22, 2, tires, 8);
      k.cylinder(0, 14, 0, .33, .33, 28, steel, 8);
      k.box(0, 25, .33, 5.4, 6.9, .46, steel);
      k.box(0, 25, .6, 5, 6.5, .14, navy);
      k.box(0, 25.5, .7, 3.65, 3.9, .13, trim);
      k.box(0, 25.75, .8, 3, 1.47, .1, navy);
      for (const s of [-1, 1]) {
        k.box(s * 1.21, 23.3, .72, .67, .74, .14, trim);
        k.box(s * 1.21, 24.2, .8, .47, .42, .13, cherry);
      }
      k.box(0, 14.6, .4, 3.74, 6.55, .54, tires);
      k.box(0, 14.6, .74, 3.35, 6.12, .15, trim);
      k.box(0, 17.1, .84, 3.1, .65, .08, cherry);
      for (let i = 0; i < 6; i++) k.box(0, 16.1 - i * .71, .84, 2.45, .15, .08, navy);
      continue;
    }
    k.cylinder(0, 1.6, 0, 1.6, 2.1, 3.2, teal);
    k.cylinder(0, 13, 0, .72, .72, 26, tires, 8);
    k.cylinder(0, 25, 0, 7, 7, 1.4, gold, 16, 0, Math.PI / 2);
    k.cylinder(0, 25, .8, 5.9, 5.9, .6, teal, 16, 0, Math.PI / 2);
    k.box(0, 25.5, 1.2, 7.5, 6.5, .4, trim);
    k.box(0, 26.1, 1.5, 5.9, 2.6, .4, teal);
    for (const s of [-1, 1]) {
      k.box(s * 2.4, 22, 1.5, 1.5, 1.7, .4, trim);
      k.box(s * 2.4, 23.4, 1.6, 1, .8, .4, cherry);
    }
  }
}

// The driver sits in front and an arrested passenger behind the partition.
const patrolSeats = [{ x:4.4, z:4.8 }, { x:-4.4, z:-5.2 }];

// The jeepney uses the existing bus route and boarding rules. Its nose ends
// at +32, the same stop-line clearance used by the crossing logic. The body is
// modeled in jeepney.js around these seats.
const driverZ = 12.8, benchX = 6.8, benchZ = -9.5;
const seatOffsets = [4.5, -4.5, 13.5, -13.5]; // Fill the middle first.

// Return seat centers for both drawing and picking. They intentionally do not
// replace the shared trip coordinates used by the simulation and camera.
export function drawVehicle(k, m, x, z, appearance) {
  const angle = m.vehicle === "police" && Number.isFinite(m.angle) ? m.angle : turns[m.facing] ?? 0;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  const bike = m.vehicle === "bike", shuttle = m.vehicle === "bus";
  k.at(x, .54, z, angle, bike ? appearance.scale : 1);
  const phase = (x * sin + z * cos) / (shuttle ? 4.55 : 3.45);
  if (m.vehicle === "police") {
    // The car can yaw through a corner. Roll its wheels by distance traveled
    // to avoid a jump when the forward axis changes.
    patrolCar(k,m,Number.isFinite(m.distance) ? m.distance/3.45 : phase);
    return (index=-1) => {
      const {x:across,z:along}=patrolSeats[index<0 ? 0 : 1];
      return {x:x+across*cos+along*sin,z:z-across*sin+along*cos,angle,rideHeight:3.3};
    };
  }
  const color = paints[appearance.seed % paints.length];
  if (bike) bicycle(k, color, m.gaitPhase || 0);
  else if (shuttle) drawJeepney(k, Number.isInteger(m.busStop), phase);
  else roadster(k, appearance.seed, phase);
  return (index = -1) => {
    // Seat each arrival at the same transform used by rendering and picks.
    const rider = shuttle && index >= 0;
    const side = index % 2 === 0 ? -1 : 1;
    const across = bike ? 0 : rider ? side*benchX : shuttle ? 5.25 : 4.1;
    const along = rider ? benchZ + seatOffsets[Math.floor(index/2)] : shuttle ? driverZ : 0;
    return { x: x + across * cos + along * sin, z: z - across * sin + along * cos,
      angle: rider ? angle-side*Math.PI/2 : angle,
      rideHeight: bike ? 2.5 : shuttle ? 5.8 : 3.3 };
  };
}
