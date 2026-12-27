// Small motion that keeps the town breathing. It shares the activity clock,
// so it freezes with the simulation, and draws only what the camera can see.
import { chimneyOf } from "./buildings.js";
import { cafe } from "../spaces.js";

const TAU = Math.PI * 2, sides = [-1, 1], quarter = Math.PI / 2;
const wrap = n => n - Math.floor(n);
const hash = (a, b = 0) => wrap(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const fade = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

// Ducks paddle in bursts, tip their heads to feed and leave a widening wake.
export function waterfowl(k, pond, time) {
  const reach = pond.mill ? 17 : 24, shift = pond.mill ? -13 : 0;
  for (let i = 0; i < 3; i++) {
    const phase = pond.x + time * .22 + .5 * Math.sin(time * .31) - i * .62;
    const dx = reach * Math.sin(phase), dz = 14 * Math.cos(phase);
    const x = pond.x + shift + dx, z = pond.z + dz + i * 2;
    const heading = Math.atan2(reach * Math.cos(phase), -14 * Math.sin(phase));
    const size = i ? .62 : 1, bob = .16 * Math.sin(time * 2.6 + i), stroke = Math.sin(time * 5 + i * 2);
    const feed = fade(Math.sin(time * .37 + i * 2.1 + pond.z), .72, .95);
    k.at(x, 1.06, z, heading, size);
    // The wake is two broken lines that spread and settle behind the tail.
    for (const s of sides) for (let j = 0; j < 4; j++) {
      const a = 4 + j * 3, w = 1 - j * .22, sway = .25 * Math.sin(time * 4 - j);
      k.beam(s * (1.2 + a * .27 + sway), .08, -a, s * (1.2 + (a + 2.1) * .27 + sway), .08, -a - 2.1, .2 * w, "#a9d8d0");
    }
    k.joint(0, 1.7 + bob, 0, 0, .3 * feed, .05 * stroke);
    const down = i ? "#dfb458" : "#ece7d8", back = i ? "#c99a45" : "#a49c8a";
    k.ball(0, 0, 0, 2.5, 2, 4.1, down);
    k.ball(0, .75, -.5, 2.2, 1.5, 3.5, back);
    for (const s of sides) k.ball(s * 1.95, .5, -.5, .75, 1.35, 3, i ? "#d5a64d" : "#8a8372");
    k.beam(0, .6, -3.4, 0, 1.9, -5.1, 1.1, i ? "#d5a64d" : "#4a4a45");
    k.beam(0, .7, 2.4, 0, 3.2 - 3.2 * feed, 3.1 + 1.2 * feed, 1.35, i ? "#e6bd62" : "#33604f");
    k.joint(0, 3.6 - 3.9 * feed, 3.3 + 1.5 * feed, .25 * Math.sin(time * .9 + i) * (1 - feed), 1.1 * feed);
    k.ball(0, 0, 0, 1.45, 1.4, 1.6, i ? "#e6bd62" : "#2f6350");
    k.box(0, -.3, 1.9, 1.25, .4, 1.7, "#cf8f35");
    for (const s of sides) k.ball(s * 1.12, .35, .75, .24, .26, .24, "#17191a");
    k.endJoint();
    if (!i) k.cylinder(0, 1.7 - 1.2 * feed, 2.8, .98, .98, .35, "#f1efe6", 10);
    k.endJoint();
  }
  k.resetOrigin();
}

function bird(k, wing, color) {
  k.ball(0, 0, 0, .62, .55, 1.5, color);
  k.ball(0, .25, 1.35, .45, .45, .5, color);
  k.box(0, .18, 1.95, .16, .16, .5, "#c98f3c");
  k.box(0, 0, -1.7, .9, .12, 1.3, color);
  for (const s of sides) {
    // Inner and outer wing bend at the wrist, the tip trails the stroke.
    k.joint(s * .45, .2, 0, 0, 0, s * wing);
    k.box(s * 1.2, 0, 0, 2.3, .14, 1.35, color);
    k.joint(s * 2.3, 0, 0, 0, 0, s * wing * .65);
    k.box(s * 1.1, 0, -.25, 2.2, .1, .9, "#5a5d5e");
    k.endJoint();
    k.endJoint();
  }
}

// A flock wheels over the rooftops: a few beats, then a glide.
function flock(k, time, visible) {
  const a = time * .115, cx = 1120 + 250 * Math.sin(time * .021), cz = 760 + 150 * Math.cos(time * .017);
  for (let i = 0; i < 9; i++) {
    const t = a - i * .042 - (i % 2) * .02, r = 1 + (i % 3) * .035;
    const x = cx + 330 * r * Math.sin(t), z = cz + 220 * r * Math.cos(t);
    if (!visible(x, z, 90)) continue;
    const y = 128 + 9 * Math.sin(t * 3 + i) + (i % 3) * 4;
    const burst = fade(Math.sin(time * .8 + i * .7), -.3, .3);
    const wing = .1 + .75 * burst * Math.sin(time * 10.5 + i * 1.3);
    k.at(x, y, z, Math.atan2(330 * Math.cos(t), -220 * Math.sin(t)), 2.3);
    k.joint(0, 0, 0, 0, 0, -.24);
    bird(k, wing, i % 4 ? "#d9d6cb" : "#8d9294");
    k.endJoint();
    k.resetOrigin();
  }
}

// Mayas peck around the plaza and hop aside. They keep clear of the fountain.
function sparrows(k, square, time) {
  for (let i = 0; i < 8; i++) {
    const beat = time * (.5 + .12 * hash(i)) + i * 3.3, n = Math.floor(beat), f = beat - n;
    const place = m => { const a = hash(i, m) * TAU, r = 45 + 17 * hash(m, i); return [r * Math.sin(a) * 1.15, r * Math.cos(a) * .72]; };
    const cell = Math.floor(n / 4), hop = n % 4 === 3 ? fade(f, 0, .55) : 0;
    const [ax, az] = place(cell), [bx, bz] = place(cell + 1);
    const near = .13, tx = ax + (bx - ax) * near, tz = az + (bz - az) * near;
    const x = square.x + ax + (tx - ax) * hop, z = square.z + az + (tz - az) * hop;
    const up = Math.sin(Math.PI * hop) * 2.6;
    const peck = n % 4 < 3 ? Math.max(0, Math.sin(f * TAU * 2)) : 0;
    k.at(x, 1.35 + up, z, Math.atan2(bx - ax, bz - az), .92);
    if (!up) k.shade(0, 0, 1.1, 1.3, .3, .06);
    k.joint(0, 1, 0, 0, .75 * peck);
    k.ball(0, 0, 0, .75, .75, 1.15, "#8a6b4d");
    k.ball(0, -.15, .15, .62, .6, .95, "#cbbb9f");
    k.ball(0, .72, .85, .55, .52, .55, "#6b4632");
    k.box(0, .66, 1.45, .2, .2, .45, "#3a3632");
    k.box(0, .1, -1.4, .55, .16, 1.1, "#5b4636");
    if (up) for (const s of sides) k.box(s * 1.2, .3, 0, 1.6, .12, .9, "#7a5c42", 0, 0, s * Math.sin(time * 34) * .7);
    k.endJoint();
    for (const s of sides) if (!up) k.beam(s * .28, .55, 0, s * .3, 0, .25, .11, "#b98a5c");
    k.resetOrigin();
  }
}

function plume(k, x, y, z, time, { rise = 46, drift = 20, count = 13, from = 5, to = 19, tint = "#b9bcc0", pace = .16 } = {}) {
  for (let i = 0; i < count; i++) {
    const f = wrap(time * pace + i / count), curl = Math.sin(time * .7 + i * 1.9 + f * 5);
    // Puffs swell as they thin out. Shrinking the last fifth hides the respawn.
    const size = (from + (to - from) * f) * fade(f, 0, .08) * (1 - fade(f, .78, 1));
    if (size > .3) k.puff(x + drift * f * f + curl * f * 2.2, y + rise * f, z - drift * .35 * f + curl * .8, size, tint);
  }
}

function butterflies(k, x, z, time) {
  for (let i = 0; i < 4; i++) {
    const t = time * .42 + i * 9, a = t * 1.3 + Math.sin(t * 2.1);
    const u = x + 17 * Math.sin(a) + 6 * Math.sin(t * 3.7), v = z + 13 * Math.cos(a * .8) + 5 * Math.cos(t * 2.9);
    k.at(u, 8 + 3 * Math.sin(t * 4.3) + 1.2 * Math.sin(time * 9 + i), v, a + quarter, .5);
    const flap = .25 + .95 * Math.abs(Math.sin(time * 11 + i * 2));
    k.box(0, 0, 0, .2, .2, 1.5, "#2c2a28");
    for (const s of sides) {
      k.joint(0, 0, 0, 0, 0, s * flap);
      k.box(s * .85, 0, .35, 1.6, .06, 1.2, ["#d98b3a", "#e6dcb8", "#7c9fc0", "#c9b04c"][i]);
      k.box(s * .65, 0, -.55, 1.15, .06, .95, ["#b8652c", "#cfc194", "#5c82a8", "#a98f34"][i]);
      k.endJoint();
    }
    k.resetOrigin();
  }
}

function fireflies(k, x, z, time) {
  for (let i = 0; i < 26; i++) {
    const t = time * .3 + i * 4.7, glow = Math.max(0, Math.sin(time * (1.1 + hash(i)) + i * 2.3)) ** 3;
    if (glow < .06) continue;
const u = x + 42 * Math.sin(t * .7 + i) + 6 * Math.sin(t * 2.3), h = 6 + 9 * hash(i, 2) + 2 * Math.sin(t * 1.9);
    const v = z + 40 * Math.cos(t * .53 + i * 1.7);
    // A wide faint glow around a hot pinpoint.
    k.halo(u, h, v, 3 + 3 * glow, "#a8c95a");
    for (let j = 0; j < 3; j++) k.halo(u, h, v, 1.1 + .9 * glow, "#f4ffb0");
  }
}

function spin(k, time) {
  // Blades of the fan in furnishings.js. The head turns from side to side.
  const speed = time * 21;
  for (let i = 0; i < 3; i++) {
    const a = speed + i * TAU / 3;
    k.box(-.6 + 1.95 * Math.sin(a), 12 + 1.95 * Math.cos(a), -5.1, 2.1, 3.5, .2, "#8fb0c0", 0, .22, -a);
  }
}

function wheel(k, time) {
  // Matches the roulette table in venues.js. The ball slows and drops in.
  const cycle = wrap(time / 13), run = 1 - (1 - cycle) ** 2, turn = time * .9;
  k.joint(-49.6, 0, 31, turn);
  k.cylinder(0, 11.7, 0, .5, 1.4, 1.1, "#b88a3e", 16);
  for (let i = 0; i < 4; i++) k.beam(0, 12, 0, 2.6 * Math.sin(i * quarter), 12, 2.6 * Math.cos(i * quarter), .32, "#c99a4a");
  k.endJoint();
  const a = -run * TAU * 9, r = 6.1 - 1.2 * fade(cycle, .55, .72);
  k.ball(-49.6 + r * Math.sin(a), 11.45 + .3 * Math.abs(Math.sin(a * 7)) * fade(cycle, .5, .6) * (1 - fade(cycle, .6, .76)), 31 + r * Math.cos(a), .42, .42, .42, "#f4f1e8");
}

export function drawAmbience(k, state, rooms, visible, square, ponds, scale, time) {
  const { hour } = state, day = hour >= 6 && hour < 18, night = hour >= 19 || hour < 5;
  const cooking = hour >= 5 && hour < 8 || hour >= 16 && hour < 21;
  // Earlier actors leave their own frame on the kit.
  k.resetOrigin();
  if (day) flock(k, time, visible);
  if (square && day && scale > 1.4 && visible(square.x, square.z, 90)) sparrows(k, square, time);
  for (const pond of ponds) {
    if (!visible(pond.x, pond.z, 90)) continue;
    if (day && scale > 1.6) butterflies(k, pond.x + (pond.mill ? 98 : 44), pond.z + (pond.mill ? 24 : 40), time);
    if (night && scale > 1.2) fireflies(k, pond.x, pond.z, time);
  }
  for (const room of rooms) {
    if (!visible(room.x, room.z, 120) || room.group?.visible === false) continue;
    const { type } = room.b;
    if (type === "home" && !room.open && cooking) {
      const top = chimneyOf(room.b);
      // Supper starts at a different time in each house.
      if (top && hash(room.x, room.z) < .75) plume(k, room.x + top.x, top.y, room.z + top.z, time + room.x, { tint: hour >= 18 || hour < 6 ? "#a9b0bc" : "#dcdbd6" });
    }
    if (!room.open) continue;
    k.at(room.x, 0, room.z);
    if (type === "home") spin(k, time);
    if (type === "casino") wheel(k, time);
    k.resetOrigin();
    if (type === "restaurant") {
      const steam = { rise: 13, drift: 1.6, count: 6, from: 1.7, to: 5, tint: "#dcdcd8", pace: .3 };
      plume(k, room.x + cafe.stove.x - 8, 18.5, room.z - 52, time, steam);
      plume(k, room.x - 2, 15, room.z - 4, time + 3, { ...steam, rise: 7, count: 4, from: .9, to: 2.6 });
    }
  }
}
