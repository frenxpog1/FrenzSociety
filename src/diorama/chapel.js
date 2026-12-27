// The parish church. Residents walk the aisle, sit in the pews and marry in
// front of the altar, so those places match the anchors in spaces.js.
import { ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from "../vendor/three.module.min.js";
import { spray } from "./foliage.js";
import { casing, cushion } from "./furnishings.js";
import { archFrame, pointed, stained, windows } from "./glasswork.js";

const narra = "#6e4029", dark = "#4c2c1e", oak = "#96623c", gold = "#c99b45", bright = "#e2bb62";
const ivory = "#efe5d0", marble = "#e4ded2", stone = "#cbbda3", green = "#2f5a4e", red = "#8f2b34", wax = "#f5ecd4", iron = "#2d3133";
const sides = [-1, 1], quarter = Math.PI / 2, TAU = Math.PI * 2;

const lathe = (points, n = 20) => new LatheGeometry(points.map(p => new Vector2(...p)), n);
const baluster = lathe([[0, 0], [.5, 0], [.5, .1], [.28, .16], [.3, .3], [.48, .42], [.4, .58], [.22, .74], [.26, .84], [.5, .9], [.5, 1], [0, 1]], 12);
const stick = lathe([[0, 0], [1, 0], [.95, .12], [.35, .3], [.28, .7], [.5, .9], [.5, 1.05], [.24, 1.25], [.22, 2.6], [.45, 2.8], [.3, 3], [.7, 3.25], [.74, 3.4], [0, 3.42]], 14);
const bowl = lathe([[0, 0], [3.3, 0], [3.4, .6], [2.5, 1], [1.25, 1.7], [1.1, 4.4], [1.5, 5.2], [3.2, 6.1], [4.1, 7.6], [4.2, 8.6], [3.7, 8.6], [3.5, 7.9], [0, 7.6]], 8);

// The profile of a carved pew end: a scrolled arm, then a rising back.
const end = (() => {
  const s = new Shape();
  s.moveTo(-6, 0); s.lineTo(6.6, 0); s.lineTo(6.6, 12);
  s.bezierCurveTo(6.6, 14.2, 3.6, 14.2, 3.5, 12.2);
  s.bezierCurveTo(3.4, 9.6, 1.4, 8.7, -1.6, 8.7);
  s.bezierCurveTo(-4.4, 8.9, -6.6, 8.6, -6.4, 7);
  s.bezierCurveTo(-6.2, 5.8, -4.8, 5.8, -4.9, 4.4);
  s.bezierCurveTo(-5, 2.8, -6, 2, -6, 0);
  const shape = new ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelSize: .18, bevelThickness: .18, bevelSegments: 2, curveSegments: 8 });
  // Shape space (z, y) becomes a side view: the back faces +z.
  shape.translate(0, 0, -.55); shape.rotateY(-quarter);
  return shape;
})();

function candle(k, x, y, z, h, size = 1) {
  k.cylinder(x, y + h / 2, z, .42 * size, .46 * size, h, wax, 12);
  k.model(cushion, x, y + h + .62 * size, z, .55 * size, 1.35 * size, .55 * size, "#ffb545");
  k.model(cushion, x, y + h + .42 * size, z + .12, .3 * size, .7 * size, .4 * size, "#fff1c0");
  k.halo(x, y + h + .7, z + .6, 5.5 * size, "#ff9d45");
}

function flowers(k, x, y, z, size = 1) {
  k.cylinder(x, y + 1.5 * size, z, 1.1 * size, .65 * size, 3 * size, bright, 14);
  k.cylinder(x, y + 3.1 * size, z, 1.3 * size, 1.1 * size, .3 * size, gold, 14);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = (.7 + i * .2) * size;
    k.model(spray, x + Math.sin(a) * r, y + (4 + i % 3) * size, z + Math.cos(a) * r, 1.7 * size, 1.4 * size, 2 * size, i % 2 ? "#5a7f49" : "#44693f", a, -.3);
  }
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 15) * 2.7 * size;
    k.model(cushion, x + Math.sin(a) * r, y + (7 - r * .45 / size) * size, z + Math.cos(a) * r * .8, 1.15 * size, .85 * size, 1.15 * size, i % 4 ? "#f7f1e4" : "#e8b9b0", a);
  }
}

// A plain cross in dark wood with gilded edges. The church keeps to symbols:
// no figures of people, saints or Christ.
function cross(k, x, y, z, size) {
  const p = n => n * size;
  for (const [w, h, d, color] of [[2.5, 20, .8, bright], [1.6, 19.2, 1.2, "#8a5632"]]) {
    k.model(casing, x, y + p(10), z, p(w), p(h), p(d), color);
    k.model(casing, x, y + p(14), z, p(w + 10.6), p(w), p(d), color);
  }
  for (const [dx, dy] of [[0, 20.2], [-6.7, 14], [6.7, 14], [0, -.2]]) for (const [a, b] of [[-.9, 0], [.9, 0], [0, .9], [0, -.9]])
    k.model(cushion, x + p(dx + a), y + p(dy + b), z, p(1.5), p(1.5), p(1), bright);
  k.model(casing, x, y + p(14), z + p(.7), p(2.6), p(2.6), p(.4), bright, 0, 0, quarter / 2);
  k.ball(x, y + p(14), z + p(1), p(.6), p(.6), p(.35), red);
}

// A tall urn of lilies and palm fills each side niche.
function urn(k, x, y, z, size = 1) {
  k.model(baluster, x, y, z, 4 * size, 4.6 * size, 3.4 * size, bright);
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .3; k.model(spray, x + Math.sin(a) * 2.2 * size, y + (6 + 2.4 * Math.cos(a * 1.6)) * size, z + .3 * (i % 2), 1.7 * size, 1.5 * size, 1.4 * size, i % 2 ? "#4d7a4b" : "#6c9156", a, -.4, -a); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i / 9) * 2 * size; k.model(cushion, x + Math.sin(a) * r, y + (6.7 + Math.cos(a) * r / size * .8) * size, z + 1.1 * size, 1.25 * size, 1.25 * size, .9 * size, i % 3 ? "#fbf7ea" : "#efc3b4", a); }
}

// Fluted columns wound with a gilded vine.
function column(k, x, y, z, h, r = 1.35) {
  k.box(x, y + .7, z, r * 3, 1.4, r * 3, gold);
  k.cylinder(x, y + 1.8, z, r * 1.15, r * 1.4, .8, bright, 16);
  k.cylinder(x, y + h / 2, z, r * .9, r, h - 3, ivory, 16);
  const turns = Math.round(h / 1.1);
  for (let i = 0; i < turns; i++) {
    const a = i * .7, b = a + .7, u = y + 2.4 + (h - 5) * i / turns, v = y + 2.4 + (h - 5) * (i + 1) / turns;
    k.beam(x + r * Math.sin(a), u, z + r * Math.cos(a), x + r * Math.sin(b), v, z + r * Math.cos(b), .42, bright);
    if (i % 3 === 0) k.ball(x + r * 1.1 * Math.sin(a), u, z + r * 1.1 * Math.cos(a), .42, .42, .42, gold);
  }
  k.cylinder(x, y + h - 1.9, z, r * 1.5, r * .95, 1.8, bright, 12);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; k.ball(x + r * 1.25 * Math.sin(a), y + h - 1.6, z + r * 1.25 * Math.cos(a), .5, .8, .5, gold); }
  k.box(x, y + h - .5, z, r * 3.3, 1, r * 3.3, gold);
}

function niche(k, x, y, z, w, h, color) {
  pointed(k, x, y, z + .1, w, h, color);
  archFrame(k, x, y, z, w, h, 1, 1.5, bright);
  // A shell in the head of the arch and a bracket underneath.
  for (let i = -3; i <= 3; i++) k.beam(x, y + h - w * .62, z + .3, x + Math.sin(i * .4) * w * .36, y + h - w * .62 + Math.cos(i * .4) * w * .4, z + .3, .32, gold);
  k.box(x, y - .3, z + 1.6, w + 1.6, .9, 4, gold);
}

function retablo(k) {
  const z = -54.4, base = 5;
  // Predella, gilded panels and the tabernacle.
  k.box(0, base + 4, z + 2.6, 57, 8, 5.2, green);
  k.box(0, base + .7, z + 3, 58.4, 1.4, 6, gold);
  k.box(0, base + 8.3, z + 3, 59, .9, 6.4, gold);
  for (const x of [-22.5, -14.5, 14.5, 22.5]) {
    k.model(casing, x, base + 4.5, z + 5.3, 6, 4.8, .5, gold);
    k.model(casing, x, base + 4.5, z + 5.5, 4.8, 3.6, .4, red);
    for (let i = 0; i < 4; i++) k.model(cushion, x + Math.cos(i * quarter) * 1, base + 4.5 + Math.sin(i * quarter) * 1, z + 5.75, 1.3, 1.3, .4, bright, 0, 0, i * quarter);
  }
  // The carved field behind the niches steps up toward the middle.
  k.box(0, 20.5, z + .4, 57, 16, .9, green);
  k.box(0, 28, z + .4, 25, 25, .95, green);
  niche(k, 0, 13.8, z + .9, 15, 24.4, "#6d2430");
  for (const s of sides) niche(k, s * 19, 13.8, z + .9, 8.6, 13.6, "#28465f");
  cross(k, 0, 14.4, z + 2.4, .98);
  urn(k, -19, 14, z + 3);
  urn(k, 19, 14, z + 3);
  // Rays behind the cross.
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + .2, l = i % 2 ? 6.4 : 5; k.beam(Math.sin(a) * 2, 28 + Math.cos(a) * 2, z + 1.2, Math.sin(a) * l, 28 + Math.cos(a) * l, z + 1.2, .3, gold); }
  for (const s of sides) {
    column(k, s * 26.3, 13.6, z + 3.2, 16.2);
    column(k, s * 11.2, 13.6, z + 3.4, 21.5, 1.5);
    k.box(s * 19.8, 30.4, z + 2.8, 17, 1.4, 5, gold);
    k.box(s * 19.8, 31.6, z + 2.6, 18.4, .9, 5.6, ivory);
    for (let i = 0; i < 8; i++) k.box(s * (12.8 + i * 2), 29.5, z + 5, .9, .7, .7, bright);
    // Scrolls ease the side bays into the taller centre.
    for (let i = 0; i < 12; i++) {
      const u = i / 12, v = (i + 1) / 12, f = t => [s * (26 - 13 * t), 32.4 + 6.8 * t * t, z + 2.4];
      k.beam(...f(u), ...f(v), 1.3, bright);
    }
    for (let i = 0; i < 9; i++) { const a = i * .7, r = 2 - i * .19; k.beam(s * 25.6 + Math.cos(a) * r, 33.9 + Math.sin(a) * r, z + 2.7, s * 25.6 + Math.cos(a + .7) * (r - .19), 33.9 + Math.sin(a + .7) * (r - .19), z + 2.7, .7, gold); }
    k.model(baluster, s * 26.3, 32, z + 2.6, 2.6, 5, 2.6, bright);
  }
  k.box(0, 36, z + 3, 28, 1.5, 6, gold);
  k.box(0, 37.3, z + 2.8, 30, 1, 6.6, ivory);
  for (let i = 0; i < 13; i++) k.box(-12 + i * 2, 35, z + 5.5, .9, .7, .7, bright);
  // A broken pediment around a radiant dove.
  k.gable(0, 37.8, z + 2, 26, 7.4, 2.4, green);
  for (const s of sides) k.beam(s * 14.4, 38.2, z + 3, s * 2.4, 45, z + 3, 1.2, bright);
  for (let i = 0; i < 20; i++) { const a = i * TAU / 20; k.beam(Math.sin(a) * 2, 43 + Math.cos(a) * 2, z + 3.6, Math.sin(a) * (i % 2 ? 5.4 : 4), 43 + Math.cos(a) * (i % 2 ? 5.4 : 4), z + 3.6, .36, i % 2 ? bright : gold); }
  k.cylinder(0, 43, z + 3.8, 2.4, 2.4, .5, "#f0cf80", 24, 0, quarter);
  k.model(cushion, 0, 42.9, z + 4.3, 1.1, 2.2, .7, "#fffaf0");
  for (const s of sides) k.model(cushion, s * 1.1, 43.3, z + 4.3, 2.1, .9, .4, "#fffaf0", 0, 0, s * .45);
  // Tabernacle, veiled and domed.
  k.model(casing, 0, base + 5.4, z + 6.2, 7.2, 8, 4, bright);
  k.model(casing, 0, base + 5.2, z + 8.2, 4.4, 5.6, .5, gold);
  k.box(0, base + 5.2, z + 8.6, .4, 3.2, .3, ivory); k.box(0, base + 5.8, z + 8.6, 2, .4, .3, ivory);
}

function altar(k) {
  const z = -40.5, y = 5;
  k.box(0, y + .4, z, 31, .8, 11, stone);
  k.box(0, y + 4.4, z - .3, 26, 7.4, 7.4, marble);
  // Front arcade with a relief between slim columns.
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 8.2;
    pointed(k, x, y + 1.4, z + 3.6, 5.8, 6.2, i === 1 ? "#c9b27e" : "#c5bcae");
    archFrame(k, x, y + 1.4, z + 3.45, 5.8, 6.2, .45, .5, marble);
  }
  for (const x of [-12.4, -4.1, 4.1, 12.4]) k.model(baluster, x, y + .8, z + 4.2, 1.8, 7.4, 1.8, bright);
  k.box(0, y + 4.8, z + 3.9, .5, 3.6, .3, gold); k.box(0, y + 5.5, z + 3.9, 2.2, .5, .3, gold);
  k.box(0, y + 8.5, z, 30, 1, 10.4, marble);
  // Linen, with a lace edge hanging over the front and ends.
  k.box(0, y + 9.12, z, 30.4, .24, 10.7, "#fbf8ef");
  k.box(0, y + 8.3, z + 5.4, 30.4, 1.7, .18, "#fbf8ef");
  for (let i = 0; i < 20; i++) k.cylinder(-14.4 + i * 1.516, y + 7.45, z + 5.42, .74, .74, .16, "#fbf8ef", 14, 0, quarter);
  for (let i = 0; i < 20; i++) k.cylinder(-14.4 + i * 1.516, y + 7.45, z + 5.52, .26, .26, .1, "#cfc6b2", 8, 0, quarter);
  for (const s of sides) k.box(s * 15.25, y + 7.4, z, .18, 3.6, 10.6, "#fbf8ef");
  k.box(0, y + 9.28, z + .4, 5.4, .1, 11.2, red);
  k.box(0, y + 7.1, z + 5.58, 5.4, 4.2, .16, red);
  for (const s of sides) k.box(s * 2.4, y + 7.1, z + 5.68, .3, 4.2, .1, bright);
  k.box(0, y + 5.15, z + 5.68, 5.4, .4, .12, bright);
  for (const x of [-13, -10, 10, 13]) { k.model(stick, x, y + 9.2, z - 2.4, 1.25, 1.25, 1.25, bright); candle(k, x, y + 13.4, z - 2.4, 3.6); }
  // The open missal, chalice and paten.
  k.model(casing, -4.8, y + 9.9, z + .8, 5, .6, 3.8, dark, .2, -.24);
  for (const s of sides) k.model(casing, -4.8 + s * 1.12, y + 10.35, z + .8 - s * .2, 2.1, .42, 3.2, "#fffdf3", .2, -.24, s * .1);
  k.cylinder(2.2, y + 9.7, z + .3, .3, .85, .8, bright, 14);
  k.cylinder(2.2, y + 11, z + .3, 1, .4, 1.8, bright, 16);
  k.cylinder(4.9, y + 9.45, z + 1.2, 1.3, 1, .24, bright, 18);
  for (const s of sides) flowers(k, s * 20.5, 5, z + 1, 1.15);
}

function floor(k) {
  // Machuca-style cement tile: cream setts, dark diamonds and a woven border.
  const w = 8, d = 104 / 13;
  for (let i = 0; i < 18; i++) for (let j = 0; j < 14; j++) {
    const x = -68 + i * w, z = -51 + j * d, edge = i === 0 || i === 17 || j === 13;
    if (z > 54) continue;
    k.box(x, 1.62, z, w - .14, .12, d - .14, edge ? "#6f8f82" : (i + j) % 2 ? "#dccfb4" : "#cfc0a3");
    if (edge) { k.box(x, 1.7, z, 3.4, .06, 3.4, "#e2d6bd", quarter / 2); k.box(x, 1.75, z, 1.7, .05, 1.7, "#a44f3f", quarter / 2); }
    else if (i < 17 && j < 12) { k.box(x + w / 2, 1.7, z + d / 2, 2.7, .06, 2.7, "#a44f3f", quarter / 2); k.box(x + w / 2, 1.74, z + d / 2, 1.15, .05, 1.15, "#e2d6bd", quarter / 2); }
  }
  // The runner stops at the sanctuary steps.
  k.box(0, 1.84, 15, 25, .18, 77, red);
  for (const s of sides) {
    k.box(s * 11.3, 1.95, 15, .7, .06, 77, bright);
    k.box(s * 9.9, 1.95, 15, .3, .06, 77, bright);
  }
  for (let i = 0; i < 9; i++) { k.box(0, 1.95, -18 + i * 8.4, 3, .05, 3, gold, quarter / 2); k.box(0, 1.99, -18 + i * 8.4, 1.7, .05, 1.7, red, quarter / 2); }
}

function sanctuary(k) {
  k.box(0, 2.45, -39.9, 92, 1.7, 30.2, stone);
  k.box(0, 3.2, -39.9, 92.6, .3, 30.8, marble);
  k.box(0, 4.05, -42, 76, 1.6, 25.6, stone);
  k.box(0, 4.85, -42, 76.8, .3, 26.2, marble);
  k.box(0, 5.03, -33.6, 22, .12, 7.6, red);
  for (const s of sides) k.box(s * 10.2, 5.1, -33.6, .5, .06, 7.6, bright);
  // Communion rails leave the middle open for the couple and the arch.
  for (const s of sides) {
    k.box(s * 33.5, 3.7, -26.6, 22, .6, 2, narra);
    k.model(casing, s * 33.5, 9.3, -26.6, 23.4, .9, 2.4, oak);
    for (let i = 0; i < 9; i++) k.model(baluster, s * (24.7 + i * 2.2), 4, -26.6, 1.7, 5, 1.7, ivory);
    for (const x of [22.8, 44.2]) { k.box(s * x, 6.6, -26.6, 1.8, 6.4, 2.2, narra); k.ball(s * x, 10.7, -26.6, 1, 1, 1, bright); }
  }
  // Ambo on the left with an open book, paschal candle on the right.
  k.cylinder(-32, 5.6, -34.5, 3, 3.4, 1.2, narra, 8);
  k.cylinder(-32, 9.4, -34.5, 1.8, 2.3, 6.6, oak, 8);
  k.model(casing, -32, 13.4, -34.3, 7.6, .8, 5.4, narra, 0, .38);
  for (const s of sides) k.model(casing, -32 + s * 1.5, 14.05, -34.3, 2.9, .5, 3.8, "#fffdf3", 0, .38, s * .1);
  k.box(-32, 9.6, -32.3, 3, 4.6, .2, green); k.box(-32, 7.5, -32.2, 3, .4, .2, bright);
  k.model(stick, 32, 5, -35.5, 2.1, 2.1, 2.1, bright);
  candle(k, 32, 12, -35.5, 9, 1.7);
  k.box(32, 16, -34.7, .3, 2.4, .1, red); k.box(32, 16.4, -34.7, 1.1, .3, .1, red);
}

function pew(k, x, z) {
  const w = 38;
  for (const s of sides) {
    k.model(end, x + s * w / 2, 1.7, z, 1, .77, 1, narra);
    // A quatrefoil carved into each outer face.
    for (let i = 0; i < 4; i++) k.cylinder(x + s * (w / 2 + .72), 5 + Math.sin(i * quarter) * .9, z + 1.6 + Math.cos(i * quarter) * .9, .85, .85, .2, oak, 14, 0, 0, quarter);
  }
  k.model(casing, x, 4.4, z - .4, w - 1, .9, 9.2, oak);
  k.box(x, 3.4, z - 3.6, w - 1, 2.2, .5, narra);
  k.model(cushion, x, 4.85, z - .6, w - 2.4, .9, 8, "#9a3a3a");
  for (let i = -3; i <= 3; i++) k.box(x + i * 5.1, 5.28, z - .6, .12, .08, 7, "#742a2d");
  // Raked back: rails, sunk panels and a rounded top.
  k.box(x, 7.5, z + 4.7, w - 1, 4.8, .55, narra);
  for (let i = -3; i <= 3; i++) k.model(casing, x + i * 5.2, 7.5, z + 5.1, 4.3, 3.4, .5, oak);
  for (let i = -3; i <= 3; i++) k.model(casing, x + i * 5.2, 7.5, z + 4.3, 4.3, 3.4, .5, oak);
  k.model(casing, x, 10.3, z + 4.8, w, 1.2, 2, oak);
  // Book ledge and padded kneeler for the row behind.
  k.box(x, 7.1, z + 6.7, w - 3, .4, 2.4, narra);
  k.box(x, 7.7, z + 7.8, w - 3, .9, .3, narra);
  for (let i = 0; i < 6; i++) {
    const u = x - 14.6 + i * 5.7 + Math.sin(i * 9 + z) * .8;
    k.model(casing, u, 7.9, z + 6.7, 2.3, 1.3, .7, [red, green, "#2d4766"][(i + (x > 0 ? 1 : 0)) % 3], .08 * Math.sin(i * 7), -.2);
  }
  k.model(cushion, x, 3, z + 9.4, w - 4, 1.2, 2.6, "#7d3033");
  for (const s of sides) k.box(x + s * (w / 2 - 4), 2.2, z + 9.4, .8, 1.2, 2.2, dark);
  k.shade(x, z + 1, w / 2 + 2, 8.5, .36, 1.8);
}

function walls(k) {
  // Pilasters carry a gilded cornice, with a stone dado behind the pews.
  for (const x of [-68, -49, -30, 30, 49, 68]) {
    k.box(x, 15.5, -54.2, 3, 26, 1.6, stone);
    k.box(x, 3.6, -53.9, 4.2, 3.6, 2.6, marble);
    k.box(x, 26.4, -53.8, 4.4, 1.6, 2.8, bright);
  }
  for (const s of sides) k.box(s * 50, 28.3, -54, 41, .8, 1.6, bright);
  k.box(-71, 28.3, 0, 1.6, .8, 108, bright);
  for (const z of [-51, -17, 17, 51]) {
    k.box(-71.2, 15.5, z, 1.6, 26, 3, stone);
    k.box(-70.9, 3.6, z, 2.6, 3.6, 4.2, marble);
    k.box(-70.8, 26.4, z, 2.8, 1.6, 4.4, bright);
  }
  const glass = [[-59, 0], [-39.5, 1], [39.5, 2], [59, 3]];
  for (const [x, i] of glass) stained(k, x, 11.6, -53.9, 11.2, 15.2, { colors: windows[i], frame: marble, thick: 1.1 });
  [-34, 0, 34].forEach((z, i) => stained(k, -71, 11.6, z, 11.2, 15.2, { colors: windows[(i * 2 + 1) % 4], frame: marble, thick: 1.1, ry: quarter }));
  // Small gilded plaques between the windows.
  [-24.5, -10, 10, 24.5].forEach(z => {
    k.model(casing, -71, 18, z, .9, 7.4, 5.6, narra);
    k.box(-70.5, 18, z, .3, 6, 4.3, "#b9a67c");
    k.box(-70.8, 22.6, z, .5, 2.6, .5, bright); k.box(-70.8, 23, z, .5, .5, 1.6, bright);
    // Each plaque carries a raised cross and a few laurel leaves.
    k.box(-70.2, 18.3, z, .4, 3.6, .6, dark); k.box(-70.2, 19, z, .4, .6, 2.2, dark);
    for (const s of sides) for (let n = 0; n < 3; n++) k.model(cushion, -70.2, 16.1 + n * .5, z + s * (.6 + n * .5), .3, .4, .8, bright, 0, s * .6);
  });
  // Lanterns on brackets wash the walls after dark.
  for (const [x, z, ax, az] of [[-49, -51.6, 0, 1], [49, -51.6, 0, 1], [-68.6, -17, 1, 0], [-68.6, 17, 1, 0]]) {
    k.beam(x - ax * 1.9, 22, z - az * 1.9, x + ax, 22.6, z + az, .5, iron);
    k.cylinder(x + ax, 21.7, z + az, .4, 1.5, 1.2, iron, 6);
    k.glass(x + ax, 19.6, z + az, 1.9, 3, 1.9, "#fff0ba");
    for (const u of sides) for (const v of sides) k.box(x + ax + u, 19.6, z + az + v, .24, 3.2, .24, iron);
    k.cylinder(x + ax, 17.8, z + az, 1.5, .8, .6, iron, 6);
  }
}

function devotions(k) {
  // Tiered votive candles before a small standing cross in the left corner.
  k.box(-58, 6.4, -46, 10, 9.6, 6, narra);
  k.box(-58, 11.6, -46, 11.4, .9, 7.2, oak);
  cross(k, -58, 12.4, -46.5, .56);
  for (const s of sides) flowers(k, -58 + s * 4, 12, -45.6, .62);
  for (let j = 0; j < 3; j++) {
    k.box(-58, 3.6 + j * 1.6, -37.2 - j * 1.9, 13, .4, 2, iron);
    for (let i = 0; i < 7; i++) {
      const x = -63.1 + i * 1.7, lit = (i * 3 + j * 5) % 4;
      k.cylinder(x, 4.5 + j * 1.6, -37.2 - j * 1.9, .62, .5, 1.3, i % 2 ? "#b33a34" : "#d98a3a", 12);
      if (lit) { k.model(cushion, x, 5.6 + j * 1.6, -37.2 - j * 1.9, .45, 1, .45, "#ffc55a"); if (lit === 1) k.halo(x, 5.6 + j * 1.6, -36.6 - j * 1.9, 5, "#ff9d45"); }
    }
  }
  for (const s of sides) k.beam(-58 + s * 6, 1.8, -36.4, -58 + s * 6, 7.4, -41.4, .5, iron);
  flowers(k, -66, 1.7, -41, 1);
  // The font has an oak lid propped beside it and still water inside.
  k.cylinder(57, 2.2, -40, 7.2, 7.8, 1.2, stone, 8, Math.PI / 8);
  k.cylinder(57, 3.2, -40, 5.8, 6.2, .9, marble, 8, Math.PI / 8);
  k.model(bowl, 57, 3.6, -40, 1.25, 1.12, 1.25, marble);
  k.cylinder(57, 12.7, -40, 4.5, 4.5, .12, "#7fb0b5", 20);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .4; k.ball(57 + Math.sin(a) * 4.9, 11.4, -40 + Math.cos(a) * 4.9, .5, .5, .5, gold); }
  k.model(casing, 63.6, 13.4, -52, 1.4, 1, 1.4, gold);
  flowers(k, 66, 1.7, -47, 1.05);
  flowers(k, 48, 1.7, -50, .95);
  // Holy water stoups inside the door and a table of parish leaflets.
  for (const s of sides) {
    k.model(baluster, s * 17.5, 1.7, 51.4, 3, 7.4, 3, marble);
    k.cylinder(s * 17.5, 9.7, 51.4, 2.2, 1, 1.4, marble, 16);
    k.cylinder(s * 17.5, 10.42, 51.4, 1.8, 1.8, .08, "#7fb0b5", 16);
  }
  // Sanctuary lamp on a tall bracket.
  k.beam(-36.5, 5, -47, -36.5, 24, -47, .6, bright); k.beam(-36.5, 24, -47, -33.4, 24, -47, .5, bright);
  k.beam(-33.4, 24, -47, -33.4, 20.6, -47, .16, bright);
  k.cylinder(-33.4, 19.2, -47, 1.2, .7, 2.4, "#c8352f", 14); k.cylinder(-33.4, 20.5, -47, 1.35, 1.35, .3, bright, 14);
  k.halo(-33.4, 19.4, -45.6, 9, "#ff5a3a");
}

export function dressChurch(k) {
  floor(k);
  walls(k);
  sanctuary(k);
  retablo(k);
  altar(k);
  devotions(k);
  for (const z of [-7, 17, 41]) for (const x of [-35, 35]) pew(k, x, z);
  for (const [x, z, w, d] of [[0, -38, 74, 40], [-58, -36, 34, 30]]) k.poolOfLight(x, z, w, d, 5.2, "#ffb763");
  for (const [x, z] of [[-38, 4], [38, 4], [0, 26]]) k.poolOfLight(x, z, 84, 76, 2.05, "#ffbe78");
}
