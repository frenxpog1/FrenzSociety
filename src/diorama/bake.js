// Model once, draw as one mesh per color. `mold` takes the same calls as a kit
// (box, soft, ball, cylinder, rod, tube, model) and merges everything it draws,
// so a vehicle can carry thousands of small parts for a handful of draws.
import { BoxGeometry, BufferGeometry, CylinderGeometry, Euler, Float32BufferAttribute, Matrix4, Quaternion, SphereGeometry, Vector3 } from "../vendor/three.module.min.js";
import { block, casing } from "./furnishings.js";

const boxShape = new BoxGeometry(1, 1, 1), ballShape = new SphereGeometry(1, 14, 10), beadShape = new SphereGeometry(1, 7, 5);
const up = new Vector3(0, 1, 0);
// `coarse` halves the roundness of small parts. Use it for anything repeated.
export function mold(draw, coarse = false) {
  const parts = new Map(), at = new Matrix4(), q = new Quaternion(), v = new Vector3(), n = new Vector3();
  function add(shape, color, position, scale, turn) {
    if (!parts.has(color)) parts.set(color, { p: [], n: [], f: [] });
    const out = parts.get(color), first = out.p.length / 3;
    at.compose(position, turn, scale);
    const flip = scale.x * scale.y * scale.z < 0, P = shape.attributes.position, N = shape.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(at);
      n.fromBufferAttribute(N, i).divide(scale).applyQuaternion(turn).normalize();
      out.p.push(v.x, v.y, v.z); out.n.push(n.x, n.y, n.z);
    }
    const index = shape.index ? shape.index.array : Array.from({ length: P.count }, (_, i) => i);
    for (let i = 0; i < index.length; i += 3) flip
      ? out.f.push(first + index[i], first + index[i + 2], first + index[i + 1])
      : out.f.push(first + index[i], first + index[i + 1], first + index[i + 2]);
  }
  const place = (shape, x, y, z, w, h, d, color, ry = 0, rx = 0, rz = 0) =>
    add(shape, color, new Vector3(x, y, z), new Vector3(w, h, d), q.setFromEuler(new Euler(rx, ry, rz, "YXZ")));
  const cylinders = new Map();
  draw({
    model: place,
    box: (...a) => place(boxShape, ...a),
    soft: (...a) => place(coarse ? block : casing, ...a),
    ball: (...a) => place(coarse ? beadShape : ballShape, ...a),
    cylinder(x, y, z, a, b, h, color, sections = 16, ry, rx, rz) {
      if (coarse) sections = Math.min(sections, 10);
      const key = [a, b, h, sections].join();
      if (!cylinders.has(key)) cylinders.set(key, new CylinderGeometry(a, b, h, sections));
      place(cylinders.get(key), x, y, z, 1, 1, 1, color, ry, rx, rz);
    },
    rod(a, b, r, color, sections = 8) {
      if (coarse) sections = Math.min(sections, 5);
      const from = new Vector3(...a), to = new Vector3(...b), d = to.clone().sub(from), l = d.length();
      add(new CylinderGeometry(r, r, l, sections, 1, coarse), color, from.add(to).multiplyScalar(.5), new Vector3(1, 1, 1), q.setFromUnitVectors(up, d.divideScalar(l)));
    },
    tube(points, r, color) { for (let i = 1; i < points.length; i++) this.rod(points[i - 1], points[i], r, color); },
  });
  return [...parts].map(([color, { p, n: normals, f }]) => {
    const shape = new BufferGeometry();
    shape.name = "Baked " + color;
    shape.setAttribute("position", new Float32BufferAttribute(p, 3));
    shape.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    shape.setIndex(f);
    return [color, shape];
  });
}

// A smooth skin through rows of points. `closed` joins the ends of each row.
export function skin(rows, { closed = false, flip = false } = {}) {
  const points = rows.flat(2), faces = [], n = rows[0].length;
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < (closed ? n : n - 1); j++) {
    const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n;
    flip ? faces.push(a, c, b, b, c, d) : faces.push(a, b, c, b, d, c);
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(points, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// Draw a mold. Parts colored "PAINT" and "TRIM" take the given colors.
export function cast(k, parts, x = 0, y = 0, z = 0, { paint, trim, ry = 0, rx = 0, rz = 0, scale = 1 } = {}) {
  for (const [color, shape] of parts) k.model(shape, x, y, z, scale, scale, scale, color === "PAINT" ? paint : color === "TRIM" ? trim : color, ry, rx, rz);
}
