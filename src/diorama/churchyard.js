// The town graveyard. Twelve plots keep their positions for memorials. The
// stones differ, and age shows as moss, lichen and settled earth.
import { ExtrudeGeometry, Shape } from "../vendor/three.module.min.js";
import { cast, mold } from "./bake.js";
import { bough } from "./foliage.js";
import { block as casing, nub as cushion } from "./furnishings.js";
import { blade, bloom, rosette } from "./plants.js";

const sides = [-1, 1], TAU = Math.PI * 2, quarter = Math.PI / 2;
const stone = "#a9a294", pale = "#c9c3b4", dark = "#7d786d", iron = "#262c2e", moss = "#6d7f4a", lichen = "#b3ad74", gravel = "#b7a98d", brass = "#b98f45";
const wave = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
const white = bloom("#fbf5ea"), pink = bloom("#e3a3ae"), yellow = bloom("#e9bf4d");

function slab(draw) {
  const s = new Shape(); draw(s); s.closePath();
  return new ExtrudeGeometry(s, { depth: 2.3, bevelEnabled: true, bevelSize: .32, bevelThickness: .32, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, -1.15);
}
const profiles = [
  slab(s => { s.moveTo(-4.6, 0); s.lineTo(4.6, 0); s.lineTo(4.6, 10); s.bezierCurveTo(4.6, 16.2, -4.6, 16.2, -4.6, 10); }),
  slab(s => { s.moveTo(-4.4, 0); s.lineTo(4.4, 0); s.lineTo(4.4, 10); s.bezierCurveTo(4.4, 12.6, 2.4, 14.6, 0, 16.6); s.bezierCurveTo(-2.4, 14.6, -4.4, 12.6, -4.4, 10); }),
  slab(s => { s.moveTo(-4.7, 0); s.lineTo(4.7, 0); s.lineTo(4.7, 11.6); s.bezierCurveTo(4.4, 13.4, 3.2, 12.2, 2.9, 13.2); s.bezierCurveTo(2.2, 15.4, -2.2, 15.4, -2.9, 13.2); s.bezierCurveTo(-3.2, 12.2, -4.4, 13.4, -4.7, 11.6); }),
  slab(s => { s.moveTo(-5, 0); s.lineTo(5, 0); s.lineTo(5, 8.6); s.lineTo(0, 10.8); s.lineTo(-5, 8.6); }),
];

function inscription(k, x, y, z, n) {
  k.box(x, y + 2.7, z, .5, 2.8, .16, dark); k.box(x, y + 3.2, z, 1.9, .5, .16, dark);
  for (let i = 0; i < 4; i++) k.box(x, y - i * 1.05, z, [5, 3.6, 5.6, 2.8][(i + n) % 4], .3, .12, dark);
}
const candle = mold(k => { k.cylinder(0, .9, 0, .62, .52, 1.8, "#9d3a30", 14); k.cylinder(0, 1.85, 0, .66, .66, .14, brass, 14); k.model(cushion, 0, 2.35, 0, .3, .8, .3, "#ffbf5a"); }, true);
const vase = mold(k => { k.cylinder(0, .8, 0, .8, .5, 1.6, "#d9d3c3", 14); k.cylinder(0, 1.7, 0, .95, .8, .3, "#d9d3c3", 14); }, true);

function plot(k, u, v, n, memorial) {
  const kind = memorial ? 0 : n % 6, tilt = memorial ? 0 : (wave(n) - .5) * .09, face = v - 7.36;
  // A kerbed grave with a planted or gravelled bed.
  k.box(u, 1, v, 14, 1.6, 21, memorial ? pale : n % 2 ? stone : pale); k.box(u, 1.74, v + 1.6, 11.4, .16, 15.8, memorial ? "#b9b2a2" : n % 3 ? "#5d6b3d" : gravel);
  k.box(u, 2.2, v - 9, 12.6, 1.4, 4.6, stone);
  if (kind < 4) {
    const h = [2.4, 2.4, 2.4, 2.4][kind];
    k.model(profiles[kind], u, h, v - 9, 1, 1, 1, kind % 2 ? pale : "#bcb5a6", 0, tilt, tilt * .6);
    if (memorial) { k.box(u, 10, v - 7.45, 1, 6, .4, "#8b8578"); k.box(u, 11, v - 7.45, 4, 1, .4, "#8b8578"); }
    else inscription(k, u, kind === 3 ? 6.8 : 9.2, face - .1, n);
  } else if (kind === 4) {
    // A plain ring cross on a stepped base.
    k.model(casing, u, 4, v - 9, 7, 2.4, 3.6, stone); k.model(casing, u, 12.4, v - 9, 2.1, 15.4, 1.9, pale); k.model(casing, u, 15.2, v - 9, 8.6, 2.1, 1.9, pale);
    for (let i = 0; i < 20; i++) { const a = i * TAU / 20, b = a + TAU / 20; k.beam(u + 3 * Math.cos(a), 15.2 + 3 * Math.sin(a), v - 9, u + 3 * Math.cos(b), 15.2 + 3 * Math.sin(b), v - 9, .95, "#bdb6a6"); }
  } else {
    k.model(casing, u, 4.6, v - 9, 6.4, 3.6, 5, stone); k.cylinder(u, 13, v - 9, 1.6, 2.7, 13.4, pale, 4, quarter / 2); k.cylinder(u, 20.8, v - 9, .05, 1.6, 2.4, pale, 4, quarter / 2); inscription(k, u, 4.4, v - 6.45, n);
  }
  // Moss gathers at the foot, lichen on the shoulders.
  for (let i = 0; i < 7; i++) k.model(cushion, u - 5.6 + i * 1.9 + wave(n + i), 2.6 + wave(i + n) * .5, v - 6.6 + wave(n * 3 + i) * .5, 1.7, .7 + wave(i) * .7, .9, i % 3 ? moss : "#82925a", i);
  if (!memorial) for (let i = 0; i < 4; i++) k.model(cushion, u + (wave(n * 5 + i) - .5) * 6.6, 6 + wave(n + i * 7) * 6, v - 7.62, 1.2, .9, .12, i % 2 ? lichen : "#8f9665");
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; k.model(blade, u + s * (7.2 + wave(i + n) * .7), .5, v - 9 + i * 1.8, 1.3, 3.2, 1.8, i % 3 ? "#6d8a45" : "#84a052", s * quarter + wave(i) - .5, -.7); }
  if (memorial) return;
  if (n % 3) for (let i = 0; i < 12; i++) cast(k, [white, pink, yellow][(n + i % 2) % 3], u - 4 + i % 4 * 2.7, 1.7, v - 3 + Math.floor(i / 4) * 4.4 + wave(i + n), { scale: 1.8 + wave(i) * .7, ry: i });
  for (const s of sides) {
    if ((n + (s > 0 ? 1 : 0)) % 2) cast(k, candle, u + s * 5.2, 2.9, v - 7.7, { scale: .9 });
    else { cast(k, vase, u + s * 4.9, 2.9, v - 7.6); for (let i = 0; i < 6; i++) cast(k, i % 2 ? white : [pink, yellow][n % 2], u + s * 4.9 + Math.sin(i) * .4, 4.3, v - 7.6 + Math.cos(i) * .4, { scale: 2, ry: i, rx: .2 * Math.sin(i * 2), rz: .24 * Math.cos(i * 2) }); }
  }
}

function railing(k, ax, az, bx, bz) {
  const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 2.5);
  for (const y of [9.4, 14.6]) k.beam(ax, y, az, bx, y, bz, .36, iron);
  for (let i = 1; i < n; i++) { const u = ax + (bx - ax) * i / n, v = az + (bz - az) * i / n; k.cylinder(u, 12.2, v, .17, .17, 7.4, iron, 6); k.cylinder(u, 16.6, v, .02, .36, 1.5, iron, 6); }
}
function pier(k, x, z, h = 13) {
  k.box(x, h / 2, z, 5.4, h, 5.4, stone); k.box(x, .9, z, 6.6, 1.8, 6.6, dark); k.box(x, h + .5, z, 6.8, 1, 6.8, pale); k.cylinder(x, h + 2.2, z, .6, 4.4, 2.6, pale, 4, quarter / 2); k.ball(x, h + 4.2, z, 1.4, 1.4, 1.4, pale);
}
function frangipani(k, x, z, h, seed) {
  // Kalachuchi: bare forked limbs with leaves and blossom only at the tips.
  const grow = (p, a, up, l, d, w) => {
    const q = [p[0] + Math.sin(a) * l * (1 - up), p[1] + l * up, p[2] + Math.cos(a) * l * (1 - up)];
    k.limbs.push([p, q, w]);
    if (!d) { k.tips.push(q); return; }
    for (let i = 0; i < 3; i++) grow(q, a + (i - 1) * 1.5 + wave(seed + d * 7 + i) * .8, .52 + .12 * wave(seed + i + d), l * .74, d - 1, w * .7);
  };
  k.limbs = []; k.tips = []; grow([x, 0, z], seed, .92, h * .34, 3, h * .062);
  for (const [p, q, w] of k.limbs) { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; k.cylinder((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, w * .72, w, Math.hypot(...d) + w * .6, "#9a8b7c", 9, Math.atan2(d[0], d[2]), Math.atan2(Math.hypot(d[0], d[2]), d[1])); }
  k.tips.forEach((q, i) => {
    rosette(k, blade, ...q, h * .16, 7, "#55843f", { spin: i, tilt: .25, alt: "#74a14f" });
    if (i % 2) for (let j = 0; j < 4; j++) { const a = j * 1.6 + i; for (let n = 0; n < 5; n++) k.model(cushion, q[0] + Math.sin(a) * 1.1 + .4 * Math.sin(n * 1.26), q[1] + 1.1, q[2] + Math.cos(a) * 1.1 + .4 * Math.cos(n * 1.26), .5, .22, .85, "#fdf6e6", n * 1.26, -.3); k.ball(q[0] + Math.sin(a) * 1.1, q[1] + 1.2, q[2] + Math.cos(a) * 1.1, .2, .16, .2, "#f0c04e"); }
  });
  delete k.limbs; delete k.tips;
  k.shade(x, z, h * .5, h * .45, .3, .56);
}
function cypress(k, x, z, h) { k.cylinder(x, 2, z, .7, .9, 4, "#5f4a38", 8); for (let i = 0; i < 9; i++) { const t = i / 9; k.model(bough, x + Math.sin(i * 2) * .3, 3.4 + h * t, z + Math.cos(i * 2) * .3, 4.1 * Math.sin(Math.PI * (.24 + t * .72)) + .5, h * .12, 4 * Math.sin(Math.PI * (.24 + t * .72)) + .5, i % 2 ? "#34573a" : "#3f6743", i); } k.shade(x, z, 7, 7, .32, .56); }

export function churchyard(k, x, z) {
  k.box(x, .25, z, 145, .5, 112, "#7f9a5e");
  // A gravel walk with worn stone edging and a small turning circle.
  k.box(x, .56, z, 15, .3, 112, gravel);
  for (let i = 0; i < 24; i++) for (const s of sides) k.model(casing, x + s * 8.1, .8, z - 53 + i * 4.6, 1.5, .9, 4.1, i % 3 ? stone : "#959082", wave(i + s) * .1);
  for (let i = 0; i < 90; i++) k.box(x + (wave(i) - .5) * 13.6, .74, z + (wave(i + 40) - .5) * 108, .7, .1, .55, i % 2 ? "#a19377" : "#cbbfa3", i);
  k.cylinder(x, .72, z - 40, 13, 13, .24, gravel, 36);
  // Low walls, coping, piers and railings.
  for (const s of sides) {
    k.box(x + s * 70, 3.4, z, 3.6, 6.8, 112, stone); k.box(x + s * 70, 7.1, z, 4.8, .8, 112.6, pale);
    k.box(x + s * 42, 3.4, z + 54, 53, 6.8, 3.6, stone); k.box(x + s * 42, 7.1, z + 54, 53, .8, 4.8, pale);
    for (const dz of [-54, -18, 18, 54]) pier(k, x + s * 70, z + dz);
    for (let i = -1; i < 2; i++) railing(k, x + s * 70, z + i * 36 - 15.4, x + s * 70, z + i * 36 + 15.4);
    pier(k, x + s * 42, z + 54); pier(k, x + s * 14, z + 54, 19);
    railing(k, x + s * 17, z + 54, x + s * 39.4, z + 54); railing(k, x + s * 44.6, z + 54, x + s * 67.4, z + 54);
    // Wrought gates stand open under an iron overthrow.
    for (let i = 0; i <= 6; i++) { const u = x + s * 11.2, v = z + 54 + i * 1.75, h = 14.6 + 2.6 * Math.sin(i / 6 * Math.PI / 2); k.cylinder(u - s * i * .3, 1.4 + h / 2, v, i % 6 ? .2 : .42, i % 6 ? .2 : .42, h, iron, 7); k.cylinder(u - s * i * .3, 1.8 + h, v, .02, .4, 1.4, iron, 6); }
    for (const y of [3, 9.4, 14]) k.beam(x + s * 11.2, y, z + 54, x + s * 9.4, y, z + 64.5, .4, iron);
    k.beam(x + s * 14, 20, z + 54, x + s * 14, 26, z + 54, .7, iron); k.cylinder(x + s * 14, 24.4, z + 56.2, 1.7, 1.2, 3, iron, 6); k.glass(x + s * 14, 24.4, z + 56.4, 1.9, 2.4, 1.9, "#fff0ba");
  }
  k.box(x, 3.4, z - 54, 141, 6.8, 3.6, stone); k.box(x, 7.1, z - 54, 141, .8, 4.8, pale);
  for (const dx of [-35, 0, 35]) pier(k, x + dx, z - 54); for (const dx of [-52.5, -17.5, 17.5, 52.5]) railing(k, x + dx - 14.6, z - 54, x + dx + 14.6, z - 54);
  for (let i = 0; i < 18; i++) { const a = i * Math.PI / 18, b = a + Math.PI / 18; for (const r of [14, 11.6]) k.beam(x + r * Math.cos(a), 24.6 + r * .52 * Math.sin(a), z + 54, x + r * Math.cos(b), 24.6 + r * .52 * Math.sin(b), z + 54, .5, iron); if (i % 2) k.beam(x + 11.6 * Math.cos(a), 24.6 + 6 * Math.sin(a), z + 54, x + 14 * Math.cos(a), 24.6 + 7.3 * Math.sin(a), z + 54, .28, iron); }
  k.box(x, 25.2, z + 54.2, 23, 3.8, .7, iron); k.sign(x, 25.2, z + 54.7, 22, 3.1, "TOWN GRAVEYARD", "#262c2e", "#e2cd98", 0, false);
  let n = 0;
  for (const s of sides) for (const dx of [27, 51]) for (const dz of [-32, -3, 26]) plot(k, x + s * dx, z + dz, n += 1, s < 0 && dx === 27 && dz === -3);
  // Trees, seats, a sundial at the end of the walk, and leaf litter.
  frangipani(k, x - 62, z + 41, 27, 1); frangipani(k, x + 62, z - 44, 29, 4);
  for (const [dx, dz, h] of [[-63, -46, 25], [62, 45, 23], [-14, -47, 21], [14, -47, 21]]) cypress(k, x + dx, z + dz, h);
  k.cylinder(x, 1.6, z - 41, 4.4, 4.9, 1.8, stone, 8); k.cylinder(x, 5.4, z - 41, 1.4, 2, 6, pale, 12); k.cylinder(x, 8.8, z - 41, 3, 2, 1, pale, 20); k.cylinder(x, 9.4, z - 41, 2.6, 2.6, .16, brass, 24); k.beam(x, 9.4, z - 42.4, x, 11.4, z - 40, .24, brass);
  for (const s of sides) { const u = x + s * 11.8, v = z + 40; for (const d of [-3.6, 3.6]) k.model(casing, u, 1.9, v + d, 3, 3, 1.4, stone); k.model(casing, u, 3.9, v, 3.8, 1, 11, pale); }
  for (let i = 0; i < 70; i++) { const u = (wave(i + 7) - .5) * 134, v = (wave(i + 71) - .5) * 100; if (Math.abs(u) < 9) continue; if (i % 2) for (let j = 0; j < 3; j++) k.model(blade, x + u, .45, z + v, 1, 2.6, 1.6, j ? "#6f9146" : "#8aa856", i + j * 2, -.6); else k.model(cushion, x + u, .66, z + v, 1.1, .14, .7, ["#b98a3e", "#a5623a", "#c9b46a"][i % 3], i); }
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; k.model(bough, x + s * 67.4, 1.8 + wave(i) * 4, z - 48 + i * 6, 1.4, 2.4 + wave(i + 3) * 2, 3, i % 3 ? "#456b3b" : "#5a7f45", i); }
}
