// Leaves with real outlines, for close-ups the shared leaf masses cannot carry.
// Each geometry is one color, so instances share a batch.
import { mold, range, skin } from "./bake.js";
import { nub as cushion } from "./furnishings.js";
import { SphereGeometry } from "../vendor/three.module.min.js";
const TAU = Math.PI * 2;
const petal = new SphereGeometry(.5, 5, 3);
const both = draw => mold(k => draw((rows, color = "PAINT") => { k.model(skin(rows), 0, 0, 0, 1, 1, 1, color); k.model(skin(rows, { flip: true }), 0, -.012, 0, 1, 1, 1, color); }, k), true)[0][1];

// Root at the origin, arching out along +z to length 1.
const arc = (t, lift, droop) => [lift * Math.sin(t * 1.7) - droop * t * t, t];
export const blade = both(sheet => sheet(range(0, 1, 5).map(t => { const [y, z] = arc(t, .5, .34), w = .17 * Math.sin(Math.PI * Math.min(1, t * .92 + .08)) ** .8; return [-w, 0, w].map((x, i) => [x, y + Math.abs(i - 1) * .07, z]); })));
export const paddle = both(sheet => sheet(range(0, 1, 8).map(t => { const [y, z] = arc(t, .72, .42), w = t < .16 ? .012 : .19 * Math.sin(Math.PI * Math.min(1, (t - .1) / .92)) ** .6; return [-w, 0, w].map((x, i) => [x, y + Math.abs(i - 1) * .06, z]); })));
export const frond = both(sheet => {
  sheet(range(0, 1, 6).map(t => { const [y, z] = arc(t, .5, .5); return [[-.013, y, z], [.013, y, z]]; }));
  for (let i = 1; i < 14; i++) for (const s of [-1, 1]) {
    const t = i / 14, [y, z] = arc(t, .5, .5), l = .34 * Math.sin(Math.PI * (t * .82 + .14)) ** .8;
    sheet([0, 1].map(u => { const w = .032 * (1 - u * .8); return [[s * l * u, y - .13 * u * u, z + .16 * u - w], [s * l * u, y - .13 * u * u, z + .16 * u + w]]; }));
  }
});
const heart = both(sheet => sheet(range(0, 1, 8).map(t => { const w = .36 * Math.sin(Math.PI * Math.min(1, t * .86 + .1)) ** .7; return [-w, 0, w].map((x, i) => [x, .3 * Math.sin(t * 1.4) - .25 * t * t + (i === 1 ? -.03 : 0), t]); })));

export function rosette(k, shape, x, y, z, size, count, color, { tilt = 0, spin = 0, layers = 1, alt } = {}) {
  for (let j = 0; j < layers; j++) for (let i = 0; i < count; i++) {
    const a = spin + i * TAU / count + j * .5, s = size * (1 - j * .24) * (.9 + .16 * Math.sin(i * 5.3 + spin));
    k.model(shape, x, y + j * size * .1, z, s, s, s, alt && (i + j) % 2 ? alt : color, a, -tilt - j * .34);
  }
}
export function palmTree(k, x, z, h, seed = 0) {
  const bend = 1.4 * Math.sin(seed * 3), at = t => [x + bend * t * t * 1.6, h * t, z + Math.cos(seed) * t * t * 1.4];
  for (let i = 0; i < 9; i++) { const a = at(i / 9), b = at((i + 1) / 9); k.cylinder((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, .75 - i * .03, .98 - i * .04, h / 9 + .2, i % 2 ? "#8b6b4a" : "#7a5b3e", 10); }
  const [u, v, w] = at(1);
  rosette(k, frond, u, v, w, h * .5, 9, "#4b7c3f", { spin: seed, layers: 2, alt: "#6a9a4a" });
  for (let i = 0; i < 5; i++) k.ball(u + Math.sin(i * 1.3) * .9, v - .5, w + Math.cos(i * 1.3) * .9, .6, .7, .6, "#c78d3d");
}
export function banana(k, x, z, h, seed = 0) {
  k.cylinder(x, h * .3, z, .7, 1.05, h * .6, "#8aa05a", 12); k.cylinder(x, h * .3, z, .76, .9, h * .34, "#a48a55", 12);
  rosette(k, paddle, x, h * .56, z, h * .62, 7, "#5d9a45", { spin: seed, tilt: .3, alt: "#7bb353" });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.model(cushion, x + .9 + Math.sin(a) * .55, h * .52 - j * .8, z + 1 + Math.cos(a) * .55, .42, 1.3, .42, "#e0c24b", a, -.4); }
}
export function monstera(k, x, z, size, color = "#3e7a45", y = 1.6) {
  for (let i = 0; i < 8; i++) { const a = i * 2.4, r = .35 + .12 * (i % 3), h = size * (.5 + .1 * (i % 4)); k.beam(x, y, z, x + Math.sin(a) * size * r, y + h, z + Math.cos(a) * size * r, .14, "#5d7a3c"); k.model(heart, x + Math.sin(a) * size * r, y + h, z + Math.cos(a) * size * r, size * .62, size * .62, size * .62, i % 2 ? color : "#5a9450", a, .25); }
}
// Cut flowers and bedding plants, baked with fixed petal colors.
export const bloom = petals => mold(k => {
  k.rod([0, 0, 0], [0, 1, 0], .035, "#5b8a45", 5); k.model(blade, 0, .1, 0, .7, .7, .55, "#5f9148", 1); k.model(blade, 0, .1, 0, .7, .7, .5, "#5f9148", 4);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.model(petal, Math.sin(a) * .15, 1.08, Math.cos(a) * .15, .2, .12, .26, petals, a, -.4); }
  k.ball(0, 1.12, 0, .08, .07, .08, "#eabf4a");
}, true);
export const tulip = petals => mold(k => {
  k.rod([0, 0, 0], [0, 1, 0], .035, "#6a9a4d", 5); for (const a of [.4, 3.4]) k.model(blade, 0, 0, 0, .8, 1.3, .4, "#6fa052", a, -.5);
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; k.model(petal, Math.sin(a) * .09, 1.13, Math.cos(a) * .09, .19, .36, .15, petals, a, .12); }
}, true);
