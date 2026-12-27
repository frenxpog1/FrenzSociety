import { roomSize, WORLD } from "../spaces.js";
import { STREETS, toPixels } from "../layout.js";
import { parkedCar } from "./cars.js";

// The things a town collects once people have lived in it for a while: power
// lines, parked cars, bins and hydrants. Everything asks the plot allocator
// for space, so a new building or a path always wins.

const rubber = "#1f2123", steel = "#9a9d9c";
const pole = "#6b5a4a", cable = "#25272a";

function hash(x, z) {
  const n = Math.sin(x * 17.13 + z * 41.77) * 24634.63;
  return n - Math.floor(n);
}

// The closed car from cars.js, in one of its enamel colors.
function car(k, x, z, angle, seed) {
  k.at(x, .5, z, angle);
  parkedCar(k, Math.floor(seed * 97));
  k.resetOrigin();
  k.shade(x, z, Math.abs(Math.cos(angle)) * 13 + Math.abs(Math.sin(angle)) * 25, Math.abs(Math.cos(angle)) * 25 + Math.abs(Math.sin(angle)) * 13, .42, .69);
}

// A short apron off the pavement. Oil, tyre marks and a cracked bay line.
function parking(k, x, z, away, seed) {
  k.box(x, .38, z, 27, .5, 50, "#9d978b");
  for (const j of [-1, 0, 1]) k.box(x, .65, z + j * 16.4, 27, .05, .4, "#6f6a61");
  k.box(x + 1.5, .655, z - away * 6, 7, .03, 9, "#6d675e", .3);
  car(k, x + (seed - .5) * 3, z + away * 1.5, (away > 0 ? 0 : Math.PI) + (seed - .5) * .09, (seed * 7.31) % 1);
}

function bins(k, x, z) {
  for (const [i, color] of ["#3d4a42", "#3f4f66"].entries()) {
    const u = x + i * 8.4 - 4.2, turn = (hash(u, z) - .5) * .5;
    k.box(u, 6, z, 6.2, 10.4, 6.6, color, turn);
    k.box(u, 11.7, z + .3, 6.9, 1.1, 7.6, color, turn, -.05);
    k.cylinder(u, 1.5, z - 3, 1.5, 1.5, 6, rubber, 8, turn, 0, Math.PI / 2);
  }
  // Collection day was yesterday.
  k.ball(x + 9.2, 2.3, z + 1, 3, 2.6, 2.8, "#2b2c2e");
}

function hydrant(k, x, z) {
  k.cylinder(x, 1, z, 2.1, 2.1, 1, "#7d2b22", 8);
  k.cylinder(x, 4, z, 1.4, 1.5, 6, "#94382b", 8);
  k.ball(x, 7.2, z, 1.6, 1.4, 1.6, "#94382b");
  k.cylinder(x, 4.8, z, .8, .8, 4.6, "#a9a294", 8, 0, 0, Math.PI / 2);
}

const top = 66;
function powerPole(k, x, z, east, seed) {
  const lean = (seed - .5) * .035;
  k.cylinder(x, top / 2, z, .85, 1.35, top, pole, 8, 0, lean);
  for (const [y, reach] of [[top - 4, 15], [top - 11, 11]])
    k.box(x, y, z, east ? 1.1 : reach, 1.1, east ? reach : 1.1, "#5a4b3e");
  for (const d of [-6.4, 0, 6.4])
    k.cylinder(x + (east ? 0 : d), top - 2.6, z + (east ? d : 0), .55, .7, 1.8, "#b9b6a8", 6);
  if (seed > .62) {
    // Pole-mounted transformer with its bushings.
    k.cylinder(x + 3.2, top - 19, z, 2.6, 2.6, 8, "#8c908e", 12);
    k.cylinder(x + 3.2, top - 14.6, z, 2.8, 2.8, .7, "#747876", 12);
  }
}

function wires(k, a, b, east) {
  const run = Math.hypot(b.x - a.x, b.z - a.z), parts = 9;
  const strand = (d, y, sag, thick) => {
    let last;
    for (let i = 0; i <= parts; i++) {
      const t = i / parts;
      const p = [a.x + (b.x - a.x) * t + (east ? 0 : d), y - 4 * sag * t * (1 - t), a.z + (b.z - a.z) * t + (east ? d : 0)];
      if (last) k.beam(...last, ...p, thick, cable);
      last = p;
    }
  };
  for (const d of [-6.4, 0, 6.4]) strand(d, top - 1.7, run * .026, .24);
  // Telephone and cable television, slung lower and never quite tidy.
  strand(1.2, top - 15, run * .04, .5);
}

export function livedIn(k, buildings, parcel) {
  const { horizontal, vertical, pavement } = STREETS;
  const edge = pavement / 2;
  for (const b of buildings) {
    if (["square", "graveyard", "club"].includes(b.type)) continue;
    const { x, y: z } = toPixels(b), [w, d] = roomSize(b);
    let spaces = b.type === "home" ? 1 : 2;
    const nearest = horizontal.toSorted((p, q) => Math.abs(p - z) - Math.abs(q - z))[0];
    const away = nearest < z ? 1 : -1;
    for (const step of [22, 50, 78, 106])
      for (const side of hash(x, z) > .5 ? [1, -1] : [-1, 1]) {
        if (!spaces) break;
        const u = x + side * (w / 2 + step);
        if (parcel(u, nearest + away * (edge + 25.5), 30, 50, (px, pz) => parking(k, px, pz, away, hash(px, pz)))) spaces--;
      }
    for (const [dx, dz] of [[w / 2 + 14, d / 2 - 8], [-w / 2 - 14, d / 2 - 8], [w / 2 + 14, -d / 2 + 10]])
      if (parcel(x + dx, z + dz, 20, 11, (u, v) => bins(k, u, v))) break;
  }
  // One line of poles per street, in the verge behind the footway. Skip any
  // pole a building displaced and let the wire span the gap.
  for (const east of [true, false])
    for (const street of east ? horizontal : vertical) {
      let last;
      const length = east ? WORLD.width : WORLD.height;
      // The far verge from the camera's point of view. On the near side, the
      // wires would hang across every open room along the street.
      const verge = street + edge + 6;
      for (let t = 128; t < length; t += 24) {
        if (last && t - last.t < 168) continue;
        if ((east ? vertical : horizontal).some(c => Math.abs(c - t) < 70)) continue;
        const x = east ? t : verge, z = east ? verge : t;
        if (!parcel(x, z, 5, 5, (u, v) => powerPole(k, u, v, east, hash(u, v)))) continue;
        const next = { x, z, t };
        if (last && t - last.t < 420) wires(k, last, next, east);
        last = next;
      }
    }
  for (const x of vertical) for (const z of horizontal)
    for (const [dx, dz] of [[-94, 59], [94, -59], [120, 59]])
      if (parcel(x + dx, z + dz, 7, 7, (u, v) => hydrant(k, u, v))) break;
}
