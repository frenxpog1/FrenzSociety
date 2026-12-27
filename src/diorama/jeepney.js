// The loop jeepney: a long stainless body with hand-painted sides, a chrome
// nose and an open rear door. Its shell is modeled once and baked into one
// mesh per color, so the detail costs a handful of draws while it drives.
import { CylinderGeometry, LatheGeometry, Vector2 } from "../vendor/three.module.min.js";
import { mold, range, skin } from "./bake.js";
import { cushion } from "./furnishings.js";

const sides = [-1, 1], quarter = Math.PI / 2, TAU = Math.PI * 2;
const blue = "#0f4f80", deep = "#0b3355", red = "#b8281f", mango = "#f6ae1c", cream = "#fbeecb", leaf = "#1f8a6d";
const chrome = "#cdd8da", bright = "#f4f9f8", steel = "#9fadb1", shadow = "#66757b", dark = "#20272a", rubber = "#1d2123";
const REAR = -28.6, CAB = 17.4, AXLES = [-19.5, 22.1], TIRE = 4.55;

const whole = (k, shape, color, x = 0) => k.model(shape, x, 0, 0, 1, 1, 1, color);
// Emit a surface on both flanks. Mirror it by negating x, not by scaling.
const flank = (k, rows, color) => { for (const s of sides) whole(k, skin(rows.map(r => r.map(([x, y, z]) => [s * x, y, z])), { flip: s < 0 }), color); };

// ---- Form ---------------------------------------------------------------
// The flank swells gently between the skirt and the window rail.
const swell = y => 10.55 + .72 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - 4.2) / 9.4))) ** .8;
const arch = z => { const d = Math.abs(z - AXLES[0]); return d < 5.7 ? TIRE + Math.sqrt(5.7 ** 2 - d * d) * .98 : 4.3; };
const beltY = 13;

// A painted ribbon follows the flank between two height functions.
function ribbon(k, from, to, low, high, color, lift = .06) {
  const rows = range(from, to, Math.max(6, Math.round((to - from) / .8))).map(z => {
    const a = Math.max(low(z), arch(z) + .1), b = Math.max(a + .001, high(z));
    return range(a, b, 4).map(y => [swell(y) + lift, y, z]);
  });
  flank(k, rows, color);
}

// Letters are short brush strokes on a 1 by 1.5 grid.
const glyphs = {
  A: [[0,0,.5,1.5],[.5,1.5,1,0],[.2,.55,.8,.55]], B: [[0,0,0,1.5],[0,1.5,.75,1.35],[.75,1.35,.75,.85],[.75,.85,0,.78],[.75,.85,1,.5],[1,.5,.8,.05],[.8,.05,0,0]],
  N: [[0,0,0,1.5],[0,1.5,1,0],[1,0,1,1.5]], W: [[0,1.5,.25,0],[.25,0,.5,1],[.5,1,.75,0],[.75,0,1,1.5]], L: [[0,1.5,0,0],[0,0,.9,0]],
  O: [[0,.25,0,1.25],[0,1.25,.25,1.5],[.25,1.5,.75,1.5],[.75,1.5,1,1.25],[1,1.25,1,.25],[1,.25,.75,0],[.75,0,.25,0],[.25,0,0,.25]],
  P: [[0,0,0,1.5],[0,1.5,.8,1.45],[.8,1.45,1,1.1],[1,1.1,.8,.7],[.8,.7,0,.65]], 0: [[.1,.2,.1,1.3],[.1,1.3,.5,1.5],[.5,1.5,.9,1.3],[.9,1.3,.9,.2],[.9,.2,.5,0],[.5,0,.1,.2]],
  1: [[.2,1.15,.55,1.5],[.55,1.5,.55,0],[.2,0,.9,0]],
};
// `put(u, v)` maps the lettering plane to the vehicle.
function letter(k, text, size, thick, color, put) {
  const pitch = 1.42 * size, start = -(text.length * pitch - .42 * size) / 2;
  [...text].forEach((c, i) => { for (const [a, b, u, v] of glyphs[c] || []) k.rod(put(start + i * pitch + a * size, b * size), put(start + i * pitch + u * size, v * size), thick, color, 6); });
}

function painting(k) {
  // Deep blue enamel with a chrome skirt and one fine gold coachline.
  ribbon(k, REAR, CAB, () => 4.3, () => 5.5, chrome);
  ribbon(k, REAR, CAB, () => 5.5, () => 5.74, mango, .1);
  ribbon(k, REAR, CAB, () => 10.62, () => 10.8, mango, .08);
  for (const s of sides) {
    // A gold sun amidships, with a ring of pointed rays.
    const z0 = -2.6, y0 = 9.1, x = y => s * (swell(y) + .16);
    k.cylinder(s * 11.28, y0, z0, 3.75, 3.75, .3, deep, 32, 0, 0, quarter);
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16, l = i % 2 ? 2.8 : 3.4;
      k.rod([s * 11.44, y0 + Math.cos(a) * 1.5, z0 + Math.sin(a) * 1.5], [s * 11.42, y0 + Math.cos(a) * l, z0 + Math.sin(a) * l], i % 2 ? .16 : .24, i % 2 ? cream : mango, 6);
    }
    k.cylinder(s * 11.42, y0, z0, 1.75, 1.75, .28, mango, 28, 0, 0, quarter);
    k.cylinder(s * 11.5, y0, z0, 1.35, 1.35, .28, "#ffd25e", 28, 0, 0, quarter);
    k.cylinder(s * 11.36, y0, z0, 3.95, 3.95, .12, chrome, 32, 0, 0, quarter);
    // Five-petal rosettes in the quiet corners.
    for (const [z, y] of [[8.4, 7.3], [-10.4, 7], [14.3, 11.5], [-13, 11.7], [-26.4, 11.3]]) {
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; k.ball(x(y), y + Math.cos(a) * .52, z + Math.sin(a) * .52, .1, .42, .42, cream); }
      k.ball(x(y) + s * .06, y, z, .12, .32, .32, mango);
    }
    // Pressed chrome trims with a dark line, which reads as a reflection.
    for (const [y, h] of [[11.6, .34], [12.7, .8]]) {
      k.soft(s * (swell(y) + .1), y, (REAR + CAB) / 2, .5, h, CAB - REAR, chrome);
      k.box(s * (swell(y) + .36), y - h * .18, (REAR + CAB) / 2, .06, h * .2, CAB - REAR - .6, shadow);
    }
    for (let z = REAR + 1.4; z < CAB - 1; z += 1.5) k.ball(s * (swell(12.15) + .1), 12.14, z, .16, .2, .2, bright);
  }
}

function body(k) {
  // Chassis, exhaust and a ribbed aluminium floor.
  k.box(0, 3.9, -1, 6, 1.6, 57, dark);
  for (const s of sides) k.box(s * 5.4, 4.1, -1, 1.4, 1.5, 56, dark);
  for (const z of AXLES) k.cylinder(0, TIRE, z, .75, .75, 18, dark, 10, 0, 0, quarter);
  k.rod([-6.6, 2.9, 8], [-6.6, 2.9, -29.6], .42, steel);
  k.cylinder(-6.6, 2.9, -3, 1.05, 1.05, 8, steel, 14, 0, quarter);
  k.box(0, 5.35, -5.6, 20.4, .5, 45.6, steel);
  for (let i = -3; i <= 3; i++) k.box(i * .95, 5.66, -7.5, .3, .14, 41, bright);

  // Flanks: an outer skin with the wheel opening cut away, and a lining.
  const stations = range(REAR, CAB, 58);
  flank(k, stations.map(z => range(arch(z), beltY, 9).map(y => [swell(y), y, z])), blue);
  flank(k, stations.map(z => range(beltY, 5.5, 5).map(y => [swell(y) - .7, y, z])), "#d9d2bd");
  painting(k);
  for (const s of sides) {
    const rim = range(-5.7, 5.7, 18).map(d => [s * (swell(arch(AXLES[0] + d)) + .12), arch(AXLES[0] + d), AXLES[0] + d]);
    k.tube(rim, .34, chrome);
    k.box(s * 10.7, beltY + .1, (REAR + CAB) / 2, 1.5, .5, CAB - REAR, chrome);
    // Pillars carry a rail, rolled canvas blinds and a fringe.
    for (const z of [REAR + .5, -18.5, -9, .5, 9.2]) {
      k.soft(s * 10.45, 17.4, z, .9, 9, 1, chrome);
      k.box(s * 10.93, 17.4, z - .18, .05, 8.6, .22, shadow);
    }
    k.rod([s * 10.5, 15.1, REAR + .5], [s * 10.5, 15.1, 9.2], .22, bright);
    for (const [a, b] of [[-27.4, -19.2], [-17.8, -9.7], [-8.3, -.2], [1.2, 8.5]]) {
      k.cylinder(s * 10.2, 20.75, (a + b) / 2, .62, .62, b - a, "#a83a2f", 12, 0, quarter);
      for (const e of [.2, .8]) k.cylinder(s * 10.2, 20.75, a + (b - a) * e, .68, .68, .3, cream, 12, 0, quarter);
    }
    k.rod([s * 10.4, 13, 18.9], [s * 10.2, 21.6, 17.5], .52, chrome);
  }
}

// One roof section serves the solid caps and the open middle, so they meet.
const eave = [[10.2, 20.9], [10.9, 21.1], [11.25, 21.7], [11.3, 22.5], [11.15, 23.3], [10.7, 24], [10, 24.45], [9, 24.75], [7.4, 24.95]];
function roof(k) {
  const lining = [[7.4, 24.1], [9.2, 23.8], [10.1, 23], [10.2, 20.9]];
  flank(k, range(-29, 20.6, 40).map(z => eave.map(([x, y]) => [x, y, z])), mango);
  flank(k, range(-29, 20.6, 4).map(z => lining.map(([x, y]) => [x, y, z])), "#e9dcbd");
  for (const s of sides) {
    k.box(s * 7.3, 24.5, -4.2, .5, 1, 49.5, chrome);
    // Sign band under the eave, with the route name painted along it.
    k.box(s * 11.32, 22.2, -6, .14, 1.7, 44, deep);
    for (const y of [21.28, 23.1]) k.box(s * 11.36, y, -6, .2, .16, 44.4, chrome);
    for (const at of [-17, 5.5]) letter(k, "BANWA", 1.02, .13, "#ffd25e", (u, v) => [s * 11.46, 21.46 + v, at - s * u]);
    for (const at of [-26, -6, 14]) for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5 + (s > 0 ? 0 : .6);
      k.rod([s * 11.44, 22.2, at], [s * 11.44, 22.2 + Math.cos(a) * .62, at + Math.sin(a) * .62], .17, red, 5);
    }
    // Rack rails and stanchions.
    k.rod([s * 8.6, 26.9, -27.4], [s * 8.6, 26.9, 13.5], .28, chrome);
    k.rod([s * 8.6, 25.9, -27.4], [s * 8.6, 25.9, 13.5], .18, steel);
    for (const z of [-27.4, -19, -10, 0, 8, 13.5]) k.rod([s * 8.6, 24.6, z], [s * 8.6, 26.9, z], .22, chrome);
    // Handrails above the benches.
    k.rod([s * 5.2, 21.9, -27], [s * 5.2, 21.9, 9.5], .22, bright);
    for (const z of [-26, -14, -2, 9]) k.rod([s * 5.2, 21.9, z], [s * 7.6, 24.3, z], .15, steel);
  }
  for (const z of [-27.4, 13.5]) k.rod([-8.6, 26.9, z], [8.6, 26.9, z], .28, chrome);
  // The solid caps are crowned, and the front one droops into a visor.
  const cap = (a, b, droop) => {
    const rows = range(a, b, 14).map((z, i) => range(-7.45, 7.45, 10).map(x => [x, 25.2 - .25 * (x / 7.45) ** 2 - droop * (i / 14) ** 3, z]));
    whole(k, skin(rows, { flip: true }), mango);
    whole(k, skin(rows.map(r => r.map(([x, y, z]) => [x, y - .9, z]))), "#e9dcbd");
  };
  cap(12.8, 20.6, .3);
  cap(-29, -20.4, 0);
  k.box(0, 24.6, 12.8, 15, .9, .4, chrome); k.box(0, 24.6, -20.4, 15, .9, .4, chrome);
  k.box(0, 24.5, -29, 15, 1, .4, chrome);
  for (let i = -2; i <= 2; i++) for (const [z, d] of [[-24.7, 7.8], [16.4, 6.6]]) k.box(i * 2.7, 25.3, z, .35, .16, d, "#d98f12");
  k.soft(0, 22.9, 21, 21.6, .8, 2.2, chrome, 0, .22);
  // Luggage tied down over the tailboard: a crate, a sack and a basket.
  k.box(-4.6, 26.8, -24.4, 5.2, 2.8, 5, "#a9743f");
  for (const y of [25.9, 26.9, 27.9]) k.box(-4.6, y, -24.4, 5.4, .3, 5.2, "#c99558");
  k.model(cushion, 1, 26.8, -24.2, 5, 3.4, 5.6, "#cdb98d", .3);
  k.cylinder(5.6, 26.6, -24.6, 2, 1.6, 2.6, "#b88a47", 16);
  for (const y of [26, 26.8, 27.6]) k.cylinder(5.6, y, -24.6, 2.02, 1.98, .2, "#8a5f2e", 16);
  k.rod([-8.6, 27, -23.4], [-2, 28.4, -23.4], .12, cream); k.rod([-2, 28.4, -23.4], [8.6, 27, -23.4], .12, cream);
}

function nose(k) {
  // A crowned bonnet that narrows toward the radiator.
  const rows = range(17.6, 30.2, 10).map(z => {
    const t = (z - 17.6) / 12.6, w = 7.6 - 1.5 * t, top = 14.6 - 1.5 * t * t - .3 * t;
    return range(0, Math.PI, 18).map(a => {
      const c = Math.cos(a), s = Math.sin(a);
      return [w * Math.sign(c) * Math.abs(c) ** .45, 6.4 + (top - 6.4) * s ** .5, z];
    });
  });
  whole(k, skin(rows), red);
  k.tube(range(18, 30.1, 8).map(z => { const t = (z - 17.6) / 12.6; return [0, 14.68 - 1.5 * t * t - .3 * t, z]; }), .22, chrome);
  for (const s of sides) {
    // Louvres, a painted flash and a bonnet clasp.
    for (let i = 0; i < 7; i++) k.soft(s * (7.32 - i * .13), 9.7, 19.4 + i * 1.1, .4, 3.4, .5, dark, 0, -.18);
    k.rod([s * 7.6, 11.9, 18], [s * 6.5, 11.3, 29.6], .24, chrome);
    k.rod([s * 7.62, 7.4, 18], [s * 6.55, 7.2, 29.6], .24, mango);
    k.soft(s * 7, 12.6, 25, .5, .9, 1.4, bright);
  }
  // Radiator shell with fine bars, and a star badge.
  k.soft(0, 9.6, 30.1, 13.4, 8.4, 1.5, chrome);
  k.soft(0, 9.4, 30.62, 11.6, 6.9, .9, dark);
  for (let i = -6; i <= 6; i++) k.rod([i * .84, 6.4, 31.1], [i * .84, 12.3, 31.1], .2, i % 2 ? steel : bright);
  for (const y of [7.6, 10.9]) k.rod([-5.5, y, 31.2], [5.5, y, 31.2], .17, chrome);
  k.cylinder(0, 9.3, 31.3, 1.5, 1.5, .3, red, 24, 0, quarter);
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; k.rod([0, 9.3, 31.55], [Math.sin(a) * 1.1, 9.3 + Math.cos(a) * 1.1, 31.55], .2, "#ffd25e", 5); }
  // Mudguards sweep over the front wheels into the running boards.
  const path = [[31, 5.4], [30.6, 7.4], [29.3, 9.3], [27.3, 10.6], [24.8, 11.2], [22, 11.1], [19.4, 10.2], [17.2, 8.5], [15.6, 6.5], [14.2, 4.9], [12.4, 4.1], [9, 3.9], [2, 3.85], [-6, 3.85], [-12.6, 3.85]];
  const guard = path.map(([z, y], i) => {
    const w = i < 10 ? 2.75 : 1.9, x = i < 10 ? 9.75 : 11.3, crown = i < 10 ? .85 : .2;
    const [az, ay] = path[Math.max(0, i - 1)], [bz, by] = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(bz - az, by - ay);
    const nz = (by - ay) / l * -1, ny = Math.abs((bz - az) / l);
    return range(-1, 1, 8).map(u => { const c = crown * Math.sqrt(1 - .92 * u * u) * 1.2; return [x + u * w, y + ny * c, z - nz * c * (i < 5 ? -1 : 1) * (by > ay ? 1 : 1)]; });
  });
  flank(k, guard, blue);
  flank(k, guard.map(r => r.map(([x, y, z]) => [x, y - .32, z]).reverse()), dark);
  for (const s of sides) {
    k.tube(guard.map(r => [s * r[8][0], r[8][1], r[8][2]]), .3, chrome);
    k.tube(guard.slice(0, 10).map(r => [s * r[4][0], r[4][1] + .05, r[4][2]]), .16, mango);
    for (let i = 0; i < 11; i++) k.box(s * 11.4, 4.12, -11.4 + i * 1.9, 3, .12, .5, steel);
    // Headlamp in a chrome bucket, with a small amber lamp above it.
    k.model(bucket, s * 8.8, 9.2, 31.1, 1, 1, 1, chrome, 0, quarter);
    k.cylinder(s * 8.8, 9.2, 31.1, 2.2, 2.2, .3, shadow, 26, 0, quarter);
    k.cylinder(s * 8.8, 9.2, 31.25, 1.95, 1.95, .3, "#fff1c9", 26, 0, quarter);
    k.rod([s * 8.8, 6.6, 29.6], [s * 8.8, 8, 29.8], .4, chrome);
    k.model(bucket, s * 9.2, 12.5, 27.4, .5, .5, .5, chrome, 0, quarter);
  }
  // Tubular bumper with overriders and a number plate.
  for (const [y, r, c] of [[3.2, .5, chrome], [4.7, .5, chrome], [3.95, .32, shadow]]) k.tube([[-11.9, y, 29.4], [-10.6, y, 30.9], [-6, y, 31.35], [6, y, 31.35], [10.6, y, 30.9], [11.9, y, 29.4]], r, c);
  for (const s of sides) k.soft(s * 5.4, 4.2, 31.35, 1.1, 3.6, 1.1, bright);
  k.box(0, 4, 31.6, 5.4, 1.9, .3, cream);
  letter(k, "BNW 01", .62, .08, deep, (u, v) => [u, 3.55 + v, 31.82]);
  // Two prancing chrome horses on the bonnet.
  for (const s of sides) horse(k, s * 3.4, 13.7, 26.2, .5);
}
const bucket = new LatheGeometry([[0, 2.6], [1.2, 2.4], [2, 1.5], [2.35, .3], [2.4, 0], [2.1, -.1]].map(([r, y]) => new Vector2(r, -y)), 26);

function horse(k, x, y, z, q) {
  const p = (a, b, c) => [x + a * q, y + b * q, z + c * q];
  const [bx, by, bz] = p(0, 3.6, 0);
  k.ball(bx, by, bz, .75 * q, .95 * q, 1.7 * q, chrome);
  k.rod(p(0, 4, 1.2), p(0, 6, 2.3), .5 * q, chrome); k.rod(p(0, 6.1, 2.1), p(0, 5.4, 3.7), .36 * q, chrome);
  for (const s of [-1, 1]) {
    k.rod(p(s * .4, 3.2, -1.2), p(s * .4, 1.6, -1.8), .28 * q, chrome); k.rod(p(s * .4, 1.6, -1.8), p(s * .4, 0, -1.2), .22 * q, chrome);
    k.rod(p(s * .4, 3.2, 1.2), p(s * .4, 2.7, 2.7), .26 * q, chrome); k.rod(p(s * .4, 2.7, 2.7), p(s * .4, 1.4, 2.4), .2 * q, chrome);
  }
  k.rod(p(0, 4, -1.5), p(0, 3.2, -3), .3 * q, bright); k.rod(p(0, 5.2, 1.4), p(0, 6.5, 1.9), .26 * q, bright);
  k.box(x, y + .1, z, 1.6 * q, .3, 5 * q, chrome);
}

function cab(k) {
  // Cowl, dash, split windscreen frame and a tasselled valance.
  k.soft(0, 12.2, 18.6, 21, 3.4, 2.2, blue);
  k.soft(0, 13.9, 18.9, 21.4, .7, 1.8, chrome);
  k.soft(0, 12.8, 17.2, 18.6, 2.4, 1.6, "#5b2f22");
  for (const x of [2.6, 4.6]) { k.cylinder(x, 13.3, 16.3, .75, .75, .3, chrome, 16, 0, quarter); k.cylinder(x, 13.3, 16.15, .58, .58, .3, cream, 16, 0, quarter); }
  k.rod([-9.7, 14.2, 19.1], [-9.4, 22.6, 17.9], .42, chrome); k.rod([9.7, 14.2, 19.1], [9.4, 22.6, 17.9], .42, chrome);
  k.rod([0, 14.2, 19.1], [0, 22.6, 17.9], .3, chrome); k.rod([-9.6, 22.5, 17.95], [9.6, 22.5, 17.95], .34, chrome);
  for (const s of sides) k.rod([s * 3.4, 14.5, 19.3], [s * 6, 16, 19.1], .1, dark);
  for (let i = 0; i < 19; i++) {
    const x = -9 + i;
    k.rod([x, 22.4, 17.5], [x, 21.3 - (i % 2) * .35, 17.6], .2, i % 2 ? mango : red, 6);
    k.ball(x, 21.1 - (i % 2) * .35, 17.6, .26, .26, .26, cream);
  }
  // A jasmine garland hangs from the mirror.
  for (let i = 0; i <= 12; i++) { const a = i * Math.PI / 12; k.ball(-1.5 * Math.cos(a), 20.6 - 2.6 * Math.sin(a), 16.9, .26, .26, .26, i % 6 ? "#fffdf2" : leaf); }
  k.soft(0, 21, 16.8, 4.2, 1.2, .4, chrome);
  // Driver's seat, wheel, gear lever and fare tray.
  k.soft(5.25, 8.7, 12.8, 7.4, 1.7, 7, "#7f3526"); k.soft(5.25, 12.6, 9.4, 7.4, 6.6, 1.4, "#7f3526", 0, -.08);
  for (let i = -2; i <= 2; i++) { k.box(5.25 + i * 1.35, 9.6, 12.8, .12, .1, 6.2, mango); k.box(5.25 + i * 1.35, 12.6, 10.2, .12, 5.6, .1, mango, 0, -.08); }
  k.soft(5.25, 7, 12.8, 5.6, 2.2, 5.4, dark);
  k.rod([5.25, 11.4, 17.6], [5.25, 13.75, 17], .3, dark);
  const ring = range(0, TAU, 20).map(a => [5.25 + 2.7 * Math.cos(a), 13.75 + 2.7 * Math.sin(a) * .857, 17 + 2.7 * Math.sin(a) * -.515 - .3]);
  k.tube(ring, .27, dark);
  for (const a of [.5, 2.6, 4.7]) k.rod([5.25, 13.75, 16.7], [5.25 + 2.6 * Math.cos(a), 13.75 + 2.6 * Math.sin(a) * .857, 16.7 - 2.6 * Math.sin(a) * .515], .16, chrome);
  k.rod([1, 5.6, 14], [.7, 10.6, 13], .16, chrome); k.ball(.7, 10.8, 13, .5, .5, .5, red);
  k.soft(-5, 8.7, 12.8, 7.4, 1.7, 7, "#7f3526"); k.soft(-5, 12.2, 9.4, 7.4, 5.8, 1.4, "#7f3526", 0, -.08);
  // Route board over the visor, framed with little bulbs.
  k.soft(0, 25.6, 19.7, 17, 4.6, 1.5, chrome);
  k.box(0, 25.6, 20.4, 15.8, 3.7, .4, deep);
  letter(k, "BANWA", 1.42, .22, "#ffd25e", (u, v) => [u - 2.1, 24.55 + v, 20.72]);
  k.box(5.5, 25.6, 20.6, 3.9, 3.1, .2, red); letter(k, "01", 1.3, .2, cream, (u, v) => [u + 5.5, 24.62 + v, 20.84]);
  for (let i = 0; i < 12; i++) for (const y of [23.6, 27.6]) k.ball(-7.7 + i * 1.4, y, 20.55, .22, .22, .22, "#ffe9a8");
  for (const s of sides) {
    // Mirrors and a whip aerial with ribbons.
    k.rod([s * 9.9, 16.4, 18.8], [s * 12.6, 18.4, 19.6], .2, chrome); k.rod([s * 9.9, 20, 18.2], [s * 12.6, 18.8, 19.6], .16, chrome);
    k.soft(s * 12.6, 18.5, 19.7, 2.2, 3.5, .7, chrome); k.box(s * 12.6, 18.5, 19.32, 1.8, 3, .1, "#93b4c0");
    k.rod([s * 10.4, 11.6, 25.6], [s * 11.6, 21.5, 24.4], .1, steel);
    [red, mango, leaf, cream].forEach((c, i) => k.rod([s * (11 + i * .15), 16.6 + i * 1.3, 25 - i * .15], [s * (11.4 + i * .15), 15.9 + i * 1.3, 22.8 - i * .15], .16, c, 5));
  }
}

function cabin(k) {
  // Facing benches with stitched cushions and quilted backs.
  for (const s of sides) {
    k.box(s * 7.2, 6.6, -9.5, 5, 2, 36, "#6b4630");
    for (let i = 0; i < 6; i++) {
      const z = -24.5 + i * 6;
      k.soft(s * 6.8, 8.45, z, 6.1, 1.75, 5.9, red);
      k.soft(s * 9.5, 11.4, z, 1.2, 4.6, 5.8, "#93271f");
      k.box(s * 6.8, 9.33, z, 5, .1, .16, mango);
      for (const d of [-1.4, 1.4]) k.ball(s * 8.86, 11.4, z + d, .14, .22, .22, mango);
    }
    k.rod([s * 3.75, 8.5, -27.3], [s * 3.75, 8.5, 8.3], .2, mango);
  }
}

function tail(k) {
  for (const s of sides) {
    // Panels either side of the doorway, grab rails and a ladder.
    k.soft(s * 7.9, 9, REAR - .1, 6.7, 9.4, 1.2, blue);
    k.soft(s * 7.9, 12.9, REAR - .5, 6.8, .8, .7, chrome);
    k.soft(s * 7.9, 5, REAR - .5, 6.8, 1.1, .7, chrome);
    k.rod([s * 4.5, 5.6, REAR - .7], [s * 4.5, 23.2, REAR - .7], .34, chrome);
    k.soft(s * 10.3, 17.2, REAR - .1, 1.4, 9, .9, chrome);
    k.soft(s * 9.1, 7, REAR - .7, 3, 2.9, .5, chrome);
    k.box(s * 10, 2.9, -26.4, 3.6, 3.6, .3, rubber);
    k.ball(s * 10, 3.1, -26.6, .6, .6, .12, cream);
    k.cylinder(s * 10.2, 22.4, -29.2, .6, .6, .3, "#f39b23", 14, 0, quarter);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.rod([s * 6.3, 10.2, REAR - .85], [s * 6.3 + Math.sin(a) * 1.2, 10.2 + Math.cos(a) * 1.2, REAR - .85], .2, i % 2 ? mango : cream, 5); }
  }
  k.soft(0, 22.3, -29, 20.6, 1.5, .6, deep);
  letter(k, "BANWA", .85, .12, "#ffd25e", (u, v) => [-u, 21.68 + v, -29.42]);
  k.tube([[-11.6, 4, -27.4], [-10.6, 4, -29.4], [-5.6, 4, -29.8]], .5, chrome); k.tube([[11.6, 4, -27.4], [10.6, 4, -29.4], [5.6, 4, -29.8]], .5, chrome);
}

const shell = mold(k => { body(k); roof(k); nose(k); cab(k); cabin(k); tail(k); });
const step = mold(k => { k.soft(0, 0, 0, 9.4, .7, 2.6, steel); for (let i = -3; i <= 3; i++) k.box(i * 1.25, .4, 0, .5, .14, 2.1, bright); k.box(0, .1, -1.25, 9.2, .5, .16, mango); });
const tire = new LatheGeometry([[2.7, -1.1], [3.9, -1.3], [4.35, -1.15], [4.55, -.7], [4.55, .7], [4.35, 1.15], [3.9, 1.3], [2.7, 1.1]].map(p => new Vector2(...p)), 32);
const wheel = mold(k => {
  k.model(tire, 0, 0, 0, 1, 1, 1, rubber, 0, 0, quarter);
  for (let i = 0; i < 26; i++) { const a = i * TAU / 26; k.box(0, 4.52 * Math.cos(a), 4.52 * Math.sin(a), 1.9, .16, .42, "#30373a", 0, a); }
  for (const s of sides) {
    k.cylinder(s * 1.12, 0, 0, 3.55, 3.55, .3, cream, 32, 0, 0, quarter);
    k.cylinder(s * 1.2, 0, 0, 2.95, 2.95, .4, chrome, 32, 0, 0, quarter);
    k.cylinder(s * 1.38, 0, 0, 2.3, 2.3, .2, shadow, 28, 0, 0, quarter);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; k.rod([s * 1.5, .8 * Math.cos(a), .8 * Math.sin(a)], [s * 1.42, 2.6 * Math.cos(a), 2.6 * Math.sin(a)], .24, bright, 6); }
    k.cylinder(s * 1.6, 0, 0, 1, 1.15, .6, chrome, 20, 0, 0, quarter);
    k.ball(s * 1.88, 0, 0, .3, .6, .6, red);
  }
});

// Round lenses share the lit glass material.
const lens = new CylinderGeometry(1, 1, 1, 24).rotateX(quarter);

export function drawJeepney(k, stopped, phase) {
  k.shade(0, 0, 18, 40, .42, .28);
  k.shade(0, 0, 11, 32, .3, .3);
  for (const [color, shape] of shell) k.model(shape, 0, 0, 0, 1, 1, 1, color);
  for (const s of sides) for (const z of AXLES)
    for (const [color, shape] of wheel) k.model(shape, s * 9.9, TIRE, z, 1, 1, 1, color, 0, phase);
  // Fold the footboard down only while the jeepney waits at a stop.
  for (const [color, shape] of step) stopped
    ? k.model(shape, 0, 3.1, -30.3, 1, 1, 1, color) : k.model(shape, 0, 5.1, -29.7, 1, 1, 1, color, 0, -quarter);
  for (const s of sides) {
    k.glaze(lens, s * 8.8, 9.2, 31.4, 1.95, 1.95, .24, "#fff4cf");
    k.glaze(lens, s * 9.2, 12.5, 27.5, 1, 1, .24, "#ffad3a");
    k.glaze(lens, s * 9.1, 7, REAR - 1, 1.15, 1.15, .3, stopped ? "#ff4a34" : "#96271f");
    // Raked, split windscreen.
    k.joint(s * 4.8, 18.3, 18.55, 0, -.142);
    k.pane(0, 0, 0, 9.2, 8.2, "#bfe0ea");
    k.endJoint();
  }
}

// Beams on the road after dark. Drawn apart from the body, whose length is
// what the crossings measure.
export function headlights(k, x, z, angle, front = 32.4, spread = 8.8) {
  k.at(x, .54, z, angle);
  for (const s of sides) k.poolOfLight(s * spread * .8, front + 24, 26, 50, .75, "#ffdf9e");
  k.resetOrigin();
  for (const s of sides) k.halo(x + Math.cos(angle) * s * spread + Math.sin(angle) * front, 9, z - Math.sin(angle) * s * spread + Math.cos(angle) * front, 13, "#ffe2a4");
}
