// Banana leaves behind the barangay sports grounds. Each blade has a folded
// midrib, a hanging tip and occasional splits along the lateral veins.
import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";

function bananaLeaf() {
  const mesh = new BufferGeometry(), verts = [], indices = [];
  for (const side of [-1, 1]) {
    for (const edge of [-1, 1]) {
      const start = verts.length / 3;
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, tip = Math.sin(t * Math.PI);
        const split = i === (edge < 0 ? 9 : 12) || i === 19;
        const width = .18 * tip ** .61 * (split ? .32 : 1);
        const height = t * (1.15 - t * 1.12);
        verts.push(t, height, 0, t + width * .24, height - width * (.46 + .17 * Math.sin(i * 2)), edge * width);
        if (i === 0) continue;
        const a = start + (i - 1) * 2;
        if (side === edge) indices.push(a, a+1, a+2, a+1, a+3, a+2);
        else indices.push(a, a+2, a+1, a+1, a+2, a+3);
      }
    }
  }
  mesh.setAttribute("position", new Float32BufferAttribute(verts, 3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}
const blade = bananaLeaf();
const greens = ["#597435", "#687f38", "#415f33", "#889442", "#365838", "#8f8c3f"];
export function plantVerge(k, stems) {
  for (let i = 0; i < stems.length; ++i) {
    const [x, h] = stems[i], z = -46.6;
    const dx = Math.sin(x) * 1.2;
    k.beam(x, .3, z, x+dx, h, z, 1.32, "#746838");
    k.beam(x+.1, 2, z+.39, x+dx+.1, h, z+.38, .64, "#a89d56");
    for (let n=0; n<9; n++) {
      const length = (7.5 + 3 * Math.sin(n*8 + i)) * Math.min(1, h/9);
      const angle = (n % 2 ? Math.PI : 0) + .45 * Math.sin(n*4.3 + i);
      const tilt = .64 - .14 * n;
      k.model(blade, x+dx, h-.17*n, z, length,length,length,greens[(n+i)%6],angle,0,tilt);
    }
  }
}
