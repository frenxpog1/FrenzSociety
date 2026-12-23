import { STREETS } from "../layout.js";

// A distant backdrop beyond the buildable map. The strips stop at the river
// and the continuation of each avenue, leaving their crossing points open.
export function buildCountryside(k) {
  let seed = 3791;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const crops = [
    ["#d6a64e", "#efc76e"],
    ["#b4b54e", "#cad060"],
    ["#c98a40", "#e3ae53"],
    ["#dbae49", "#f5cd6f"],
  ];
  function field(x, z, w, d) {
    const [soil, grain] = crops[Math.floor(rand() * crops.length)];
    k.box(x, 0.5, z, w, 1, d, soil);
    const across = rand() < 0.5;
    for (let i = -6; i <= 6; i++) {
      const f = i / 13.5;
      k.box(
        x + (across ? 0 : w * f),
        1.8,
        z + (across ? d * f : 0),
        across ? w - 9 : w / 22,
        2.4,
        across ? d / 22 : d - 9,
        grain,
      );
    }
    k.box(x - w * 0.48, 7, z, 10, 14, d, "#67803a");
    for (let i = 0; i < 3; i++) {
      const u = x + (rand() - 0.43) * w * 0.8,
        v = z + (rand() - 0.5) * d * 0.8;
      k.cylinder(u, 11, v, 10, 10, 23, "#f8d78e", 8, 0, 0, Math.PI / 2);
      k.ball(x - w * 0.54, 24, z + (i - 1) * d * 0.22, 19, 35, 18, "#588443");
    }
  }
  function knoll(x, z, w, d) {
    const height = 33 + 67 * rand(),
      sign = rand() < 0.5 ? -1 : 1;
    k.ball(x, -12, z, w, height, d * 0.87, sign < 0 ? "#88ab53" : "#80a552");
    k.ball(x + 0.4 * w, -6, z - sign * 0.32 * d, w * 0.58, height * 0.84, d * 0.64, "#79a34f");
    k.ball(x - 0.41 * w, -7, z + sign * 0.38 * d, w * 0.54, height * 0.67, d * 0.58, "#89ad53");
    // Scatter a stand of trees over the slope. The bottom of each
    // crown sinks slightly into the faceted hill, avoiding floating treelines.
    const a = rand() * 6.28;
    for (let i = 0; i < 10; i++) {
      const r = 0.15 + rand() * 0.73,
        t = a + i * 2.4;
      const dx = Math.cos(t) * r,
        dz = Math.sin(t) * r,
        u = x + w * dx,
        v = z + d * dz;
      const size = Math.min(20 + 19 * rand(), w * (1 - Math.abs(dx)), d * (1 - Math.abs(dz)));
      const y = Math.max(0, height * Math.sqrt(Math.max(0, 1 - dx * dx - (dz / 0.87) ** 2)) - 18);
      if (rand() < 0.56) {
        k.cylinder(u, y + size * 0.86, v, 0, size, size * 2, "#2e6045", 8);
        k.cylinder(u, y + size * 1.54, v, 0, size * 0.7, size * 1.63, "#488254", 8);
      } else {
        k.ball(u, y + size * 0.57, v, size, size * 1.14, size, "#477541");
        k.ball(u, y + size, v, size * 0.89, size, size * 0.86, rand() < 0.5 ? "#709940" : "#598742");
      }
    }
  }
  function strip(left, right, top, bottom) {
    const cols = Math.max(1, Math.round((right - left) / 420));
    const rows = Math.max(1, Math.round((bottom - top) / 405));
    const w = (right - left) / cols,
      d = (bottom - top) / rows;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const x = left + (i + 0.44 + 0.12 * rand()) * w;
        const z = top + (j + 0.44 + 0.12 * rand()) * d;
        const rx = Math.min(w * 0.51, x - left, right - x);
        const rz = Math.min(d * 0.51, z - top, bottom - z);
        if (rand() < 0.26) field(x, z, rx * 1.42, rz * 1.42);
        else knoll(x, z, rx, rz);
      }
  }
  const [west, east] = STREETS.vertical,
    [north, south] = STREETS.horizontal;
  const gap = STREETS.pavement / 2 + 12;
  for (const [top, bottom] of [
    [-1650, -765],
    [2365, 3250],
  ]) {
    strip(-1650, -95, top, bottom);
    strip(85, west - gap, top, bottom);
    strip(west + gap, east - gap, top, bottom);
    strip(east + gap, 3950, top, bottom);
  }
  for (const [left, right] of [
    [-1650, -765],
    [3065, 3950],
  ]) {
    strip(left, right, -765, north - gap);
    strip(left, right, north + gap, south - gap);
    strip(left, right, south + gap, 2365);
  }
}
