import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";

// Shared unit meshes. Rotation, proportions and colour vary per instance.
function mesh(name, points, faces, leaves = true) {
  const shape = new BufferGeometry();
  shape.name = name;
  shape.setAttribute("position", new Float32BufferAttribute(points, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  // The outdoor shader breaks anything marked as leaf into twigs and gaps.
  if (leaves) shape.setAttribute("leaf", new Float32BufferAttribute(new Float32Array(points.length / 3).fill(1), 1));
  return shape;
}

// Buttress ridges narrow into the trunk and flare out into the topsoil.
// The lower rim extends below grade to hide the join even on leaning trees.
function rootFlare() {
  const points = [], faces = [];
  const profile = [.32, .14, .12, .24, .13, .30, .13, .11, .26, .14, .27, .12];
  for (const [i, width] of profile.entries()) {
    const angle = 2 * Math.PI * i / profile.length;
    for (const [rise, r, twist] of [[-.065, width, 0], [.072, .061 + .29 * width, .11], [.28, .073, .18]]) {
      points.push(Math.sin(angle + twist) * r, rise, Math.cos(angle + twist) * r);
    }
    const j = 3 * i, next = 3 * ((i + 1) % profile.length);
    faces.push(j,next,j+1, next,next+1,j+1, j+1,next+1,j+2, next+1,next+2,j+2);
  }
  return mesh("Root flare", points, faces, false);
}
export const roots = rootFlare();

// Fold the end of each fir branch down past the surrounding tier. The buried
// inner ring keeps the trunk in shade, while pairs of tips split its edge.
function crown() {
  const points = [0, -.03, 0, .045, 1, -.09], faces = [];
  const count = 8;
  for (let i = 0; i < count; i++) {
    const angle = i * 2 * Math.PI / count;
    const size = .91 + .12 * Math.sin(i * 5.4);
    const drop = .1 + .12 * Math.sin(i * 3.3 + 1);
    const tip = (offset, h, r) => points.push(Math.sin(angle + offset) * r, h, Math.cos(angle + offset) * r);
    tip(-.39, .08, size * .46);
    tip(-.04, .12, size * .79);
    tip(-.16, -drop, size);
    tip(.17, -.06 - drop, size * .96);
    const j = 2 + 4 * i, next = 2 + 4 * ((i + 1) % count);
    faces.push(0, next, j, 1, j, j+1, 1, j+1, next,
      j, j+2, j+1, j+1, j+3, next, j+1, j+2, j+3);
  }
  return mesh("Fir branches", points, faces);
}

// A compact, shady centre and separate folded fans. Use the same geometry
// for every shrub and bough. A changing local yaw keeps the edges irregular.
function lobes() {
  const points = [0,-.57,0, .07,.74,-.11], faces = [];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n;
    for (const [angle, y, size] of [[a,-.31,.62], [a+.29,.1,.82], [a+.11,.55,.61]]) {
      const r = size * (1 + .16 * Math.sin(angle * 3 + 2 * y) + .12 * Math.sin(i * 4 + 6 * y));
      points.push(r * Math.sin(angle), y + .085 * Math.cos(i * 4.2 + y * 3), r * Math.cos(angle));
    }
    const b = 2 + 3 * i, c = 2 + 3 * ((i + 1) % n);
    faces.push(0,c,b, b,c,b+1, c,c+1,b+1, b+1,c+1,b+2, c+1,c+2,b+2, b+2,c+2,1);
  }
  // Shoots share a buried base with their neighbours instead of repeating
  // a separate stem for every tuft across thousands of trees and hedges.
  const stem = points.length / 3;
  points.push(0, -.16, 0, 0, .33, 0);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39996, h = i / 21 * 1.48 - .54;
    const r = Math.sqrt(1 - h*h) * (.89 + .12 * Math.cos(i * 2.7));
    const w = .197 + .064 * Math.sin(i * 4.1);
    const base = h < .24 ? stem : stem + 1, tip = points.length / 3;
    const point = (u,v,y) => points.push(Math.sin(a)*v + Math.cos(a)*u, y, Math.cos(a)*v - Math.sin(a)*u);
    point(-w, r*1.11, h-.12);
    point(w*.1, r*.93, h+.04);
    point(w*.85, r*1.08, h-.09);
    faces.push(base, tip, tip+1, base, tip+1, tip+2);
  }
  return mesh("Broadleaf crown", points, faces);
}

export const bough = lobes();
// District-cull the dense broadleaf masses. The small fir tiers and leaf
// sprays each share one town-wide batch to avoid dozens of tiny draw calls.
bough.userData.foliage = true;
export const whorl = crown();
export const spray = mesh("Leaf spray", [
  -.16,  .08, -.56,   -.72, .29, -.04,   -.92, .25, .68,   -.37, .49, .56,
  -.25,  .36,   .9,    .02, .39,  .76,    .35, .42,   1,    .52, .31, .52,
   .84,  .32,  .71,    .72, .12, -.12,    .07, .86, .18,
], [0,1,10, 1,2,10, 2,3,10, 3,4,10, 4,5,10, 5,6,10, 6,7,10, 7,8,10, 8,9,10, 9,0,10]);

// A hanging willow branch divides into streamers of uneven length. Each
// bends out from the fork, over its own shoulder, then falls almost straight.
// Narrow leaves interrupt the outer edge without adding separate instances.
function streamers() {
  const points = [], faces = [];
  for (let i = 0; i < 5; i++) {
    const dx = (i - 2) * .185;
    const dy = [.75, .94, .84, 1, .67][i];
    const dz = .9 + .13 * Math.sin(i * 2.8);
    const width = .069 + .024 * Math.cos(i * 2.4);
    const path = [[0,0], [.48,.06], [.85,-.035], [1,-.27], [1.03,-.51], [1,-.76], [.94,-1]];
    let last;
    for (const [j,[out,fall]] of path.entries()) {
      const x = out * dx + .044 * Math.sin(2.4*i + j*1.6);
      const y = dy * fall, z = out * dz;
      const half = width * (1 - .69 * fall*fall);
      const a = points.length / 3;
      points.push(x-half, y, z+.031*Math.cos(i+j), x+half, y, z-.025*Math.sin(i+j));
      if (j) faces.push(last, a, last+1, last+1, a, a+1);
      if (j >= 3) {
        // Long tips between the ribbons lean outwards under their own weight.
        points.push(x - 1.78*half, y-.082, z+.066, x+1.96*half, y-.114, z+.049);
        faces.push(last, a+2, last+1, last+1, a, a+3);
      }
      last = a;
    }
  }
  return mesh("Trailing willow leaves", points, faces);
}
const curtain = streamers();

export function weepingWillow(k, x, z, r) {
  const bark = "#614536", exposed = "#896244";
  const phase = x * .37 + z * .25;
  const branch = (a, b, width, color) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    k.cylinder(x + (a[0] + b[0]) * r / 2, (a[1] + b[1]) * r / 2,
      z + (a[2] + b[2]) * r / 2, width * .6 * r, width * r,
      r * (Math.hypot(dx, dy, dz) + .55 * width), color, 7,
      Math.atan2(dx, dz), Math.atan2(Math.hypot(dx, dz), dy));
  };
  k.shade(x, z, 1.22 * r, r, .34);
  const knee = [.10, .38, .06], fork = [-.1, .79, .11];
  branch([0, 0, 0], knee, .145, bark);
  branch(knee, fork, .112, bark);
  branch(knee, [.38, .94, -.09], .079, exposed);
  branch([.38, .94, -.09], [.42, 1.34, -.11], .054, bark);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + phase, dx = Math.sin(a), dz = Math.cos(a);
    branch([.038, .17, .03], [dx * .35, 0, dz * .29], .057, bark);
    branch(fork, [dx * .55, 1.32 + .14 * dx, dz * .51], .066, bark);
  }
  k.model(bough, x, 1.46 * r, z, .73 * r, .54 * r, .74 * r, "#426e49", phase);
  // Uneven lengths expose the fork on the front right. The inner, shorter
  // layer folds over the first like the raised ridge of a windswept crown.
  const colors = ["#294b3b", "#477756", "#658a51", "#8da65d", "#a8b967"];
  for (let layer = 0; layer < 2; layer++) {
    const count = layer ? 9 : 15;
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count + phase + layer * .39;
      const dx = Math.sin(a), dz = Math.cos(a);
      const bend = Math.sin(3 * a + .5), sunny = dz - dx;
      const reach = layer ? .17 : .39 + .09 * bend;
      const u = x + r * (reach * dx - .06 - .12 * layer), v = z + r * reach * dz;
      const h = r * ((layer ? 1.76 : 1.46) + .09 * bend + .05 * Math.cos(a * 5));
      const gap = Math.max(0, .64 * dx + .77 * dz) ** 3;
      const length = layer ? .71 + .14 * bend : .78 * h / r + .11 * Math.sin(5 * a) - .71 * gap;
      const tone = (sunny > .55 ? 2 : sunny > -.7 ? 1 : 0) + layer;
      k.model(bough, u, h - .03 * r, v, .44 * r, .26 * r, .36 * r, colors[tone], a, .24);
      k.model(curtain, u, h, v, r * (.48 + .09 * bend), r * length, r * (.52 + .05 * dx),
        colors[tone + i % 2], a, 0, .11 * bend);
      k.model(curtain, u, h, v, .24 * r, Math.min(.86*h, r * length * (1.03 + .18 * bend)), r * (.58 + .06 * dx),
        colors[Math.min(4, tone + 1 + i % 2)], a + .24, 0, .15 * bend);
      // A few lighter tufts cross the shoulders of the drooping sprays.
      for (let j = 0; j < 4; j++) {
        const angle = a + j * 2.4;
        k.model(spray, u + .18*r*Math.sin(angle), h + (.12 + .035*Math.sin(i+j))*r,
          v + .21*r*Math.cos(angle), .115*r, .085*r, .16*r, colors[tone + j%2], angle, .26, .2*bend);
      }
    }
  }
}
