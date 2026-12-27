// Soft furniture and the small belongings of a lived-in room. Seats, beds and
// tables keep the exact anchors that resident animation uses.
import { BoxGeometry } from "../vendor/three.module.min.js";
import { spray } from "./foliage.js";

const walnut = "#6b4631", oak = "#a9774c", ash = "#c79f6d", iron = "#30383b";
const linen = "#ece3d0", white = "#efece3", steel = "#9ba4a3", brass = "#b98d45";
const sides = [-1, 1], quarter = Math.PI / 2;

// A unit box with its edges eased. Higher powers stay crisp, lower ones puff.
function eased(power, cuts) {
  const shape = new BoxGeometry(1, 1, 1, cuts, cuts, cuts);
  const { position: p, normal: n } = shape.attributes;
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2];
    const r = v.reduce((sum, a) => sum + Math.abs(a) ** power, 0) ** (1 / power);
    const q = v.map(a => a / r);
    p.setXYZ(i, q[0] / 2, q[1] / 2, q[2] / 2);
    const g = q.map(a => Math.sign(a) * Math.abs(a) ** (power - 1));
    const l = Math.hypot(...g);
    n.setXYZ(i, g[0] / l, g[1] / l, g[2] / l);
  }
  return shape;
}
export const cushion = eased(4, 6);
export const casing = eased(14, 6);
// The same soft forms with a ninth of the triangles, for anything repeated or tiny.
export const nub = eased(4, 2);
export const block = eased(9, 2);

function mix(a, b, t) {
  const part = i => {
    const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16);
    return Math.round(p + (q - p) * t).toString(16).padStart(2, "0");
  };
  return "#" + part(1) + part(3) + part(5);
}

export function plant(k, x, z, y = 1.5, size = 1) {
  k.shade(x, z, 8 * size, 7 * size, .35, y + .12);
  k.cylinder(x, y + 3 * size, z, 4.4 * size, 3.1 * size, 6 * size, "#a4583e", 14);
  k.cylinder(x, y + 5.7 * size, z, 4.9 * size, 4.9 * size, 1.2 * size, "#b9694a", 14);
  k.cylinder(x, y + 6.35 * size, z, 4.2 * size, 4.2 * size, .2 * size, "#3f2e23", 14);
  const greens = ["#3f6b3f", "#567f45", "#6d9150", "#4b7549"];
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4 + x, tier = i / 14;
    const out = (3.9 - 2.8 * tier) * size, h = y + (8 + 8 * tier) * size;
    const u = x + Math.sin(a) * out, v = z + Math.cos(a) * out;
    if (i % 3 === 0) k.beam(x, y + 6 * size, z, u, h, v, .34 * size, "#5d6b3c");
    k.model(spray, u, h, v, 3 * size, 2.6 * size, 3.9 * size, greens[i % 4], a, .5 - .75 * tier);
  }
}

export function chair(k, x, z, color, facing = "north") {
  const turn = facing === "east" ? -quarter : facing === "west" ? quarter : 0;
  const c = Math.cos(turn), s = Math.sin(turn);
  const at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  k.shade(x, z, 10, 9, .33, 1.63);
  // Tapered legs, a padded seat and a slightly raked back.
  for (const i of sides) for (const j of sides) {
    const [u, v] = at(i * 4, j * 4), [p, q] = at(i * 4.5, j * 4.6);
    k.beam(u, 4.6, v, p, 1.5, q, .85, walnut);
    if (j > 0) {
      const [m, n] = at(i * 4.2, 5.3);
      k.beam(u, 4.6, v, m, 12, n, .9, walnut);
    }
  }
  k.box(x, 4.45, z, 9.8, .7, 9.8, walnut, turn);
  k.model(cushion, x, 5.3, z, 10.2, 1.9, 10, color, turn);
  const [u, v] = at(0, 5);
  k.model(cushion, u, 9.3, v, 9.2, 5.2, 1.7, color, turn, .08);
  const [p, q] = at(0, 5.3);
  k.box(p, 12.1, q, 9.8, .9, 1.1, walnut, turn);
}

export function bed(k, x, z, blanket, frame = walnut) {
  const metal = frame !== walnut;
  k.shade(x, z, 20, 28, .4, 1.61);
  k.box(x, 3, z, 21, 1.8, 34, frame);
  for (const s of sides) {
    k.box(x + s * 10.2, 3.6, z, .9, 2.4, 34, frame);
    for (const e of sides) k.box(x + s * 9.6, 2, z + e * 16.2, 1.4, 2.8, 1.4, frame);
  }
  k.box(x, 6.6, z - 17, 22, 9.4, 1.2, frame);
  if (!metal) {
    for (const s of sides) k.box(x + s * 5, 7.3, z - 16.3, 8.6, 6, .5, mix(walnut, "#ffffff", .1));
    k.box(x, 11.6, z - 17, 23, .9, 1.9, frame);
  }
  k.model(casing, x, 4.9, z, 20.4, 3, 33.4, white);
  // The duvet hangs unevenly over the sides.
  k.model(cushion, x, 6, z + 4.4, 21.8, 2.5, 25.2, blanket);
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const drop = 3 + .8 * Math.sin(i * 2.1 + x + s);
      k.model(cushion, x + s * 10.7, 6.3 - drop / 2, z - 6 + i * 4.2, .9 + .35 * (i % 2), drop, 4.6, blanket, s * .06 * (i % 3 - 1));
    }
  k.model(cushion, x, 6.95, z - 7.4, 21.6, 1.1, 4.8, linen, .015);
  // Two pillows, leaning on the headboard and dented in the middle.
  for (const s of sides) {
    k.model(cushion, x + s * 4.9, 7.1, z - 12.7, 8.9, 2.5, 6, s < 0 ? white : linen, s * .07, -.2);
    k.model(cushion, x + s * 4.9, 8.05, z - 12.4, 4.4, .7, 2.6, mix(linen, "#8c8374", .16), s * .07, -.2);
  }
}

export function sofa(k, x, z, seat, frame, accent) {
  k.shade(x, z, 31, 16, .4, 2.22);
  for (const s of sides) for (const e of sides) k.cylinder(x + s * 19.5, 2.8, z + e * 5.6, .8, .5, 1.8, walnut, 8);
  k.model(casing, x, 4.6, z, 43, 2.4, 14.6, frame);
  k.model(casing, x, 8, z - 6.6, 42, 9.4, 3.6, frame);
  for (const s of sides) {
    k.model(cushion, x + s * 9, 6.4, z + 1.3, 18, 2.8, 12.4, seat);
    k.box(x + s * 9, 6.35, z + 7.35, 16.4, .18, .24, mix(seat, "#000000", .28));
    k.model(cushion, x + s * 9, 9.9, z - 4, 17.6, 6.2, 3.8, seat, 0, -.16);
    k.model(cushion, x + s * 20.2, 7, z + .3, 4.2, 6.4, 14.6, frame);
  }
  k.model(cushion, x - 14, 10, z - 1.2, 7.4, 6.6, 2.9, accent, .16, -.34, -.12);
  k.model(cushion, x + 14.2, 10, z - 1.1, 7.2, 6.4, 2.8, linen, -.2, -.32, .16);
  // A knitted throw over one arm, with a fringe.
  k.model(cushion, x + 20.2, 10.1, z + 1, 5.2, .9, 8, accent);
  k.model(cushion, x + 22.6, 7.3, z + 1, .7, 5.8, 7.8, accent);
  for (let i = -4; i <= 4; i++) k.box(x + 22.7, 4, z + 1 + i * .8, .22, 1.2, .22, linen);
}

// Folded panels tied off beside a window. Side windows run along z.
export function curtains(k, x, z, color, side = false, width = 24) {
  const put = (u, y, out, w, h, d, paint, shape) => {
    const [a, b] = side ? [x + out, z + u] : [x + u, z + out];
    if (shape) k.model(shape, a, y, b, side ? d : w, h, side ? w : d, paint);
    else k.box(a, y, b, side ? d : w, h, side ? w : d, paint);
  };
  // Seen edge-on, a side rail reads better as a slim timber track.
  put(0, 27.9, 2.2, width + 9, .5, side ? .8 : .7, side ? walnut : brass);
  for (const s of sides) {
    if (!side) k.ball(x + s * (width / 2 + 5), 27.9, z + 2.2, .9, .9, .9, brass);
    for (let i = 0; i < 5; i++) {
      const u = s * (width / 2 + 3 - i * 1.55);
      put(u, 18.6, 2.6 + (i % 2) * .7, 1.9, 17.6 - (i % 2) * .4, 1.3, i % 2 ? color : mix(color, "#ffffff", .16), cushion);
    }
    put(s * (width / 2 - .2), 16.5, 3.7, 8.4, 1, .8, mix(color, "#000000", .25));
  }
}

function books(k, x, y, z, length, seed) {
  const spines = ["#7b3b32", "#35505a", "#b18a4e", "#4d6250", "#d8ceb6", "#59405a", "#8f5b3c"];
  let u = 0;
  for (let i = 0; u < length - 1.4; i++) {
    const n = Math.abs(Math.sin(i * 12.9 + seed * 7.3));
    const w = .8 + n * .9, h = 3.7 + 1.9 * Math.abs(Math.sin(i * 5.1 + seed));
    k.box(x, y + h / 2, z + u + w / 2, 3.1, h, w - .08, spines[Math.floor(n * 37) % 7], 0, i % 6 === 5 ? .16 : 0);
    k.box(x + 1.57, y + h * .72, z + u + w / 2, .06, .35, w * .7, brass);
    u += w;
  }
}

function fan(k, x, z) {
  // The electric fan every home owns.
  k.shade(x, z, 5, 5, .36, 1.62);
  k.cylinder(x, 1.9, z, 3.3, 3.6, .9, white, 18);
  k.cylinder(x, 7, z, .45, .45, 9.4, steel, 8);
  k.model(casing, x, 11.6, z - .8, 2.2, 2.4, 2.9, white);
  for (const r of [4.5, 3.1])
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, b = a + Math.PI / 8;
      k.beam(x + r * Math.sin(a), 12 + r * Math.cos(a), z + 1.5, x + r * Math.sin(b), 12 + r * Math.cos(b), z + 1.5, .17, steel);
    }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    k.beam(x, 12, z + 1.8, x + 4.5 * Math.sin(a), 12 + 4.5 * Math.cos(a), z + 1.5, .12, steel);
  }
  // The blades turn, so ambience.js draws them.
  k.cylinder(x, 12, z + 1.9, .8, .8, .4, "#5d7f90", 12, 0, quarter);
}

function pan(k, x, y, z, color, lidded) {
  k.cylinder(x, y + (lidded ? 1.7 : .7), z, 3, 2.7, lidded ? 3.2 : 1.2, color, 18);
  if (lidded) {
    k.cylinder(x, y + 3.5, z, 2.2, 3, .6, steel, 18);
    k.ball(x, y + 4.2, z, .55, .45, .55, iron);
    for (const s of sides) k.box(x + s * 3.3, y + 2.4, z, 1.1, .4, 1.5, iron);
  } else {
    k.cylinder(x, y + 1.35, z, 2.6, 2.6, .1, "#23282a", 18);
    k.beam(x + 2.6, y + 1.2, z + 1, x + 6, y + 1.7, z + 3.8, .55, iron);
  }
}

function clock(k, x, y, z) {
  k.cylinder(x, y, z, 3.3, 3.3, .8, walnut, 24, 0, quarter);
  k.cylinder(x, y, z + .4, 2.8, 2.8, .2, white, 24, 0, quarter);
  for (let i = 0; i < 12; i++) k.box(x + 2.3 * Math.sin(i * Math.PI / 6), y + 2.3 * Math.cos(i * Math.PI / 6), z + .55, .22, .22, .1, iron);
  k.beam(x, y, z + .65, x + 1.1, y + 1.1, z + .65, .26, iron);
  k.beam(x, y, z + .7, x - .5, y + 2, z + .7, .18, iron);
}

function slippers(k, x, z, color, turn) {
  for (const s of sides) {
    const u = x + s * 1.3;
    k.model(cushion, u, 1.75, z, 1.9, .5, 4.4, color, turn);
    for (const t of sides) k.beam(u, 2.3, z - 1.2, u + t * .85, 1.9, z + .7, .28, linen);
  }
}

// Everything that turns a furnished plan into somebody's home. Pieces stay
// against walls and worktops, outside the walking lines and seat anchors.
export function belongings(k, style, accent, number) {
  const cloth = mix(style.fabric, "#ffffff", .22);
  curtains(k, -59.6, -23.3, cloth, true);
  curtains(k, -59.6, 23.3, cloth, true);
  // A short café curtain keeps the sink in daylight.
  k.box(21, 27.4, -41.4, 27, .5, .5, brass);
  for (let i = -8; i <= 8; i++)
    k.model(cushion, 21 + i * 1.5, 25, -41.4 + (i % 2) * .4, 1.8, 4.6 + (i % 2) * .3, 1, i % 2 ? accent : linen);

  // Glazed splashback behind the hob, then what is always left out.
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++)
    k.box(35.5 + i * 3, 12.6 + j * 2.8, -43.5, 2.86, 2.66, .5, (i * 3 + j * 5 + number) % 4 ? "#dfe3d9" : mix(style.wall, "#ffffff", .3));
  pan(k, 37, 11.8, -35, "#8a3a2e", true);
  pan(k, 45, 11.8, -35, "#3a4043", false);
  k.model(casing, 12.4, 13.4, -38.5, 4, 4.4, 4, white);
  k.cylinder(12.4, 15.9, -38.5, 1.1, 1.6, .6, iron, 12);
  k.beam(14.2, 14.6, -38.5, 15.6, 15.2, -38.5, .6, steel);
  // Dish rack and a tea towel over the cupboard door.
  k.box(30.4, 11.4, -37.4, 3.4, .5, 7.6, steel);
  for (let i = 0; i < 4; i++) k.cylinder(30.4, 13.2, -40 + i * 1.7, 1.75, 1.75, .28, i % 2 ? "#d8d4c6" : "#a9bdc0", 16, 0, quarter);
  k.model(cushion, 27, 7.4, -27.1, 3.6, 4.6, .5, accent);
  for (const y of [6, 8.6]) k.box(27, y, -26.8, 3.4, .35, .12, linen);
  // Rice cooker beside the refrigerator.
  k.cylinder(51.5, 13.4, -37, 2.7, 2.5, 4, white, 18);
  k.cylinder(51.5, 15.6, -37, 1.9, 2.75, 1, "#a4463a", 18);
  k.ball(51.5, 16.4, -37, .6, .5, .6, iron);

  // Bookcase under the side window.
  k.shade(-56, 24, 6, 17, .34, 1.62);
  k.box(-58.4, 5.2, 24, .6, 7.6, 26, walnut);
  for (const y of [1.9, 5.6, 9.2]) k.box(-56.5, y, 24, 4.4, .6, 26, oak);
  for (const z of [11, 24, 37]) k.box(-56.5, 5.4, z, 4.4, 7, .6, oak);
  for (let i = 0; i < 4; i++) books(k, -56.3, i % 2 ? 5.95 : 2.2, i < 2 ? 11.5 : 24.6, i === 2 ? 7 : 11, number + i);
  k.model(casing, -56.4, 3.8, 34, 3.4, 3, 4.4, "#b08e63");
  k.cylinder(-56.4, 11, 15, 1.1, 1.5, 3.2, "#54747a", 12);
  for (let i = 0; i < 3; i++) k.model(spray, -56.4, 13 + i * .8, 15 + (i - 1) * .8, 1.7, 1.9, 1.9, "#6d8f57", i * 2.1);
  for (const [z, h] of [[27, 3.2], [31, 2.5]]) {
    k.box(-56.6, 9.5 + h / 2, z, .4, h, h * .78, walnut, 0, 0, .12);
    k.box(-56.35, 9.5 + h / 2, z, .2, h * .76, h * .56, "#c9d3cc", 0, 0, .12);
  }

  // Clothes for tomorrow, an extra blanket and shoes left where they fell.
  k.cylinder(-53, 4, -9, 3.6, 3, 5, ash, 14);
  for (const y of [2.4, 4, 5.6]) k.cylinder(-53, y, -9, 3.75, 3.75, .4, "#8f693f", 14);
  k.model(cushion, -53.6, 6.8, -9.4, 4.8, 2.4, 4.4, "#7d93a3", .5);
  k.model(cushion, -51.6, 7, -8, 3.2, 1.7, 3.4, accent, -.3);
  slippers(k, 17, 38.6, "#3d6a72", .12);
  slippers(k, 23, 39, "#8f4a3b", -.2);
  fan(k, -.6, -6);
  clock(k, -22, 24.5, -43.6);
  // Fringed ends on the living-room rug.
  for (const s of sides) for (let i = -17; i <= 17; i++) k.box(-27 + s * 27.4, 1.75, 23 + i, 1.5, .1, .24, linen);
  // Switches and sockets, in the places you reach for them.
  for (const [x, y] of [[8.6, 16.5], [32.5, 16.5], [-22, 9]]) {
    k.box(x, y, -43.4, 1.9, 2.4, .4, white);
    k.box(x, y, -43.15, .7, 1.1, .3, "#c9c5b8");
  }
}
