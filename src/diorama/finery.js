// Gowns, ternos and barongs. Drawn in the torso frame: the waist is at 0, the
// collar near 6.5 and an adult's shoes near -9.
import { LatheGeometry, Vector2 } from "../vendor/three.module.min.js";
import { torso } from "./anatomy.js";
import { cushion } from "./furnishings.js";

const sides = [-1, 1], TAU = Math.PI * 2;
const lace = "#fffaf0", gold = "#d9ab55", thread = "#d8c596";

// A skirt whose folds deepen toward the hem.
function skirt(points, folds, depth) {
  const shape = new LatheGeometry(points.map(p => new Vector2(...p)), 72), p = shape.attributes.position;
  const low = points[0][1], high = points[points.length - 1][1];
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)), f = (high - p.getY(i)) / (high - low);
    const r = 1 + depth * f * Math.sin(a * folds) + depth * .4 * f * Math.sin(a * folds * 2 + 1);
    p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r);
  }
  shape.computeVertexNormals();
  return shape;
}
const ballgown = skirt([[4.7, -8.5], [4.72, -8.3], [4.25, -6.4], [3.55, -4], [2.7, -1.6], [2.05, -.1], [1.8, .7]], 13, .055);
const cocktail = skirt([[3.35, -5.6], [3.38, -5.4], [2.95, -3.4], [2.4, -1.3], [1.98, 0], [1.8, .6]], 10, .06);
const hem = new LatheGeometry([[2.28, -2.1], [2.3, -1.9], [2.12, -.6], [2.02, .5]].map(p => new Vector2(...p)), 28);

export function dressUp(k, a, close, seated) {
  if (a.dress) {
    const cloth = a.gown;
    k.model(torso, 0, 0, 0, 1.03, 1, 1.13, cloth);
    if (seated) {
      // Fabric rests over the lap and falls from the knees.
      k.model(cushion, 0, -.35, 1.9, 5, 2.6, 6, cloth);
      k.model(cushion, 0, -2, 4.1, 4.9, 4.4, 2, cloth);
    } else k.model(a.wedding ? ballgown : cocktail, 0, 0, 0, 1, 1, .86, cloth);
    k.model(cushion, 0, .55, 0, 4.1, .8, 3.1, a.wedding ? gold : a.shirt);
    // Butterfly sleeves stand up from each shoulder.
    for (const s of sides) {
      k.model(cushion, s * 2.35, 6.05, 0, 1.1, 2.6, 3, a.wedding ? lace : cloth, 0, 0, -s * .5);
      if (close) k.model(cushion, s * 2.75, 6.5, 0, .3, 2.5, 3.1, a.wedding ? "#ecdcb8" : a.shirt, 0, 0, -s * .5);
    }
    if (a.wedding) {
      if (close) for (let i = 0; i < 26; i++) {
        // Lace scallops around the hem and a beaded bodice.
        const t = i * TAU / 26;
        k.model(cushion, Math.sin(t) * 4.7, -8.1, Math.cos(t) * 4.05, 1, .9, .5, lace, t);
        if (i < 11) k.model(cushion, (i % 4 - 1.5) * .55, 2 + Math.floor(i / 4) * 1.1, 1.62 - .1 * Math.abs(i % 4 - 1.5), .2, .2, .12, gold);
      }
      // A flower crown holds a sheer veil in three overlapping falls.
      for (let i = 0; i < 12; i++) { const t = i * TAU / 12; k.model(cushion, Math.sin(t) * 1.3, 9.75, .05 + Math.cos(t) * 1.42, .62, .55, .62, i % 3 ? lace : "#f1b9ae", t); }
      for (const [x, turn, w] of [[0, 0, 4.4], [-1.5, .5, 2.8], [1.5, -.5, 2.8]]) for (const [y, h, z, tilt] of [[6.6, 6.6, -1.95, .04], [.4, 6.6, -2.6, .12], [-5.2, 5.6, -3.9, .26]]) {
        k.joint(x, y, z, turn, tilt); k.pane(0, 0, 0, w, h, "#ffffff"); k.pane(0, 0, -.12, w * .8, h, "#ffffff"); k.endJoint();
      }
    } else k.model(cushion, 1.05, 5.1, 1.5, .8, .8, .5, a.shirt);
    return true;
  }
  if (a.barong) {
    // Sheer pineapple cloth worn untucked, with embroidery down the front.
    const cloth = a.shirtShade;
    k.model(torso, 0, 0, 0, 1.035, 1, 1.17, cloth);
    if (!seated) k.model(hem, 0, 0, 0, 1, 1, .8, cloth);
    k.model(cushion, 0, 6.45, .05, 2.1, .75, 1.95, cloth);
    k.box(0, 3.3, 1.79, .34, 5.2, .1, thread, 0, -.035);
    if (close) {
      for (const s of sides) for (let i = 0; i < 6; i++) {
        k.model(cushion, s * (.62 + .1 * Math.sin(i * 2)), 1 + i * .82, 1.72, .34, .5, .16, thread, 0, 0, s * .6);
        k.model(cushion, s * 1, 1.35 + i * .82, 1.62, .2, .34, .14, gold, 0, 0, -s * .5);
      }
      for (let i = 0; i < 4; i++) k.model(cushion, 0, 1.6 + i * 1.2, 1.87, .17, .17, .1, gold);
    }
    if (a.wedding) { k.model(cushion, 1.25, 5, 1.6, .85, .85, .55, lace); k.model(cushion, 1.05, 4.5, 1.65, .3, .8, .2, "#4d7a4b", 0, 0, .4); }
    return true;
  }
  return false;
}
