import * as T from "../vendor/three.module.min.js";
import { STREETS, toPixels } from "../layout.js";
import { roomSize } from "../spaces.js";
import { entrancePaths } from "../navigation.js";

// Tiled, seeded, multiscale grain. These small textures only exist in memory.
function makeTile(type) {
  const el = document.createElement("canvas"),
    n = 512;
  el.width = el.height = n;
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
    grass: [124, 151, 92],
    road: [87, 94, 98],
    water: [62, 134, 144],
    stone: [189, 181, 161],
  }[type];
  const pixels = ctx.createImageData(n, n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const index = 4 * (j * n + i),
        broad = layers[0](i, j) * 30 + layers[1](i, j) * 17;
      const grain = (random() - 0.5) * 18 + layers[2](i, j) * 18 + layers[3](i, j) * 10;
      for (let k = 0; k < 3; k++) {
        const tint = type === "grass" ? [1.3, 0.85, 0.32][k] : type === "water" ? 0.9 : 0.48;
        pixels.data[index + k] = base[k] + broad * tint + grain * (type === "water" ? 0.12 : 0.75);
      }
      pixels.data[index + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  if (type === "grass") {
    for (let i = 0; i < 4600; i++) {
      const x = random() * n,
        z = random() * n;
      ctx.fillStyle = random() < 0.48 ? "#50723031" : "#f4ee9840";
      for (let k = 0; k < 4; k++) ctx.fillRect(x + random() * 7, z + random() * 7, 1, 2);
    }
  } else if (type === "water") {
    for (let i = 0; i < 230; i++) {
      ctx.fillStyle = random() > 0.4 ? "#e0fff659" : "#2055682b";
      ctx.fillRect(random() * n, random() * n, 4 + random() * 24, 1 + random() * 1.9);
    }
  } else if (type === "road") {
    // Fine aggregate and a few old seams below the fresh asphalt patches.
    for (let i = 0; i < 880; i++) {
      ctx.fillStyle = i % 2 ? "#28303650" : "#e5d9c338";
      ctx.fillRect(random() * n, random() * n, random() * 2 + 1, 1.2);
    }
    for (let i = 0; i < 6; i++) {
      let x = 32 + random() * 440, z = 32 + random() * 410;
      ctx.strokeStyle = "#30373e58";
      ctx.beginPath();
      ctx.moveTo(x, z);
      for (let j = 0; j < 7; j++) {
        x += random() * 11 - 4;
        z += random() * 9;
        ctx.lineTo(x, z);
      }
      ctx.stroke();
    }
  } else if (type === "stone") {
    for (let j = 0; j < n; j += 32)
      for (let i = 0; i < n; i += 32) {
        ctx.fillStyle = random() < 0.5 ? "#72533c1c" : "#fffcdf26";
        ctx.fillRect(i, j, 32, 32);
        ctx.strokeStyle = "#786e5e55";
        ctx.strokeRect(i + 0.5, j + 0.5, 31.5, 31.5);
      }
  }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
export function terrain(k) {
  // Generate each tile once. Different stretches of pavement only need
  // different UV scales, so they can share the texture and material.
  const materials = {};
  function surface(x, z, w, d, y, type) {
    const material = materials[type] ??= new T.MeshLambertMaterial({ map: makeTile(type) });
    const tile = { grass: 560, road: 210, water: 260, stone: 192 }[type];
    const plane = new T.PlaneGeometry(w, d);
    const uv = plane.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * d / tile);
    const mesh = new T.Mesh(plane, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.userData.surface = true;
    mesh.receiveShadow = true;
    k.group.add(mesh);
    return material.map;
  }
  surface(1150, 800, 12000, 11000, 0, "grass");
  const water = surface(-6, 800, 156, 11000, 0.16, "water");
  let seed = 1138;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let z = -950; z < 2650; z += 7) {
    if (STREETS.horizontal.some((road) => Math.abs(road - z) < 64)) continue;
    for (const side of [-1, 1]) {
      const x = -6 + side * (79 + Math.sin(z / 48) * 3 + Math.cos(z / 19) * 3);
      k.ball(
        x,
        0.3,
        z,
        6 + random() * 7,
        1.8 + random() * 2,
        6 + random() * 5,
        random() < 0.5 ? "#a8a080" : "#cbc098",
      );
      if (random() < 0.32) k.ball(x - side * (random() * 13), 0.2, z, 3, 1.8, 3, "#859080");
    }
  }
  const { horizontal, vertical, asphalt, pavement } = STREETS;
  const span = 5600,
    start = -1850,
    finish = start + span,
    mid = (finish + start) / 2;
  for (const east of [true, false]) {
    const points = east ? horizontal : vertical;
    const cross = east ? vertical : horizontal;
    for (const v of points) {
      const plate = (a, b, len, dep, y, col, h = 0.14) => {
        k.box(east ? a : v + b, y - h / 2, east ? v + b : a, east ? len : dep, h, east ? dep : len, col);
      };
      const strip = (a, b, len, dep, height, style) =>
        surface(east ? a : v + b, east ? v + b : a, east ? len : dep, east ? dep : len, height, style);
      strip(mid, 0, span, asphalt, east ? 0.43 : 0.49, "road");
      for (const sign of [-1, 1]) {
        const outer = [start, ...cross.map((p) => p + pavement / 2)];
        const ends = [...cross.map((p) => p - pavement / 2), finish];
        for (let i = 0; i < outer.length; i++) {
          const len = ends[i] - outer[i],
            center = (ends[i] + outer[i]) / 2;
          strip(center, sign * 42, len, 24, 1, "stone");
          plate(center, sign * 31.2, len, 2.4, 1.25, "#cec5ad", 1.24);
          plate(center, sign * 53, len, 2, 1.05, "#aa9f8b", 1);
          plate(center, sign * 27, len, 1, 0.62, "#c7c2ab");
          // Drain grates at the low points just before crossings.
          const grate = sign < 0 ? ends[i] - 56 : outer[i] + 56;
          plate(grate, sign * 28, 12, 4, 0.68, "#384144");
          for (let t = -5; t < 6; t += 2)
            plate(grate + t, sign * 28, 0.7, 3.5, 0.75, "#7b817c");
          for (let a = outer[i] + 36; a < ends[i] - 40; a += 35) {
            if (cross.some(t => Math.abs(t - a) <= STREETS.crosswalkOffset + STREETS.stopGap + 9)) continue;
            plate(a, sign * 1.15, 16 + random() * 1.5, 0.92, 0.63, random() < 0.17 ? "#af956b" : "#d7b574");
          }
        }
        for (const t of cross) {
          const zebra = t + sign * STREETS.crosswalkOffset;
          for (let i = -24; i <= 24; i += 6)
            plate(zebra, i, 20, 3, 0.74, Math.abs(i) === 18 ? "#bbb8a9" : "#e1dac4");
          plate(zebra + sign * STREETS.stopGap, (east ? -sign : sign) * 14, 2, 24, 0.75, "#e1dac4");
          plate(t + sign * 42, sign * 42, 24, 24, 1, "#d3cab2", 1);
          for (const side of [-1,1]) {
            for (const offset of [-6, 0, 6])
              plate(zebra + offset, side * 34, 5, 3, 1.29, "#dca658");
            plate(zebra, side * 29, 20, 2.5, 0.75, "#c5c0ad", 0.7);
          }
        }
        if (east) {
          plate(-6, sign * 53, 188, 4, 3, "#baa88c", 4);
          for (let a = -99; a < 89; a += 12) plate(a, sign * 53, 3, 3, 13, "#3b5755", 12);
          for (let h of [7, 13]) plate(-6, sign * 53, 190, 2, h, "#4e6760", 2);
          for (let a = -99; a < 89; a += 48) {
            plate(a, sign * 53, 7, 7, 16, "#ddd0ae", 16);
            plate(a, sign * 53, 8, 8, 17, "#9d907b", 2);
          }
        }
      }
    }
  }
  return water;
}
export function buildPaths(kit, buildings) {
  return entrancePaths(buildings).map(({ building: b, points }) => {
    const p = toPixels(b),
      [w, h] = roomSize(b);
    const path = [{ x: p.x, y: p.y + h / 2 }, ...points];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const dx = b.x - a.x,
        dz = b.y - a.y,
        len = Math.hypot(dx, dz),
        angle = Math.atan2(dx, dz);
      const x = (a.x + b.x) / 2,
        z = (a.y + b.y) / 2;
      // Rounded joins keep the edging continuous at diagonal turns.
      kit.box(x, 0.18, z, 17, 0.33, len + 0.2, "#a99776", angle);
      kit.box(x, 0.34 + 0.006 * (i % 4), z, 14, 0.19, len + 0.2, "#d7c6a4", angle);
      if (i > 1) {
        kit.cylinder(a.x, 0.16, a.y, 8.5, 8.5, 0.32, "#a99776");
        kit.cylinder(a.x, 0.32, a.y, 7, 7, 0.19, "#d7c6a4");
      }
      for (let j = 5; j < len - 2; j += 9)
        kit.box(a.x + (j * dx) / len, 0.465, a.y + (j * dz) / len, 13, 0.05, 0.46, "#c3b390", angle);
    }
    if (b.type !== "square" && b.type !== "graveyard") {
      kit.shade(p.x, p.y, w * 0.85, h * 0.85, 0.41);
      kit.box(p.x, 0.2, p.y, w + 9, 0.4, h + 8, "#c0b295");
      kit.box(p.x, 0.55, p.y + h / 2 + 4, 24, 1.08, 10, "#cfc1a8");
    }
    return path;
  });
}
