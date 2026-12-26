import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";

// Three shared unit meshes. Rotation, proportions and colour vary per instance.
function mesh(name, points, faces) {
  const shape = new BufferGeometry();
  shape.name = name;
  shape.setAttribute("position", new Float32BufferAttribute(points, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

// Unequal branch lengths, drooping outer tips and an off-centre leader.
// Two rings shape the broadleaf mass. A single serrated ring forms a fir tier.
function crown(fir) {
  const reach = fir
    ? [1, .53, .85, .49, .98, .62, .91, .46, .86, .54, 1.02, .58, .82, .45]
    : [1, .74, .93, .83, 1.02, .69, .97, .87, .79, .94];
  const n = reach.length, top = fir ? n + 1 : 2 * n + 1;
  const points = [0, fir ? -.03 : -.79, 0], faces = [];
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n, r = reach[i];
    const y = fir ? .29 - r * .42 : .22 - r * .51;
    points.push(Math.sin(a) * r, y + Math.sin(i * 4) * .09, Math.cos(a) * r);
    const j = i + 1, next = (i + 1) % n + 1;
    faces.push(0, next, j);
    if (fir) faces.push(top, j, next);
    else faces.push(j, next, j + n, next, next + n, j + n, top, j + n, next + n);
  }
  if (!fir) {
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n + .21, r = reach[(i + 3) % n] * .88;
      points.push(Math.sin(a) * r + .09, .59 + .17 * Math.cos(4 * i), Math.cos(a) * r);
    }
  }
  points.push(fir ? .045 : .21, 1, -.09);
  return mesh(fir ? "Fir branches" : "Broadleaf crown", points, faces);
}

export const bough = crown(false);
// District-cull the dense broadleaf masses. The small fir tiers and six-face
// sprays each share one town-wide batch to avoid dozens of tiny draw calls.
bough.userData.foliage = true;
export const whorl = crown(true);
export const spray = mesh("Leaf spray", [
  0, 0, -.38,
  -.72, .24, .19, -.57, .45, .83, -.13, .32, .38,
  -.31, .4, .38, .14, .79, 1, .34, .39, .31,
  .13, .19, .42, .74, .23, .72, .82, .08, .04,
], [0, 1, 2, 0, 2, 3, 0, 4, 5, 0, 5, 6, 0, 7, 8, 0, 8, 9]);
