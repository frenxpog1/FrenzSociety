// Local forward is +Z. The vehicle and its occupants use the same transform.
// Every vehicle is drawn from a resident's current trip, including the loop bus.
import { yaw } from "./projection.js";
import { BUS_STOPS } from "../transit.js";

const tires = "#263239", steel = "#a6b8b9", glass = "#6795a0", trim = "#fff1cf";
const leather = "#845137", teal = "#147e7a", gold = "#f7b747", cherry = "#bc4538";
const paints = ["#d75540", "#478882", "#edb245", "#f0e8cd", "#698cae", "#8d3a35", "#699d84", "#374962"];
export const turns = { north: Math.PI, south: 0, east: Math.PI / 2, west: -Math.PI / 2 };

export function busStops(k, visible) {
  for (const { curb, facing } of BUS_STOPS) {
    if (!visible(curb.x, curb.y, 38)) continue;
    const turn = turns[facing];
    k.at(curb.x, 1.15, curb.y, turn);
    k.box(7, .2, 0, 2.2, .45, 48, gold);
    for (let i = -2; i <= 2; i++) k.box(4.5, .22, i * 9, 2.7, .45, 1.5, trim);
    // Route pole with a little enamel bus on the sign.
    const x = curb.x + 7 * Math.cos(turn) + 14 * Math.sin(turn);
    const z = curb.y - 7 * Math.sin(turn) + 14 * Math.cos(turn);
    k.at(x, 1.3, z, yaw);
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

export function bicycle(k, color, phase) {
  k.shade(0, 0, 6, 14, .4, .62);
  for (const end of [-5.7, 5.7]) {
    // Open rims. The tire is rotationally symmetric, only its spokes turn.
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * i / 7, b = Math.PI * (i + 1) / 7;
      k.beam(0, 3.8 + Math.sin(a) * 3.5, end + Math.cos(a) * 3.5,
        0, 3.8 + Math.sin(b) * 3.5, end + Math.cos(b) * 3.5, .66, tires);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 4 + phase * 3;
      const y = Math.cos(a) * 3.35, z = Math.sin(a) * 3.35;
      k.beam(0, 3.8 - y, end - z, 0, 3.8 + y, end + z, .24, steel);
    }
    k.cylinder(0, 3.8, end, .69, .69, 1.5, steel, 8, 0, 0, Math.PI / 2);
  }
  k.beam(0, 3.8, -5.7, 0, 4.4, 0, .7, color);
  k.beam(0, 3.8, -5.7, 0, 8.3, -.35, .7, color);
  k.beam(0, 4.4, 0, 0, 9.6, -.35, .88, color);
  k.beam(0, 4.4, 0, 0, 9.3, 4.9, .9, color);
  k.beam(0, 8, -.3, 0, 8.5, 4.9, .79, color);
  k.beam(0, 3.8, 5.7, 0, 13, 4.55, .79, color);
  k.box(0, 13, 4.55, 7, .63, .64, steel);
  k.box(0, 9.6, -.25, 2.9, 1.1, 3.5, leather);
  k.cylinder(0, 4.4, 0, 1.5, 1.5, 1.1, steel, 10, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    const y = 4.4 + s * Math.cos(phase) * 1.7, z = s * Math.sin(phase) * 1.7;
    k.beam(s, 4.4, 0, s, y, z, .52, tires);
    k.box(1.64 * s, y, z, 1.8, .47, 1.5, tires);
  }
  k.box(0, 9.8, 7, 5.4, 3.2, 3.7, "#bf854b");
  k.box(0, 11.2, 7, 5.8, .7, 4.2, "#e5b976");
  k.box(0, 11.6, 7, 4.7, .2, 3.2, leather);
  k.glass(0, 9.6, 9, 1.6, 1.5, .5, "#fff9cd");
}

function wheels(k, side, track, end, radius, phase) {
  const x = track * side, pi = Math.PI;
  k.cylinder(x, radius, end, radius, radius, 2.65, tires, 14, 0, 0, pi / 2);
  k.cylinder(x + side * 1.35, radius, end, radius * .63, radius * .63, .28, steel, 14, 0, 0, pi / 2);
  k.cylinder(x + side * 1.53, radius, end, radius * .31, radius * .31, .28, tires, 8, 0, 0, pi / 2);
  for (let i = 0; i < 3; i++) {
    const a = phase + 2 * pi * i / 3;
    k.box(x + side * 1.55, radius + Math.cos(a) * radius * .46, end + Math.sin(a) * radius * .46,
      .28, .66, .66, tires);
  }
}

function seat(k, x, y, z) {
  k.box(x, y - .7, z, 7.5, 1.4, 7, leather);
  k.box(x, y + 2.6, z - 3.3, 7.5, 6.3, 1.3, leather, 0, -.08);
  k.box(x, y + 5.8, z - 3.6, 7.4, .8, 1.4, "#c18453");
}

function controls(k, x, y, z) {
  k.beam(x, y - 2, z + 7, x, y, z, .8, tires);
  k.cylinder(x, y, z, 2.7, 2.7, .61, tires, 12, 0, 1.03);
  k.cylinder(x, y + .25, z - .37, 1.05, 1.05, .5, steel, 8, 0, 1.03);
}

function roadster(k, paint, phase) {
  k.shade(0, 0, 15, 27, .42, .28);
  k.box(0, 3, 0, 17.8, 2.5, 37, paint);
  k.box(0, 4.45, 0, 15.5, .8, 21, tires);
  k.box(0, 6, 13.5, 18.3, 4.1, 10.3, paint);
  k.box(0, 6, -14, 18.3, 4.1, 9.4, paint);
  k.box(0, 6.7, -7.3, 17, 3.9, 5.6, tires);
  k.box(0, 9.1, -7.3, 15.5, 1.2, 5, trim);
  k.box(0, 7.6, 7.7, 17.4, 4.4, 2.6, tires);
  k.box(0, 9.2, 7.8, 16.8, 2.6, .75, glass, 0, -.32);
  k.box(0, 14.1, 6.7, 18.2, 1, .9, steel);
  k.box(0, 5.1, 18.8, 8.6, 2.6, .7, tires);
  for (const y of [4.4, 5.4]) k.box(0, y, 19.2, 8, .32, .3, steel);
  k.box(0, 4.4, -18.8, 5, 1.6, .45, trim);
  for (const s of [-1, 1]) {
    seat(k, s * 4.1, 6.95, 0);
    k.box(s * 8.6, 6.1, 0, 1.45, 4.3, 20, paint);
    k.box(s * 8.7, 8.35, -.7, 1.6, .7, 18.5, trim);
    k.box(s * 9.4, 7.1, -2, .6, .6, 2.5, steel);
    k.beam(s * 8.5, 8.5, 8.5, s * 8.5, 14.1, 6.7, .94, steel);
    k.box(s * 9.9, 9, 6.1, 2.7, 1.5, 1.75, paint);
    k.box(0, 2.9, s * 18.45, 17, 1.6, 1.4, steel);
    k.glass(s * 6.6, 5.6, 18.9, 3.5, 2.4, .87, "#ffefbd");
    k.box(s * 6.6, 5.6, -18.9, 3.5, 2.3, .75, "#c12f31");
    for (const z of [-11.5, 11.5]) wheels(k, s, 8.5, z, 3.45, phase);
  }
  controls(k, 4.1, 10.7, 4.15);
}

function bus(k, stopped, phase) {
  // A heritage open-top shuttle. The sun visors leave all eight seats visible.
  k.shade(0, 0, 20, 44, .42, .28);
  k.box(0, 4.6, 0, 22, 5, 62, teal);
  k.box(0, 7.2, 0, 21.6, .8, 60, "#b08050");
  k.box(0, 10, -27.4, 20.8, 6, 5, leather);
  k.box(0, 17, -29.8, 21.8, 13, 2, trim);
  k.box(0, 17, -30.9, 18, 8, 1, glass);
  k.box(0, 24, -26.4, 23.7, 2.1, 10, teal);
  k.box(0, 24, 27.5, 23.7, 2.1, 8.3, teal);
  k.box(0, 21.5, 30, 21, 3.5, 2, gold);
  k.box(0, 21.4, 31.1, 13, 3.4, .6, tires);
  for (let i = -2; i <= 2; i++) k.glass(i * 2.3, 21.4, 31.5, 1.2, 1.6, .4, "#ffbd59");
  k.beam(0, 11, 30, 0, 21.6, 29.8, .85, trim);
  k.box(0, 11.7, 30.3, 21, 2.5, 1.4, glass);
  k.box(0, 8.8, 29.2, 22, 5, 3.7, teal);
  k.box(0, 6.8, 31.2, 10.4, 2.8, .9, tires);
  for (const y of [6.1, 7.4]) k.box(0, y, 31.8, 9.8, .42, .35, steel);
  for (const s of [-1, 1]) {
    k.box(10.4 * s, 9.1, -7.5, 1.4, 7, 46, teal);
    k.box(10.4 * s, 12.7, -7.5, 1.5, 2.1, 46, trim);
    k.box(11.2 * s, 8.2, -7.5, .44, 1.2, 46, gold);
    for (const z of [-27, -15, -5, 5, 15, 29]) k.box(s * 10.4, 17.4, z, 1.2, 12, 1.25, trim);
    k.box(s * 10.7, 23.2, 0, 1.8, 2, 62, teal);
    k.box(s * 10.8, 22, 0, 1.55, .91, 62, gold);
    k.box(s * 11.9, 17, 27, 2.8, 4, 1.3, tires);
    for (let row = 0; row < 4; row++) seat(k, s * 5.25, 9.4, 9 - row * 10);
    for (const z of [-20, 20]) wheels(k, s, 10.1, z, 4.55, phase);
    k.box(0, 3.7, 31 * s, 21.5, 2, 1.7, trim);
    k.glass(s * 7.85, 7.2, 31.2, 3.5, 3.2, .9, "#ffe7ad");
    k.box(s * 7.85, 7.2, -31.2, 3.5, 3.2, .9, stopped ? "#ff5442" : "#bd3535");
  }
  k.box(10.4, 9.1, 22.7, 1.4, 7, 14, teal);
  k.box(10.4, 12.7, 22.7, 1.5, 2.1, 14, trim);
  if (stopped) k.box(-12, 4.4, 22, 5.3, .9, 12, gold);
  else k.box(-10.4, 9.1, 22.7, 1.4, 7, 13, gold);
  seat(k, 5.25, 9.4, 20);
  controls(k, 5.25, 13.2, 24);
}

// Return seat centers for both drawing and picking. They intentionally do not
// replace the shared trip coordinates used by the simulation and camera.
export function drawVehicle(k, m, x, z, appearance) {
  const angle = turns[m.facing] ?? 0, sin = Math.sin(angle), cos = Math.cos(angle);
  const bike = m.vehicle === "bike", shuttle = m.vehicle === "bus";
  const color = paints[appearance.seed % paints.length];
  k.at(x, .54, z, angle, bike ? appearance.scale : 1);
  const phase = (x * sin + z * cos) / (shuttle ? 4.55 : 3.45);
  if (bike) bicycle(k, color, m.gaitPhase || 0);
  else if (shuttle) bus(k, Number.isInteger(m.busStop), phase);
  else roadster(k, color, phase);
  return (index = -1) => {
    // Fill the middle row first. From the town camera the front corner
    // otherwise hides a lone passenger behind the driver at two stops.
    if (shuttle && index >= 0) index = [2,5,0,3,4,1,6,7][index] ?? index;
    const across = bike ? 0 : shuttle ? (index % 2 === 0 ? -5.25 : 5.25) : 4.1;
    const along = shuttle ? (index < 0 ? 20 : 9 - 10 * Math.floor(index / 2)) : 0;
    return { x: x + across * cos + along * sin, z: z - across * sin + along * cos, angle,
      rideHeight: bike ? 2.5 : shuttle ? 5.8 : 3.3 };
  };
}
