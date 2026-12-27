import { roomSize } from "../spaces.js";
import { buildingBounds, intersects, toPixels } from "../layout.js";
import { publicWalks } from "../lanes.js";
import { bough, spray } from "./foliage.js";

// Dressing follows the real homes, down to the set-back of their front steps.
// Everything here goes into existing primitive and foliage instance pools.
const pine = "#355749", cream = "#f4e4be", oak = "#966144";
const blossom = ["#dd715f", "#f4ba48", "#a79bd5", "#f4e3bd"];
const leaves = ["#457249", "#587f44", "#729347", "#5c8349"];

function border(k, x, z, length, vertical, hedge, accent) {
  // Local u runs along the boundary. Caps are discontinuous at gate posts.
  const X = u => vertical ? x : x + u, Z = u => vertical ? z + u : z;
  const block = (u, y, w, h, d, color) =>
    k.box(X(u), y, Z(u), vertical ? d : w, h, vertical ? w : d, color);
  block(0, .48, length, .96, 6.5, "#897c5a");
  if (hedge) {
    block(0, 3.35, length - 2, 5.5, 5.5, "#396340");
    const count = Math.ceil(length / 9);
    for (let i = 0; i < count; i++) {
      const t = (length - 10) * (i / (count - 1) - .5);
      const h = 5.3 + Math.sin(i * 2.4 + x) * .84;
      k.model(bough, X(t), h, Z(t), vertical ? 4.2 : 6, 4.3, vertical ? 6 : 4.2,
        leaves[(i + accent) % 4], i % 2 ? .16 : -.15);
      if (i % 3 === 1) k.model(spray, X(t), h + 2.2, Z(t), 3.7, 3, 4, "#94ae60", i);
    }
  } else {
    const coping = accent % 2 ? "#d9b68b" : "#d5c6aa";
    block(0, 3.6, length, 6.4, 4, accent % 2 ? "#ab7758" : "#938575");
    block(0, 7.2, length, 1.1, 5.1, coping);
    const count = Math.ceil(length / 37);
    for (let i = 0; i <= count; i++) {
      const t = (length - 6) * (i / count - .5);
      block(t, 4.7, 5, 9.4, 5, "#ac967e");
      block(t, 9.65, 5.8, 1.2, 5.8, coping);
    }
  }
}

// Raised beds are deliberately a little untidy around the edges.
function flowers(k, x, z, accent) {
  k.box(x, 1.6, z, 28, 3.2, 10, oak);
  k.box(x, 3.3, z, 26, .5, 8, "#624734");
  for (let i = 0; i < 6; i++) {
    const u = x + 4.3 * i - 10.75, v = z + (i % 2 ? 1.8 : -1.8);
    const h = 5 + Math.sin(i + x) * 1.4;
    k.model(spray, u, 3.4, v, 4.2, h, 4.4, leaves[i % 4], i * 2.4);
    k.model(bough, u, h + 3, v, 2.3, 2.1, 2.2, i === 3 ? cream : blossom[accent], i);
  }
}

function fruitTree(k, x, z, phase) {
  k.shade(x, z, 17, 16, .35, .2);
  k.cylinder(x, 7, z, 1.5, 1.5, 14, "#654935", 8);
  for (let i = 0; i < 5; i++) {
    const a = phase + i * 2.4;
    const u = x + Math.sin(a) * 6, v = z + Math.cos(a) * 6, y = 14 + 2 * i;
    k.beam(x, 8 + i, z, u, y, v, 1.33, "#72573b");
    k.model(bough, u, y, v, 9, 8, 8.5, leaves[i % 4], a);
    k.model(spray, u, y + 4.1, v, 7, 5.8, 7, i > 2 ? "#a5b861" : "#789747", a);
    for (const side of [-1, 1])
      k.ball(u + 4.4 * side, y + side, v + 6, 1.63, 1.68, 1.58, phase > 3 ? "#f8b536" : "#d14c32");
  }
}

// A parasol shades the table and benches on a brick apron.
function diningTerrace(k, x, z, accent) {
  k.box(x, .22, z, 51, .44, 40, "#91614a");
  for (let i = -3; i <= 3; i++)
    k.box(x + i * 7, .47, z, 6.7, .23, 38, i % 2 ? "#ba8061" : "#c38e6b");
  k.shade(x, z, 22, 15, .38, .64);
  for (const dx of [-9, 9]) {
    k.box(x + dx, 4.5, z, 2, 8, 12, "#714630");
    k.box(x + dx, 3.1, z, 2, 1.9, 27, "#714630");
  }
  for (const dz of [-5, 0, 5]) k.box(x, 9.3, z + dz, 28, 1.5, 4.7, "#deab6a");
  for (const side of [-1, 1]) k.box(x, 4.8, z + side * 11, 28, 1.3, 5, "#dca16a");
  k.cylinder(x + 5, 12.2, z, .62, .62, 23, pine, 8);
  k.cylinder(x + 5, 22.4, z, 1, 15, 6.6, accent === 1 ? "#cb7158" : "#40877e", 8);
  k.cylinder(x + 5, 18.7, z, 15, 15, 1.3, cream, 8);
  k.ball(x + 5, 26, z, 1.25, 1.25, 1.25, oak);
}

function washingLine(k, x, z) {
  for (const side of [-1, 1]) {
    k.box(x + 23 * side, 10, z, 1.7, 20, 1.7, pine);
    k.box(x + 23 * side, 19.2, z, 1.8, 1.6, 11, pine);
  }
  for (const dz of [-4, 4]) {
    for (const side of [-1, 1]) k.beam(x + side * 23, 19, z + dz, x, 17.8, z + dz, .32, "#807057");
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 10.5, h = 8 + (i % 3) * 1.45;
      const y = 17.8 + Math.abs(u) * 1.2 / 23;
      k.box(x + u, y - h / 2, z + dz + .8, 8.3, h, .48,
        [cream, "#b2d6d3", "#c07d63", "#ece0cc"][dz > 0 ? i : 3 - i], 0, -.15);
      for (const edge of [-3, 3]) k.box(x + u + edge, y, z + dz, .7, 1.4, .8, oak);
    }
  }
}

// Reach a home's rear gate across a short lawn. Step stones are low enough
// to sit below the route paving, which owns every pedestrian and vehicle path.
function backGarden(k, x, z, accent) {
  for (let i = -3; i <= 3; i++)
    k.box(x + Math.sin(i * 1.2) * 2.5, .15, z + i * 9.3, 11.8, .3, 7.8,
      i % 2 ? "#c4b291" : "#d6c4a1", .05 * Math.cos(i));
  const side = accent < 2 ? -1 : 1;
  const u = x + 35 * side, v = x - 36 * side;
  fruitTree(k, u + 9 * side, z - 6, accent * 2 + .41);
  flowers(k, u, z + 21, accent);
  for (const dz of [-12, 12]) k.box(x - 14 * side, .15, z + dz, 8, .3, 7.6, "#cebc9d");
  if (accent === 1 || accent === 0) diningTerrace(k, v, z, accent);
  else {
    washingLine(k, v, z - 4);
    flowers(k, v, z + 19, (accent + 1) % 4);
  }
  for (const sign of [-1, 1])
    border(k, x + sign * 37, z - 29, 56, false, sign === side, accent);
}

function houseGrounds(k, b, parcel) {
  const { x, y: z } = toPixels(b);
  const [width, depth] = roomSize(b);
  const accent = Math.round(x / 10 + z / 20) % 4;
  const margin = width / 2 + 16, rear = z - depth / 2 - 34;
  for (const side of [-1, 1]) {
    // Check the sides separately. Even the close-packed lots retain a
    // garden on the side opposite a narrow walk to the main avenue.
    const u = x + side * margin;
    parcel(u, z - 8, 9, depth + 41, () =>
      border(k, u, z - 8, depth + 41, true, accent % 2 === 0, accent));
    const center = x + side * (margin + 10) / 2;
    parcel(center, rear, margin - 10, 9, () =>
      border(k, center, rear, margin - 10, false, accent % 2 !== 0, accent));
    // Leave the front gate and all turns in the entrance walk clear.
    const gate = x + side * 45, front = z + depth / 2 + 22;
    parcel(gate, front, 48, 5.8, () => {
      k.box(gate, 1.35, front, 47, 2.7, 5.6, oak);
      k.box(gate, 3.4, front, 46, 1.5, 5.1, pine);
      for (let i = -3; i <= 3; i++) {
        k.model(bough, gate + i * 6.5, 5, front, 4, 3, 3, leaves[(i + 3) % 4]);
        k.model(bough, gate + i * 6.5, 7, front, 2.4, 2, 2, i % 3 ? blossom[accent] : cream, i);
      }
      const post = gate - side * 22;
      k.box(post, 5.5, front, 2.1, 11, 2.1, pine);
      if (side > 0) {
        k.box(post, 12.5, front, 4, 3.6, 5, "#ad4432");
        k.box(post, 13.1, front + 2.55, 3, .65, .24, "#34423e");
      } else {
        k.glass(post, 12.5, front, 3.2, 3.6, 3.2, "#ffebad");
        k.box(post, 14.6, front, 4.2, .8, 4.2, pine);
        k.halo(post, 12.5, front, 13, "#ffb969");
      }
    });
  }
  // Older properties back directly onto a road or community plot. Only
  // establish a larger kitchen garden if the entire strip is free.
  const garden = rear - 40;
  if (garden >= 34) parcel(x, garden, 136, 68, () => backGarden(k, x, garden, accent));
  else if (rear >= 52)
    parcel(x, rear - 29, 136, 44, () => {
      fruitTree(k, x - 44, rear - 29, accent * 2);
      for (const dz of [-38, -20]) flowers(k, x + 31, rear + dz, (accent + 1) % 4);
      border(k, x, rear - 45, 130, false, false, accent);
    });
}

// Southern allotments are paired, with a 13-unit strip between the beds.
// Link that strip to the public walk only while the endpoints exist.
function allotmentGate(k, parcel, walks, lots, x, edge) {
  const lane = 1240;
  const connected = walks.some(line => line.some(([u, z], i) =>
    i && z === lane && line[i-1][1] === lane && (u - x) * (line[i-1][0] - x) <= 0));
  const fields = {left:x - 132.5, right:x + 132.5, top:edge, bottom:edge + 88};
  if (!connected || lots.some(box => intersects(box, fields))) return;
  // Entrance paths can run parallel to the public walk one grid half-step
  // farther south. A low stone apron sits under both types of paving.
  const start = lane + 20, end = edge + 87;
  if (!parcel(x, (start + end) / 2, 12, end - start, () => {
    k.box(x, .08, (start + end) / 2, 12, .16, end - start, "#a18b66");
    k.box(x, .17, (start + end) / 2, 10.5, .12, end - start, "#d5bd94");
  })) return;
  k.box(x, .12, start - 5, 11, .24, 10, "#c4ad88");
  const z = edge - 20;
  for (const side of [-1, 1]) {
    parcel(x + side * 70, z - 8, 110, 10, (u,v) => border(k, u, v, 110, false, true, 1));
    if (edge > 1300) parcel(x + side * 50, z - 29, 30, 12, (u,v) => flowers(k, u, v, 3));
  }
  // Reserve both halves before adding the joined rose arbor.
  if (![-1, 1].every(s => parcel(x + 10.5 * s, z, 9, 19))) return;
  for (const side of [-1, 1]) {
    const u = x + side * 10.5;
    parcel(u, z, 9, 19, () => {
      for (const dz of [-7, 7]) k.box(u, 11, z + dz, 1.7, 22, 1.7, pine);
      k.box(u, 22, z, 2.2, 2.4, 19, oak);
      for (let i = 0; i < 6; i++) {
        k.model(bough, u, 3 + 4 * i, z + Math.sin(i) * 4, 4.3, 5.2, 4.6, leaves[i % 4], i);
        k.model(bough, u - side * 2.7, 5 + 4 * i, z + Math.sin(i) * 4 + 2, 1.7, 1.5, 1.7, i % 3 ? "#cc6471" : cream, i);
      }
    });
  }
  for (let i = -2; i <= 2; i++) k.box(x, 23.75, z + i * 4, 29, 1.4, 1.6, oak);
}

export function neighborhoods(k, buildings, parcel) {
  for (const b of buildings) if (b.type === "home") houseGrounds(k, b, parcel);
  const walks = publicWalks(buildings);
  const lots = buildings.map(b => buildingBounds(b, 3));
  allotmentGate(k, parcel, walks, lots, 261.5, 1324);
  allotmentGate(k, parcel, walks, lots, 1676.5, 1296);
}
