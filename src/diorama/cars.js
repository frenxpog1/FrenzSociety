// Cars, the patrol car, the owner-type jeep and the bicycle. Bodies are lofted
// from sections and baked, with doors, wheels and lamps left free to move.
// Local +Z is forward and +X is the driver's side. Seats live in vehicles.js.
import { LatheGeometry, Vector2 } from "../vendor/three.module.min.js";
import { cast, mold, range, skin } from "./bake.js";
import { casing } from "./furnishings.js";

const sides = [-1, 1], quarter = Math.PI / 2, TAU = Math.PI * 2;
const chrome = "#cdd8da", bright = "#f4f9f8", steel = "#9fadb1", dark = "#22282b", rubber = "#1b1f21", seam = "#1c2428";
const tan = "#a8754c", hide = "#8a5a38", cream = "#f4e8cc", amber = "#f0a231", ruby = "#a3262a", navy = "#17365a", white = "#eef0ea", gold = "#e0ad45";
const put = (k, shape, color, x = 0) => k.model(shape, x, 0, 0, 1, 1, 1, color);

// ---- Shared form --------------------------------------------------------
// The flank bows out a little between sill and waist.
const flank = (w, y, sill, waist) => w * (.955 + .045 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - sill) / (waist - sill)))));
function section(z, { w, sill, top, nose, tail, axles, reach }) {
  const over = Math.max(0, (z - nose + 5.5) / 5.5, (-z + tail + 5.5) / 5.5);
  const half = w * (1 - .13 * over ** 2.4), high = top(z) - .9 * over ** 5;
  const near = axles.find(a => Math.abs(z - a) < reach), base = near == null ? sill : Math.max(sill, 3.3 + Math.sqrt(reach ** 2 - (z - near) ** 2));
  const r = 1.35, right = [
    ...range(Math.min(base, high - r - .1), high - r, 7).map(y => [flank(half, y, sill, high), y, z]),
    ...range(0, quarter, 5).slice(1).map(a => [flank(half, high - r, sill, high) - r * (1 - Math.cos(a)), high - r + r * Math.sin(a), z]),
  ];
  const edge = right.at(-1)[0];
  const over_ = range(edge, -edge, 12).slice(1, -1).map(x => [x, high + .42 * (1 - (x / edge) ** 2), z]);
  return [...right, ...over_, ...right.map(([x, y]) => [-x, y, z]).reverse()];
}
// A bonnet or boot between two stations, closed at the bumper end.
function deck(k, from, to, form, color) {
  const rows = range(from, to, Math.round(Math.abs(to - from) * 2.2)).map(z => section(z, form));
  const last = rows.at(-1), cap = last.map(([x, y]) => [x * .02, 5.6 + (y - 5.6) * .02, to]);
  put(k, skin([...rows, cap], { flip: to < from }), color);
  for (const a of form.axles) if ((a - from) * (a - to) < 0) for (const s of sides) {
    const rim = range(-1, 1, 16).map(u => { const z = a + u * form.reach; return [s * (flank(form.w, 5, form.sill, 9) + .12), Math.max(form.sill, 3.3 + Math.sqrt(Math.max(0, form.reach ** 2 - (z - a) ** 2))), z]; });
    k.tube(rim, .2, color);
    k.box(s * (form.w - 3.6), 5, a, .5, 6.6, form.reach * 2, dark);
  }
}

const profile = r => new LatheGeometry([[r * .62, -1.05], [r * .87, -1.2], [r * .96, -1.05], [r, -.65], [r, .65], [r * .96, 1.05], [r * .87, 1.2], [r * .62, 1.05]].map(p => new Vector2(...p)), 30);
function wheelOf(r, spokes, wall) {
  const tire = profile(r);
  return mold(k => {
    k.model(tire, 0, 0, 0, 1, 1, 1, rubber, 0, 0, quarter);
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24; k.box(0, r * .995 * Math.cos(a), r * .995 * Math.sin(a), 1.7, .1, .3, "#2e3538", 0, a); }
    for (const s of sides) {
      if (wall) k.cylinder(s * 1.06, 0, 0, r * .84, r * .84, .26, cream, 28, 0, 0, quarter);
      k.cylinder(s * 1.02, 0, 0, r * .68, r * .68, .5, steel, 26, 0, 0, quarter);
      k.cylinder(s * 1.2, 0, 0, r * .58, r * .58, .2, dark, 26, 0, 0, quarter);
      for (let i = 0; i < spokes; i++) { const a = i * TAU / spokes; k.rod([s * 1.3, r * .1 * Math.cos(a), r * .1 * Math.sin(a)], [s * 1.26, r * .63 * Math.cos(a), r * .63 * Math.sin(a)], spokes > 6 ? .15 : .3, bright, 6); }
      k.cylinder(s * 1.36, 0, 0, r * .19, r * .22, .34, chrome, 16, 0, 0, quarter);
    }
  });
}
const alloy = wheelOf(3.45, 5, false), dished = wheelOf(3.45, 12, true), rugged = wheelOf(3.45, 5, false);
function wheels(k, set, track, axles, r, phase) {
  for (const s of sides) for (const z of axles) cast(k, set, s * track, r, z, { rx: phase });
}

function seat(k, x, z, color, stitch) {
  k.soft(x, 6.2, z, 7.2, 1.7, 7, color);
  k.soft(x, 9.4, z - 3.4, 7, 6.6, 1.5, color, 0, -.1);
  k.soft(x, 13.1, z - 3.9, 3.4, 1.7, 1.2, color, 0, -.1);
  for (let i = -1; i <= 1; i++) { k.box(x + i * 1.9, 7.07, z + .2, .1, .08, 5.6, stitch); k.box(x + i * 1.9, 9.4, z - 2.6, .1, 5, .08, stitch, 0, -.1); }
}
function wheelAndDash(k, x, y, z, w) {
  k.soft(0, y - 1.5, z + 3, w, 3, 2.6, dark);
  k.soft(0, y - .1, z + 3.4, w, .5, 2.4, "#3b2c22");
  for (const d of [-1, 1]) k.cylinder(x + d, y - 1.1, z + 1.65, .7, .7, .14, "#dfe6df", 16, 0, quarter);
  k.rod([x, y - 1.2, z + 2], [x, y, z], .28, dark);
  k.tube(range(0, TAU, 18).map(a => [x + 2.4 * Math.cos(a), y + 2.1 * Math.sin(a), z - 1.2 * Math.sin(a)]), .25, "#2b2320");
  for (const a of [.3, 2.8, 4.7]) k.rod([x, y, z], [x + 2.3 * Math.cos(a), y + 2 * Math.sin(a), z - 1.15 * Math.sin(a)], .15, chrome);
}
const plate = (k, z, y, color = cream) => { k.box(0, y, z, 4.4, 1.5, .18, color); for (let i = 0; i < 6; i++) k.box(-1.6 + i * .64, y, z + Math.sign(z) * .11, .36, .8, .06, navy); };

// ---- Patrol car ---------------------------------------------------------
const glyphs = {
  P: [[0,0,0,1.5],[0,1.5,.8,1.45],[.8,1.45,1,1.1],[1,1.1,.8,.7],[.8,.7,0,.65]], O: [[0,.25,0,1.25],[0,1.25,.25,1.5],[.25,1.5,.75,1.5],[.75,1.5,1,1.25],[1,1.25,1,.25],[1,.25,.75,0],[.75,0,.25,0],[.25,0,0,.25]],
  L: [[0,1.5,0,0],[0,0,.9,0]], I: [[.5,0,.5,1.5]], C: [[1,1.25,.75,1.5],[.75,1.5,.25,1.5],[.25,1.5,0,1.25],[0,1.25,0,.25],[0,.25,.25,0],[.25,0,.75,0],[.75,0,1,.25]], E: [[1,1.5,0,1.5],[0,1.5,0,0],[0,0,1,0],[0,.78,.8,.78]],
};
function police(k, size, thick, color, to) {
  let u = 0; const marks = [];
  for (const c of "POLICE") { marks.push([c, u]); u += (c === "I" ? 1.1 : 1.45) * size; }
  const mid = (u - .45 * size) / 2;
  for (const [c, at] of marks) for (const [a, b, d, e] of glyphs[c]) k.rod(to(at + a * size - (c === "I" ? .2 * size : 0) - mid, b * size), to(at + d * size - (c === "I" ? .2 * size : 0) - mid, e * size), thick, color, 6);
}
const patrol = { w: 9.5, sill: 2.7, nose: 19.4, tail: -19.4, axles: [-13.58, 13.58], reach: 4.15, top: z => z > 0 ? 9.6 - .055 * Math.max(0, z - 10) ** 1.35 : 10 - .03 * Math.max(0, -z - 11) ** 1.4 };
const patrolBody = mold(k => {
  deck(k, 9.9, 19.4, patrol, white);
  deck(k, -9.85, -19.4, patrol, white);
  k.box(0, 3, 0, 18, 1.4, 37, dark);
  k.box(0, 3.9, 0, 17.4, .5, 20, "#33393b");
  // Navy bonnet and boot stripes, shut lines and a badge.
  for (const [from, to] of [[10.4, 18.4], [-10.4, -18.2]]) for (const s of sides)
    k.tube(range(from, to, 8).map(z => [s * 7.3, patrol.top(z) + .33 - .35 * Math.max(0, (Math.abs(z) - 13.9) / 5.5) ** 5, z]), .1, "#b9bfbd");
  for (const s of sides) {
    k.rod([s * 9.35, 3.1, 10], [s * 9.35, 3.1, -10], .75, navy);
    k.soft(s * 8.4, 8.4, 11.1, 1, 1.6, 2.4, white);
    // Slim pillars curve into the roof rail.
    k.tube([[s * 9.05, 9.3, 11.2], [s * 8.9, 13.4, 9.9], [s * 8.6, 17.2, 8.7], [s * 8.2, 19.3, 7.6]], .4, navy);
    k.tube([[s * 9.05, 9.6, -11.8], [s * 8.9, 13.4, -10.7], [s * 8.6, 17.2, -9.3], [s * 8.2, 19.3, -8]], .46, navy);
    k.rod([s * 9.1, 9.2, 0], [s * 8.45, 19.3, 0], .4, navy);
    k.tube([[s * 8.2, 19.35, 7.8], [s * 8.55, 19.6, 4], [s * 8.62, 19.7, 0], [s * 8.55, 19.6, -4], [s * 8.2, 19.35, -8.2]], .62, white);
    // Wing vents, handles' bright strip and mud flaps.
    for (let i = 0; i < 3; i++) k.box(s * 9.42, 6.7 - i * .7, 10.7, .12, .3, 1.4, dark);
    k.box(s * 7.6, 2.3, -17.6, 2.6, 2.2, .2, rubber);
    // Lamp housings.
    k.soft(s * 6.6, 7, 18.9, 5, 2.3, 1.3, dark);
    k.soft(s * 6.7, 7.4, -18.95, 5.2, 2.4, 1, dark);
    k.soft(s * 8.9, 5.2, 18, 1, 1, 1.6, amber);
  }
  for (const [z, d] of [[7.2, 1.9], [-7.9, 2.2]]) k.soft(0, 19.6, z, 17, .75, d, white);
  // Prisoner partition between the rows.
  k.soft(0, 7.6, .1, 17.6, 7, .7, dark);
  k.rod([-8.4, 18.6, .1], [8.4, 18.6, .1], .28, dark);
  for (let i = -7; i <= 7; i++) k.rod([i * 1.1, 11, .1], [i * 1.1, 18.6, .1], .07, steel, 5);
  for (const y of [12.6, 14.6, 16.6]) k.rod([-8.4, y, .1], [8.4, y, .1], .07, steel, 5);
  for (const s of sides) { seat(k, s * 4.4, 4.8, "#2f3a44", "#53626e"); seat(k, s * 4.4, -5.2, "#2f3a44", "#53626e"); }
  wheelAndDash(k, 4.4, 10.74, 8.4, 17);
  // Fascia: grille, bumper, bull bar and plates.
  k.soft(0, 6.7, 19, 8, 2.8, 1, dark);
  for (let i = 0; i < 4; i++) k.rod([-3.7, 5.7 + i * .66, 19.5], [3.7, 5.7 + i * .66, 19.5], .13, chrome);
  k.soft(0, 6.7, 19.6, 1.7, 1.7, .3, gold);
  k.soft(0, 4.1, 18.9, 18, 2, 1.7, "#39444d"); k.soft(0, 4.1, -18.9, 18.4, 2.2, 1.7, "#39444d");
  k.tube([[-4.6, 3.6, 19.4], [-4.6, 8.2, 19.6], [4.6, 8.2, 19.6], [4.6, 3.6, 19.4]], .3, dark);
  k.rod([-4.6, 5.4, 19.6], [4.6, 5.4, 19.6], .22, dark);
  plate(k, 19.75, 4.1); plate(k, -19.75, 5.1);
  k.soft(0, 9.1, 11.2, 16.4, .5, 1.2, dark);
  for (const s of [-1, 1]) k.rod([s * 1.5 + 2.6, 9.7, 11.1], [s * 1.5 - 2.2, 10.9, 10.7], .1, dark);
  k.rod([-6.5, 10, -14], [-6.7, 19, -15.4], .09, dark);
  k.soft(0, 9.95, 13.6, 9, .22, 1.7, navy);
  police(k, 1.05, .15, navy, (u, v) => [u * 1.12, 9.98 + .06 * v, 17.2 - v * 1.25]);
  // Light bar base.
  k.soft(0, 20.35, 0, 15.6, .8, 3.1, dark);
  k.soft(0, 21.05, 0, 2.6, 1.3, 2.7, chrome);
});
// Hinged doors, measured from their own hinge line.
const doorSkin = (s, from, to, inset) => {
  const f = y => s * (flank(9.5, y, 2.7, 9.8) - inset);
  return skin(range(from, to, 10).map(z => range(3.5, 9.7, 8).map(y => [f(y), y, z])), { flip: s > 0 ? false : true });
};
const door = (s, front) => mold(k => {
  const hinge = front ? 9.53 : 9.45, far = front ? -9.72 : -9.6, x = s * -hinge;
  put(k, doorSkin(s, far, -.08, 0), white, x);
  k.soft(s * -.72, 6.6, far / 2, .3, 6, -far - .3, "#2f3a44");
  k.soft(s * -1, 7.4, far / 2 - .4, .7, .8, -far * .5, "#46535e");
  k.soft(s * -.35, 9.72, far / 2, 1.05, .5, -far, navy);
  k.soft(s * -.2, 3.75, far / 2, .8, .6, -far - .3, "#39444d");
  // Navy sash with a gold line, a handle and shut lines.
  const band = (lo, hi, lift, color) => put(k, skin(range(far + .1, -.15, 8).map(z => range(lo, hi, 3).map(y => [s * (flank(9.5, y, 2.7, 9.8) + lift), y, z])), { flip: s < 0 }), color, x);
  band(5, 7.7, .05, navy); band(4.72, 4.95, .06, gold); band(7.75, 7.95, .06, gold);
  k.soft(s * .22, 8.6, far + 1.7, .35, .42, 1.9, chrome);
  for (const z of [far, -.08]) k.box(s * .02, 6.6, z, .1, 6, .09, seam);
  if (front) police(k, .98, .13, white, (u, v) => [s * .2, 5.65 + v, far / 2 - s * u]);
  else {
    k.cylinder(s * .16, 6.4, far / 2, 1.5, 1.2, .24, gold, 6, 0, 0, quarter);
    k.cylinder(s * .26, 6.4, far / 2, .85, .85, .2, white, 18, 0, 0, quarter);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; k.rod([s * .38, 6.4, far / 2], [s * .38, 6.4 + .75 * Math.cos(a), far / 2 + .75 * Math.sin(a)], .09, navy, 5); }
  }
  // Window frame. The glass itself stays clear and is drawn live.
  if (front) k.tube([[s * -.45, 9.8, -.6], [s * -.75, 14, -1.6], [s * -1.05, 18.6, -3], [s * -1.05, 18.9, far + .4], [s * -.45, 9.8, far + .2]], .24, dark);
  else k.tube([[s * -.4, 9.8, -.4], [s * -.95, 18.9, -.4], [s * -.95, 18.6, far + 2.2], [s * -.4, 9.8, far + .1]], .24, dark);
  if (front) { k.rod([s * .1, 9.8, -1.3], [s * 1.5, 10.6, -1.2], .2, navy); k.soft(s * 1.55, 10.8, -1.1, 2, 1.7, 1.3, navy); k.box(s * 1.5, 10.8, -1.8, 1.6, 1.2, .1, "#a9c4cd"); }
});
const doors = { front: { "-1": door(-1, true), 1: door(1, true) }, rear: { "-1": door(-1, false), 1: door(1, false) } };

export function patrolCar(k, m, phase) {
  const open = Math.max(0, Math.min(1, m.door ?? 0)), driver = Math.max(0, Math.min(1, m.driverDoor ?? 0));
  const pulse = Math.cos((m.time || 0) * Math.PI * 3);
  k.shade(0, 0, 14, 25, .42, .28); k.shade(0, 0, 9, 20, .3, .3);
  cast(k, patrolBody);
  wheels(k, alloy, 8.55, patrol.axles, 3.45, phase);
  // Clear roof and screens keep both occupants in view.
  k.joint(0, 19.75, -.3, 0, quarter); k.pane(0, 0, 0, 15.8, 13.4, "#a8c4d0"); k.endJoint();
  k.joint(0, 14.4, 9.45, 0, -.34); k.pane(0, 0, 0, 16.6, 10.4, "#a8d0e0"); k.endJoint();
  k.joint(0, 14.5, -10.1, 0, .36); k.pane(0, 0, 0, 16.6, 10.2, "#a8d0e0"); k.endJoint();
  for (const s of sides) {
    k.joint(s * 9.53, 0, 9.89, s === 1 ? -driver * 1.15 : 0);
    cast(k, doors.front[s]); k.pane(s * -.7, 14.3, -5.6, 7.6, 8.6, "#9cc0d0", s * quarter); k.endJoint();
    k.joint(s * 9.45, 0, -.15, s === -1 ? open * 1.15 : 0);
    cast(k, doors.rear[s]); k.pane(s * -.7, 14.3, -4.5, 7.4, 8.6, "#86a9ba", s * quarter); k.endJoint();
    k.glaze(casing, s * 6.7, 7.05, 19.3, 4.2, 1.7, 1, "#fff5d6");
    k.glaze(casing, s * 6.8, 7.4, -19.25, 4.4, 1.7, .8, m.stopped ? "#ff4537" : "#9d2327");
    // Red and blue lenses alternate on the town clock.
    const lit = s * pulse > 0, lens = s > 0 ? "#ff3440" : "#2688ff";
    k.glaze(casing, s * 4.55, 21.1, 0, 6.2, 1.5, 2.8, lit ? lens : s > 0 ? "#8d2430" : "#234380");
    if (lit) { k.poolOfLight(s * 10, 0, 21, 28, 1.34, lens); k.halo(s * 4.55, 21.6, .4, 11, lens); }
  }
}

// ---- Private cars -------------------------------------------------------
const tourer = { w: 9.2, sill: 2.7, nose: 19, tail: -19, axles: [-11.5, 12], reach: 4.15, top: z => z > 0 ? 9.5 - .045 * Math.max(0, z - 8) ** 1.4 : 9.4 - .05 * Math.max(0, -z - 9) ** 1.5 };
function common(k) {
  // Two-tone coachwork with bright trim, shared by the open and closed car.
  k.box(0, 3, 0, 17, 1.4, 36, dark);
  for (const s of sides) {
    k.rod([s * 8.9, 3.05, 8], [s * 8.9, 3.05, -7.4], .6, chrome);
    k.tube(range(-18, 18, 20).map(z => [s * (flank(9.2, 6.9, 2.7, 9.4) * (1 - .13 * Math.max(0, (Math.abs(z) - 13.5) / 5.5) ** 2.4) + .1), 6.9, z]), .13, chrome);
    k.soft(s * 6.5, 6.7, 18.4, 4, 3.4, 1.8, chrome);
    k.soft(s * 7.2, 6.8, -18.4, 2.4, 3.4, 1.5, chrome);
    k.rod([s * 8.6, 9.4, 6.4], [s * 10, 10.6, 6.1], .16, chrome); k.soft(s * 10.4, 11, 6, 1.7, 1.4, 1, "PAINT"); k.box(s * 10.4, 11, 5.45, 1.3, 1, .1, "#a9c4cd");
    k.soft(s * 9.25, 8, -2.6, .3, .4, 1.8, chrome);
    for (const z of [6.6, -4.4]) k.rod([s * 9.16, 8.9, z], [s * 9.1, 3.5, z], .07, seam, 5);
  }
  k.tube(range(8.4, 17.8, 8).map(z => [0, tourer.top(z) + .5 - .9 * Math.max(0, (z - 13.5) / 5.5) ** 5, z]), .14, chrome);
  // An oval grille, slim bumpers with overriders, and plates.
  k.soft(0, 6.2, 18.7, 7.4, 3.4, 1, chrome); k.soft(0, 6.2, 19, 6.4, 2.6, .8, dark);
  for (let i = -5; i <= 5; i++) k.rod([i * .55, 5.1, 19.35], [i * .55, 7.3, 19.35], .1, bright, 5);
  for (const e of sides) {
    k.tube([[-8.8, 3.9, e * 17], [-7.6, 3.9, e * 19], [0, 3.9, e * 19.6], [7.6, 3.9, e * 19], [8.8, 3.9, e * 17]], .55, chrome);
    for (const s of sides) k.soft(s * 3.6, 4.3, e * 19.5, .9, 2.4, .8, bright);
    plate(k, e * 19.75, e > 0 ? 2.9 : 6);
  }
}
const openCar = mold(k => {
  deck(k, 7.4, 19, tourer, "PAINT"); deck(k, -7.4, -19, tourer, "PAINT");
  common(k);
  const side = skin(range(-7.6, 7.6, 14).map(z => range(2.7, 9.35, 8).map(y => [flank(9.2, y, 2.7, 9.4), y, z])));
  const other = skin(range(-7.6, 7.6, 14).map(z => range(2.7, 9.35, 8).map(y => [-flank(9.2, y, 2.7, 9.4), y, z])), { flip: true });
  put(k, side, "PAINT"); put(k, other, "PAINT");
  for (const s of sides) {
    k.soft(s * 8.35, 6.4, 0, 1, 5.4, 14.6, hide);
    k.soft(s * 8.7, 9.45, 0, 1.6, .7, 15.4, tan);
    seat(k, s * 4.1, 0, tan, "#7a4c2c");
    k.tube([[s * 8.7, 9.6, 8.6], [s * 8.4, 12.6, 7.2], [s * 7.9, 14.9, 6.1]], .3, chrome);
  }
  k.box(0, 4.1, 0, 16.6, .5, 15, "#6b4a35");
  k.tube([[-7.9, 14.9, 6.1], [0, 15.3, 6.4], [7.9, 14.9, 6.1]], .32, chrome);
  k.soft(0, 9.6, 8.3, 16.6, .6, 1.4, chrome);
  wheelAndDash(k, 4.1, 10.7, 4.15, 16.4);
  k.soft(0, 7.2, .4, 1.8, 2.4, 9, hide); k.rod([.2, 8, 2.6], [.4, 10, 2.2], .14, chrome); k.ball(.4, 10.2, 2.2, .45, .45, .45, cream);
  // The hood is folded behind the seats, with a picnic basket on the rack.
  for (let i = 0; i < 4; i++) k.soft(0, 9.7 + i * .5, -6.3 - i * .35, 16 - i * .5, .8, 3 - i * .35, i % 2 ? "#d8c7a2" : "#cbb88f");
  for (const s of sides) k.rod([s * 4.4, 9.9, -10.4], [s * 4.4, 9.7, -16], .16, chrome);
  for (const z of [-11, -13, -15]) k.rod([-5.4, 9.95, z], [5.4, 9.95, z], .14, chrome);
  k.soft(0, 11.2, -13, 6.4, 2.6, 4, "#b98a50"); k.soft(0, 12.6, -13, 6.7, .5, 4.3, "#8b6232");
  for (const s of sides) k.box(s * 1.8, 11.3, -13, .5, 2.7, 4.3, "#6d3f24");
});
const closedCar = mold(k => {
  deck(k, 6.6, 19, tourer, "PAINT"); deck(k, -6.6, -19, tourer, "PAINT");
  common(k);
  for (const s of sides) put(k, skin(range(-6.7, 6.7, 12).map(z => range(2.7, 9.4, 8).map(y => [s * flank(9.2, y, 2.7, 9.4), y, z])), { flip: s < 0 }), "PAINT");
  // A lofted glasshouse under a rounded roof.
  const house = range(0, 1, 10).map(t => {
    const y = 9.2 + 7.6 * t, w = 8.6 - 1.5 * t ** 1.4, front = 7.4 - 4.3 * t, back = -9.6 + 4.6 * t;
    return range(0, TAU, 40).slice(0, -1).map(a => { const c = Math.cos(a), s = Math.sin(a), p = .42; return [w * Math.sign(s) * Math.abs(s) ** p, y, (front + back) / 2 + (front - back) / 2 * Math.sign(c) * Math.abs(c) ** p]; });
  });
  put(k, skin(house, { closed: true }), "#24333b");
  const lid = range(0, 1, 6).map(t => { const f = Math.cos(t * quarter) ** .55, y = 16.5 + 1.7 * Math.sin(t * quarter); return house.at(-1).map(([x, , z]) => [x * 1.05 * f, y, -.95 + (z + .95) * 1.06 * f]); });
  put(k, skin(lid, { closed: true }), "TRIM");
  for (const s of sides) {
    k.tube([[s * 8.5, 9.4, 6.4], [s * 7.6, 13.6, 4.4], [s * 7.1, 16.6, 2.7]], .3, "TRIM");
    k.tube([[s * 8.5, 9.4, -8.4], [s * 7.6, 13.6, -6.6], [s * 7.1, 16.6, -4.6]], .5, "TRIM");
    k.rod([s * 8.6, 9.4, -1], [s * 7.2, 16.6, -1], .32, "TRIM");
    k.tube([[s * 8.6, 9.5, 7], [s * 8.75, 9.5, -1], [s * 8.6, 9.5, -9]], .2, chrome);
    k.box(s * 8.05, 13, 1.4, .06, 4.6, .5, "#587783", 0, 0, s * .2);
  }
});

export const paints = ["#a83c30", "#3f716c", "#c98f2d", "#d9cfae", "#4c6c8c", "#74302f", "#5d8570", "#2f4460"];
function lamps(k, stopped) {
  for (const s of sides) {
    k.glaze(disc, s * 6.5, 6.8, 19.3, 1.45, 1.45, .3, "#fff4d2");
    k.glaze(casing, s * 7.2, 7, -19.1, 1.7, 2.2, .5, stopped ? "#ff4636" : ruby);
  }
}
const disc = new LatheGeometry([[0, .7], [.5, .6], [.85, .35], [1, 0], [0, 0]].map(p => new Vector2(...p)), 22).rotateX(quarter);

export function roadster(k, seed, phase) {
  k.shade(0, 0, 14, 25, .42, .28); k.shade(0, 0, 9, 19, .3, .3);
  if (seed % 3 === 1) return ownerJeep(k, seed, phase);
  cast(k, openCar, 0, 0, 0, { paint: paints[seed % paints.length] });
  wheels(k, dished, 8.2, tourer.axles, 3.45, phase);
  lamps(k, false);
  k.joint(0, 12.3, 7.45, 0, -.44); k.pane(0, 0, 0, 16.2, 5.6, "#bfe0ea"); k.endJoint();
}
export function parkedCar(k, seed) {
  cast(k, closedCar, 0, 0, 0, { paint: paints[seed % paints.length], trim: seed % 2 ? "#e9e0c8" : paints[seed % paints.length] });
  wheels(k, dished, 8.2, tourer.axles, 3.45, .4);
  for (const s of sides) { k.model(disc, s * 6.5, 6.8, 19.25, 1.45, 1.45, .3, "#f3ead0"); k.model(casing, s * 7.2, 7, -19.1, 1.7, 2.2, .5, ruby); }
}

// The Filipino owner-type jeep: folded stainless steel, flat wings, a slotted
// nose and a spare wheel on the tail.
const jeepShell = mold(k => {
  k.box(0, 3.2, -.5, 9, 1.6, 35, dark);
  k.box(0, 4.6, -4, 15.6, .5, 25, steel);
  for (const s of sides) {
    // Cut-down sides with a rolled edge.
    const edge = z => z > 5 ? 9.8 : z > -3.4 ? 6.9 + 2.9 * Math.max(0, (z - 2.6) / 2.4) ** 2 : 9.7 - 2.8 * Math.max(0, (z + 6.2) / 2.8) ** 2 * (z > -6.2 ? 1 : 0);
    const arch = z => { const d = Math.abs(z + 11.5); return d < 4.4 ? 3.4 + Math.sqrt(4.4 ** 2 - d * d) : 3.9; };
    const zs = range(-16.6, 7.4, 48);
    put(k, skin(zs.map(z => range(Math.min(arch(z), edge(z) - .2), edge(z), 6).map(y => [s * 7.9, y, z])), { flip: s < 0 }), chrome);
    put(k, skin(zs.map(z => range(Math.min(arch(z), edge(z) - .2), edge(z), 3).map(y => [s * 7.45, y, z])), { flip: s > 0 }), steel);
    k.tube(zs.filter((_, i) => i % 2 === 0).map(z => [s * 7.75, edge(z), z]), .24, bright);
    // Red pinstripes and rivets on the tub.
    k.box(s * 7.95, 8.3, -10.4, .08, .3, 7.6, ruby); k.box(s * 7.95, 7.7, -10.4, .08, .14, 7.6, ruby);
    for (let z = -16; z < 7; z += 1.6) k.ball(s * 7.96, 4.35, z, .1, .13, .13, bright);
    // Flat front wings and rear guards.
    k.tube([[s * 7.4, 9.2, 7.6], [s * 7.4, 9.3, 14.8], [s * 7.4, 8.4, 17.4]], .2, bright);
    put(k, skin([[7.4, 9.1], [14.4, 9.25], [16.6, 8.8], [17.8, 7.5], [18.1, 5.6]].map(([z, y]) => (s > 0 ? [5, 7.5, 9.9] : [-9.9, -7.5, -5]).map(x => [x, y, z])), { flip: true }), chrome);
    put(k, skin([[7.4, 8.9], [14.4, 9.05], [16.6, 8.6], [17.8, 7.3], [18.1, 5.4]].map(([z, y]) => (s > 0 ? [5, 7.5, 9.9] : [-9.9, -7.5, -5]).map(x => [x, y, z]))), dark);
    k.tube(range(-4.4, 4.4, 12).map(d => [s * 8.6, 3.4 + Math.sqrt(4.4 ** 2 - d * d), -11.5 + d]), .28, chrome);
    k.soft(s * 8.7, 8, -11.5, 2, .4, 5.4, chrome);
    k.soft(s * 9.2, 4, 4, 2.6, .4, 7, dark);
    k.soft(s * 6.5, 6.7, 17.4, 2.6, 2.6, 1.4, bright);
    k.soft(s * 6.6, 6, -17, 2, 2, .6, dark);
    seat(k, s * 4.1, 0, "#7d2a26", cream);
    k.soft(s * 5.6, 6.6, -11.4, 3.6, 1.2, 8, "#7d2a26");
    k.rod([s * 7.4, 9.8, 7.2], [s * 7.3, 15.4, 6.4], .28, chrome);
    k.rod([s * 7.4, 9.9, 6.4], [s * 9.7, 11.3, 6.4], .16, chrome); k.soft(s * 10, 11.6, 6.3, 1.6, 2, .6, chrome);
    k.tube([[s * 6.9, 9.7, -15.8], [s * 6.9, 16.4, -14.6]], .3, chrome);
    k.rod([s * 8, 9.6, 5.4], [s * 8.2, 7.4, -1], .14, dark);
  }
  // Bonnet, louvres and a seven-slot face.
  put(k, skin(range(7.2, 17.2, 8).map(z => range(0, Math.PI, 16).map(a => { const c = Math.cos(a), s = Math.sin(a), w = 5.6 - .05 * (z - 7); return [w * Math.sign(c) * Math.abs(c) ** .35, 5 + (5.2 - .06 * (z - 7)) * s ** .45, z]; }))), chrome);
  for (const s of sides) { for (let i = 0; i < 6; i++) k.soft(s * 5.45, 7.4, 9 + i * 1.1, .3, 2.6, .45, dark); k.tube([[s * 2.6, 10.3, 8], [s * 2.5, 9.8, 16.6]], .13, ruby); }
  k.soft(0, 7.1, 17.3, 11, 6, .9, chrome);
  for (let i = -3; i <= 3; i++) k.soft(i * 1.05, 7.2, 17.75, .6, 4.2, .3, dark);
  k.tube([[-8.6, 4, 18.3], [8.6, 4, 18.3]], .6, chrome); k.tube([[-3.4, 4, 18.7], [-3.4, 9.6, 18.7], [3.4, 9.6, 18.7], [3.4, 4, 18.7]], .24, bright);
  plate(k, 19, 4); plate(k, -17.2, 5.4);
  k.box(0, 7, -16.7, 15.4, 5.6, .5, chrome); k.tube([[-7.7, 9.8, -16.7], [7.7, 9.8, -16.7]], .24, bright);
  // Windscreen, roll hoop and canvas canopy over the back.
  k.tube([[-7.3, 15.4, 6.4], [7.3, 15.4, 6.4]], .3, chrome); k.rod([-7.4, 10, 7.2], [7.4, 10, 7.2], .34, chrome); k.rod([0, 10, 7.2], [0, 15.4, 6.4], .16, chrome);
  k.tube([[-6.9, 16.4, -14.6], [6.9, 16.4, -14.6]], .3, chrome);
  put(k, skin(range(-16, -5.2, 6).map((z, i) => range(7.6, -7.6, 10).map(x => [x, 17 - .7 * (x / 7.6) ** 2 + .3 * Math.sin(i * 1.1), z]))), "#8a2f27");
  put(k, skin(range(-16, -5.2, 6).map((z, i) => range(-7.6, 7.6, 10).map(x => [x, 16.8 - .7 * (x / 7.6) ** 2 + .3 * Math.sin(i * 1.1), z]))), "#5f201b");
  for (const s of sides) k.rod([s * 6.9, 9.4, -5.6], [s * 6.9, 16.4, -5.6], .28, chrome);
  wheelAndDash(k, 4.1, 10.7, 4.15, 14.4);
  k.rod([.6, 5, 3], [.4, 9.4, 2.2], .14, chrome); k.ball(.4, 9.6, 2.2, .45, .45, .45, ruby);
});
function ownerJeep(k, seed, phase) {
  cast(k, jeepShell);
  wheels(k, rugged, 8.7, [-11.5, 12.6], 3.45, phase);
  cast(k, rugged, 1.6, 8, -18, { ry: quarter });
  for (const s of sides) { k.glaze(disc, s * 6.5, 6.7, 18.05, 1.12, 1.1, .3, "#fff4d2"); k.glaze(casing, s * 6.6, 6, -17.3, 1.4, 1.4, .3, ruby); }
  k.joint(0, 12.7, 6.8, 0, -.14); k.pane(0, 0, 0, 14.4, 5.2, "#bfe0ea"); k.endJoint();
}

// ---- Bicycle ------------------------------------------------------------
const hoop = new LatheGeometry(range(0, TAU, 8).map(a => new Vector2(3.42 + .33 * Math.cos(a), .33 * Math.sin(a))), 34);
const rim = new LatheGeometry([[3.02, -.2], [3.2, -.24], [3.2, .24], [3.02, .2], [3.02, -.2]].map(p => new Vector2(...p)), 34);
const bikeWheel = mold(k => {
  k.model(hoop, 0, 0, 0, 1, 1, 1, rubber, 0, 0, quarter); k.model(rim, 0, 0, 0, 1, 1, 1, steel, 0, 0, quarter);
  for (let i = 0; i < 18; i++) { const a = i * TAU / 18, b = a + (i % 2 ? .3 : -.3); k.rod([(i % 2 ? .4 : -.4), .4 * Math.cos(b), .4 * Math.sin(b)], [0, 3.05 * Math.cos(a), 3.05 * Math.sin(a)], .045, bright, 4); }
  k.cylinder(0, 0, 0, .42, .42, 1.4, chrome, 14, 0, 0, quarter);
});
const bikeFrame = mold(k => {
  const crank = [0, 4.4, 0], post = [0, 9.4, -1], head = [0, 10, 4.2], low = [0, 8.6, 4.55];
  for (const [a, b, r] of [[crank, post, .34], [crank, low, .38], [post, [0, 9.4, 4.4], .32], [head, low, .44]]) k.rod(a, b, r, "PAINT", 12);
  for (const s of sides) {
    k.rod([s * .5, 3.8, -5.7], [s * .4, 4.3, -.4], .2, "PAINT"); k.rod([s * .5, 3.8, -5.7], [s * .25, 9.2, -1.1], .18, "PAINT");
    k.tube([[s * .5, 3.8, 5.7], [s * .52, 6.4, 5.1], [s * .4, 8.6, 4.6]], .22, "PAINT");
    // Swept bars, grips and brake levers.
    k.tube([[0, 13, 4.5], [s * 1.8, 13.3, 4.7], [s * 3.1, 13, 4.2], [s * 3.6, 12.7, 3.2]], .2, chrome);
    k.rod([s * 3.3, 12.9, 3.9], [s * 3.7, 12.65, 2.7], .32, "#5b3524"); k.rod([s * 2.8, 12.9, 4.6], [s * 3.6, 12.5, 4], .09, chrome);
    // Curved mudguards on wire stays.
    for (const [z, from, to] of [[-5.7, -.5, 2.4], [5.7, .1, 2.2]]) k.rod([s * .5, 3.8, z], [s * .4, 3.8 + 3.95 * Math.sin(to), z + 3.95 * Math.cos(to) * (z < 0 ? 1 : 1)], .05, chrome, 4);
  }
  for (const [z, a, b] of [[-5.7, .7, 3.3], [5.7, .6, 2.7]]) {
    const rows = range(a, b, 14).map(t => [-.62, -.3, 0, .3, .62].map(x => { const r = 4.05 - .5 * x * x; return [x, 3.8 + r * Math.sin(t), z + r * Math.cos(t)]; }));
    put(k, skin(rows), "PAINT"); put(k, skin(rows.map(r => r.map(([x, y, w]) => [x, y - .04, w])), { flip: true }), dark);
  }
  k.rod(post, [0, 10.2, -1.15], .2, chrome); k.rod(head, [0, 13, 4.5], .22, chrome);
  k.soft(0, 10.45, -1.5, 2.5, .9, 1.9, "#5b3524"); k.soft(0, 10.4, .2, 1, .7, 2.4, "#5b3524");
  k.cylinder(0, 4.4, 0, 1.25, 1.25, .16, chrome, 26, 0, 0, quarter); k.cylinder(0, 4.4, 0, .5, .5, 1.5, steel, 14, 0, 0, quarter);
  k.cylinder(-.5, 3.8, -5.7, .7, .7, .2, steel, 18, 0, 0, quarter);
  k.rod([-.35, 5.6, 0], [-.45, 4.5, -5.7], .07, dark, 4); k.rod([-.35, 3.2, 0], [-.45, 3.15, -5.7], .07, dark, 4);
  // Woven basket with bread, a bell, a lamp and a carrier.
  for (let j = 0; j < 5; j++) { const y = 9.1 + j * .72, w = 2.2 + j * .12, d = 1.5 + j * .08; k.tube(range(0, TAU, 20).map(a => [w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .6, y, 7.3 + d * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .6]), .2, j === 4 ? "#8f6230" : "#c1914f"); }
  for (let i = 0; i < 18; i++) { const a = i * TAU / 18, f = (w, d) => [w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .6, 7.3 + d * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .6]; const [x, z] = f(2.2, 1.5), [u, v] = f(2.68, 1.8); k.rod([x, 9, z], [u, 12, v], .11, "#d3a664", 5); }
  k.soft(0, 9, 7.3, 4, .3, 2.6, "#a87a3e");
  for (const [x, z, r] of [[-.9, 7, .3], [.8, 7.5, -.4], [0, 7.9, 1]]) k.soft(x, 11.8, z, 1.1, 3.4, 1, "#d79b52", r, .5);
  k.ball(-1.6, 13.55, 4.6, .42, .36, .42, chrome);
  k.cylinder(0, 7.6, 6.5, .75, .45, 1.1, chrome, 16, 0, quarter);
  for (const s of sides) k.rod([s * .8, 8.3, -2.6], [s * .8, 8.3, -8], .13, chrome);
  for (const z of [-3.4, -5.4, -7.6]) k.rod([-.8, 8.3, z], [.8, 8.3, z], .11, chrome);
  k.ball(0, 7.6, -9.2, .5, .5, .25, ruby);
});
const pedal = mold(k => { k.soft(0, 0, 0, 1.7, .4, 1.3, dark); });

export function bicycle(k, color, phase) {
  k.shade(0, 0, 5, 12, .36, .62);
  cast(k, bikeFrame, 0, 0, 0, { paint: color });
  for (const z of [-5.7, 5.7]) cast(k, bikeWheel, 0, 3.8, z, { rx: phase * 3 });
  for (const s of sides) {
    const y = 4.4 + s * Math.cos(phase) * 1.7, z = s * Math.sin(phase) * 1.7;
    k.beam(s * .85, 4.4, 0, s * .95, y, z, .32, steel);
    cast(k, pedal, 1.64 * s, y, z);
  }
  k.glaze(disc, 0, 7.6, 7.05, .62, .62, .2, "#fff6cf");
}
