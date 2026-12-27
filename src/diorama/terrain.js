import { buildCountryRoads, limits } from "./country-roads.js";
import * as T from "../vendor/three.module.min.js";
import { STREETS, toPixels } from "../layout.js";
import { roomSize } from "../spaces.js";
import { entrancePaths } from "../navigation.js";
import { BUS_STOPS } from "../transit.js";
import { spray } from "./foliage.js";
import { asphalt, paving, weatherPaint } from "./pavement.js";
import { waterfront } from "./waterfront.js";

// A worn central patch of bluestone setts rounds off each junction.
function setts(ctx, random, n) {
  ctx.translate(n / 2, n / 2);
  const step = n / 36;
  for (let ring = 1; ring <= 26; ring++) {
    const r = ring * step;
    const count = Math.round(3.8 * ring);
    const arc = Math.PI * 2 / count;
    const shift = random() * arc;
    for (let i = 0; i < count; i++) {
      const a = shift + i * arc;
      ctx.beginPath();
      ctx.arc(0, 0, r, a, a + arc);
      ctx.arc(0, 0, r - step, a + arc, a, true);
      ctx.closePath();
      ctx.fillStyle = ring === 4 || ring === 8 ? "#cab49442" :
        random() < .45 ? "#1329422b" : "#ffefcd14";
      ctx.fill();
      ctx.strokeStyle = "#27323875";
      ctx.stroke();
    }
  }
}

// Tiled, seeded, multiscale grain. These small textures only exist in memory.
function makeTile(type) {
  const el = document.createElement("canvas");
  // About 10 texels per world unit on the walk. The old brick crossing
  // batch now holds all the worn paint, with a much smaller texture.
  const [n,h] = { road:[1024,512], stone:[1024,256], brick:[512,96] }[type] ?? [512,512];
  el.width = n;
  el.height = h;
  const ctx = el.getContext("2d");
  let seed = 371;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const layers = [4, 12, 32, 110].map((size) => {
    const grid = Float32Array.from({ length: size * size }, () => random() - 0.5);
    return (x, y) => {
      x = (x / n) * size;
      y = (y / n) * size;
      const i = Math.floor(x),
        j = Math.floor(y),
        a = x - i,
        b = y - j;
      const top = j * size,
        bottom = ((j + 1) % size) * size,
        next = (i + 1) % size;
      return (
        ((1 - a) * grid[top + i] + a * grid[top + next]) * (1 - b) +
        ((1 - a) * grid[bottom + i] + a * grid[bottom + next]) * b
      );
    };
  });
  const base = {
    grass: [128, 141, 92],
    road: [92, 91, 90],
    setts: [112, 109, 104],
    brick: [220, 211, 193],
    water: [58, 104, 108],
    stone: [165, 158, 147],
  }[type];
  const tint = type === "grass" ? [1.45, 1, .32] : type === "water" ? [.9, .9, .9] : [.48, .48, .48];
  const strength = type === "water" ? .12 : type === "grass" ? .55 : type === "road" ? 1.1 : 1.05;
  const pixels = ctx.createImageData(n, h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < n; i++) {
      const index = 4 * (j * n + i),
        broad = (layers[0](i, j) * 30 + layers[1](i, j) * 17) * (type === "road" ? .45 : 1);
      const grain = (random() - 0.5) * 15 + layers[2](i, j) * 18 + layers[3](i, j) * 10;
      for (let k = 0; k < 3; k++)
        pixels.data[index + k] = base[k] + broad * tint[k] + grain * strength;
      pixels.data[index + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  if (type === "grass") {
    // The broad washes carry at a distance, with groups of blades up close.
    for (let i = 0; i < 1050; i++) {
      const x = random() * n, z = random() * n;
      ctx.fillStyle = random() < .5 ? "#3969521c" : "#e8ce791c";
      const angle = .24 + Math.sin(.041 * z + .02 * x) * .5;
      for (let j = 0; j < 5; j++) {
        ctx.beginPath();
        ctx.ellipse(x + random() * 9, z + random() * 9, 2 + random() * 6, 1.2, angle, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (type === "water") {
    for (let i = 0; i < 230; i++) {
      ctx.fillStyle = random() > 0.4 ? "#e0fff659" : "#2055682b";
      ctx.fillRect(random() * n, random() * n, 4 + random() * 24, 1 + random() * 1.9);
    }
  } else if (type === "road") asphalt(ctx, random, n, h);
  else if (type === "stone") paving(ctx, random, n, h);
  else if (type === "brick") weatherPaint(ctx, random, n, h);
  else setts(ctx, random, n);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.wrapT = h === n ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  map.anisotropy = 4;
  return map;
}

// Pool all stretches of each finish into a single draw. Local UVs keep stone
// courses and wheel tracks parallel to the street on both axes.
function addSurfaces(k, batches) {
  for (const [finish,batch] of Object.entries(batches)) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(batch.points, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(batch.uv, 2));
    geometry.setIndex(batch.indices);
    geometry.computeVertexNormals();
    const material = new T.MeshLambertMaterial({ map: batch.map, alphaTest: finish === "brick" ? .48 : 0 });
    const mesh = new T.Mesh(geometry, material);
    material.userData.finish = mesh.userData.finish = finish;
    mesh.userData.surface = true;
    mesh.receiveShadow = true;
    k.group.add(mesh);
  }
}

const quarter = Math.PI / 2;
const bend = new T.CylinderGeometry(1, 1, 1, 14, 1, false, 0, quarter);
const limestone = "#b2a290", clay = "#856353", gutter = "#313943";

function corner(k, x, z, angle, radius) {
  // Concentric quarter sections round the actual kerb, its riser and gutter.
  for (const [r, top, paint] of [
    [radius + 3, .59, gutter], [radius, 1.22, limestone],
    [radius - 2.6, 1.25, clay], [radius - 4, 1.28, "#bbae95"],
  ]) k.model(bend, x, top / 2, z, r, top, r, paint, angle);
  for (let i = 1; i < 6; i++) {
    const a = angle + i * quarter / 6;
    const r = (radius - 4) / 2;
    k.box(x + Math.sin(a) * r, 1.3, z + Math.cos(a) * r, .32, .06, 2 * r, "#998970", a);
  }
}

// The spray mesh, flattened and turned on the ground, makes a curled leaf
// with lobes. Most collect in the gutter, a few blow onto the pavement.
function fallenLeaves(k, random, x, street, curb) {
  const autumn = ["#9b5a29", "#673923", "#b8752c", "#c28439", "#99512a"];
  for (let i = 0; i < 34; i++) {
    const pile = x + (random() - .5) * 266;
    for (let j = 0; j < 5; j++) {
      const u = pile + (random() - .5) * (j === 0 ? 25 : 8);
      const edge = j ? curb - .6 - random() * 1.8 : curb + 3.7 + random() ** 3 * 9;
      const z = street - edge, y = j ? .59 : 1;
      const size = .33 + random() * .58;
      k.model(spray, u, y + .025, z, size, .14, size * .68, autumn[(i + j) % 5], random() * 6.28);
      if (size > .64) k.shade(u, z, size, .53, .28, y + .015);
    }
  }
}

export function terrain(k) {
  const batches = {};
  const batchFor = type => batches[type] ??= { points: [], uv: [], indices: [], map: makeTile(type) };
  function surface(x, z, w, d, y, type, east = true) {
    const kerb = type === "kerb";
    if (kerb) type = "stone";
    const batch = batchFor(type);
    const repeat = { grass: 560, water: 260, road: 120, stone: 96, brick: 24 }[type];
    const u = repeat ? (east ? w : d) / repeat : 1;
    const v = type === "grass" || type === "water" ? d / repeat : kerb ? 1/8 : 1;
    // Offset the short painted strips so adjacent lines wear differently.
    const phase = type === "brick" ? ((x * .39 + z * .73) % 1) : 0;
    const start = batch.points.length / 3;
    for (const [i, j] of [[0, 0], [0, 1], [1, 1], [1, 0]]) {
      batch.points.push(x + (i - .5) * w, y, z + (j - .5) * d);
      batch.uv.push(phase + (east ? i : j) * u, (east ? 1 - j : i) * v);
    }
    batch.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    return batch.map;
  }
  waterfront(k, batchFor("grass"), batchFor("water"), batchFor("stone"));
  let seed = 1138;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const { horizontal, vertical, asphalt, pavement } = STREETS;
  const cafe = BUS_STOPS.find(stop => stop.side === "north").curb;
  const curb = asphalt / 2, outside = pavement / 2, walk = outside - curb;
  const parkRoad = horizontal.find(v => v > cafe.y && v - cafe.y < outside);
  for (const x of vertical) for (const z of horizontal) {
    surface(x, z, pavement, pavement, .54, "setts");
    for (let i = 0; i < 4; i++) {
      const dx = i < 2 ? -outside : outside, dz = i === 0 || i === 3 ? -outside : outside;
      corner(k, x + dx, z + dz, i * quarter, walk);
    }
  }
  buildCountryRoads(k, batchFor);
  for (const east of [true, false]) {
    const [start,finish] = limits(east);
    const span = finish-start, mid = (start+finish)/2;
    const points = east ? horizontal : vertical;
    const cross = east ? vertical : horizontal;
    for (const v of points) {
      const plate = (a, b, len, dep, y, col, h = 0.14) => {
        k.box(east ? a : v + b, y - h / 2, east ? v + b : a, east ? len : dep, h, east ? dep : len, col);
      };
      const strip = (a, b, len, dep, height, style) =>
        surface(east ? a : v + b, east ? v + b : a, east ? len : dep, east ? dep : len, height, style, east);
      const drain = (a, sign) => {
        plate(a, sign * (curb - 1.55), 8, 3, .66, "#21282b");
        for (const edge of [-1, 1])
          plate(a, sign * (curb - 1.55) + edge * 1.29, 8, .33, .73, "#656867");
        for (let t = -3.7; t < 3.9; t += .74)
          plate(a + t, sign * (curb - 1.55), .28, 2.6, .73, "#595e5d");
      };
      strip(mid, 0, span, asphalt, east ? 0.43 : 0.49, "road");
      for (const sign of [-1, 1]) {
        const outer = [start, ...cross.map((p) => p + outside)];
        const ends = [...cross.map((p) => p - outside), finish];
        for (let i = 0; i < outer.length; i++) {
          const len = ends[i] - outer[i],
            center = (ends[i] + outer[i]) / 2;
          strip(center, sign * (curb + walk / 2), len, walk, 1, "stone");
          plate(center, sign * (curb + 1.5), len, 3, 1.24, "#766657", 1.24);
          strip(center, sign * (curb + 1.5), len, 3, 1.28, "kerb");
          plate(center, sign * (outside - 1), len, 2, .96, "#857869", .95);
          plate(center, sign * (curb - 1.5), len, 3, .59, gutter);
          strip(center, sign * (curb - 3.4), len, .78, .63, "brick");
          drain(sign < 0 ? ends[i] - 56 : outer[i] + 56, sign);
          if (east && sign < 0 && v === parkRoad && cafe.x > outer[i] && cafe.x < ends[i]) {
            drain(cafe.x - 56, sign);
            drain(cafe.x + 18, sign);
          }
          if (sign < 0) continue;
          for (let a = outer[i] + 36; a < ends[i] - 40; a += 35) {
            if (cross.some(t => Math.abs(t - a) <= STREETS.crosswalkOffset + STREETS.stopGap + 9)) continue;
            strip(a, 0, 15 + random() * 1.5, .92, .63, "brick");
          }
        }
        for (const t of cross) {
          const zebra = t + sign * STREETS.crosswalkOffset;
          for (let i = -24; i <= 24; i += 6)
            strip(zebra, i, 19, 3, .65, "brick");
          const stop = zebra + sign * STREETS.stopGap;
          surface(east ? stop : v + sign * 14, east ? v - sign * 14 : stop,
            east ? 1.85 : 24, east ? 24 : 1.85, .65, "brick", !east);
          for (const side of [-1,1]) {
            for (const offset of [-6, 0, 6])
              plate(zebra + offset, side * 34, 5, 3, 1.29, "#dca658");
            plate(zebra, side * 29, 20, 2.5, 0.75, "#c5c0ad", 0.7);
          }
        }
      }
    }
  }
  if (parkRoad !== undefined) fallenLeaves(k, random, cafe.x - 45, parkRoad, curb);
  addSurfaces(k, batches);
  return batches.water.map;
}

const flagstones = ["#cdbb9d", "#d9c8ab", "#c5b393", "#d4c1a2", "#d0bb9a"];

export function buildPaths(kit, buildings) {
  return entrancePaths(buildings).map(({ building: b, points }) => {
    const p = toPixels(b),
      [w, h] = roomSize(b);
    const edge = b.type === "home" ? "#a48a71" : "#a46b52";
    const path = [{ x: p.x, y: p.y + h / 2 }, ...points];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        next = path[i];
      const dx = next.x - a.x,
        dz = next.y - a.y,
        len = Math.hypot(dx, dz),
        angle = Math.atan2(dx, dz);
      const x = (a.x + next.x) / 2,
        z = (a.y + next.y) / 2;
      // A clay border follows the full route. Dress the paving to fit each
      // run so diagonal turns never leave a tiny sliver of cut stone.
      kit.box(x, .18, z, 17, .33, len + .2, edge, angle);
      if (i > 1) {
        kit.cylinder(a.x, .16, a.y, 8.5, 8.5, .32, edge);
        kit.cylinder(a.x, .32, a.y, 7, 7, .19, "#c6b597");
      }
      const count = Math.max(1, Math.round(len / 9));
      for (let j = 0; j < count; j++) {
        const t = (j + .5) / count;
        const flag = Math.round(x + z + j * 7 + j * j) % flagstones.length;
        kit.box(a.x + t * dx, .355 + .015 * (i % 3), a.y + t * dz,
          14, .19, Math.max(.1, len / count - .28), flagstones[flag], angle);
      }
    }
    if (b.type !== "square" && b.type !== "graveyard") {
      kit.shade(p.x, p.y, w * 0.85, h * 0.85, 0.41);
      kit.box(p.x, 0.2, p.y, w + 9, 0.4, h + 8, "#c0b295");
      kit.box(p.x, 0.55, p.y + h / 2 + 4, 24, 1.08, 10, "#cfc1a8");
    }
    return path;
  });
}
