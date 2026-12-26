// Original section drawings in local joint space. A pair of loops always has
// the same number of points, so the silhouette and smooth normals survive
// changes of pose. Positive Z faces forward. All residents share these meshes.
import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";

function loft(name, sections, count = 10, deform) {
  const points = [], triangles = [];
  for (let row = 0; row < sections.length; row++) {
    const [height, width, depth, advance = 0, offset = 0] = sections[row];
    for (let j = 0; j < count; j++) {
      const theta = 2 * Math.PI * j / count;
      const x = Math.sin(theta) * width + offset, z = Math.cos(theta) * depth + advance;
      if (deform) points.push(...deform(x, height, z, theta, row));
      else points.push(x, height, z);
      if (row) {
        const a = (row - 1) * count + j, b = (row - 1) * count + (j + 1) % count;
        triangles.push(a, b, a + count, b, b + count, a + count);
      }
    }
  }
  const top = (sections.length - 1) * count;
  for (let i = 1; i < count - 1; i++) triangles.push(0, i + 1, i, top, top + i, top + i + 1);
  const mesh = new BufferGeometry();
  mesh.name = name;
  mesh.setAttribute("position", new Float32BufferAttribute(points, 3));
  mesh.setIndex(triangles);
  mesh.computeVertexNormals();
  return mesh;
}

// The face has a chin projecting forward of the throat, cheekbones, inset
// eye sockets, a brow ridge and a bridge continuous with the forehead.
const headSections = [
  [-1.41,.22,.3,.68], [-1.34,.46,.56,.49], [-1.13,.72,.78,.3],
  [-.94,.83,.93,.18], [-.79,.88,.99,.15], [-.6,.95,1.07,.06],
  [-.5,.99,1.12,.02], [-.39,1.03,1.16,0], [-.26,1.05,1.19,-.045],
  [-.1,1.045,1.18,-.09], [.06,1.04,1.18,-.09], [.22,1.06,1.24,-.085],
  [.45,1.075,1.265,-.1], [.8,1.04,1.24,-.12], [1.1,.87,1.07,-.14],
  [1.33,.58,.76,-.15], [1.45,.28,.4,-.15], [1.48,.06,.1,-.15],
];
const bridge = [0,0,0,0,.015,.185,.37,.34,.24,.15,.09,.06,.015];
function sculpt(x, y, z, theta, row) {
  const front = Math.max(0, Math.cos(theta));
  const nose = (bridge[row] || 0) * Math.exp(-((x / (row === 5 || row === 6 ? .205 : .14)) ** 2));
  const socket = .075 * Math.exp(-(((Math.abs(x) - .44) / .26) ** 2 + (y / .155) ** 2));
  const cheek = .087 * Math.exp(-(((Math.abs(x) - .58) / .35) ** 2 + ((y + .27) / .36) ** 2));
  return [x, y, z + (nose + cheek - socket) * front];
}
export const faceMesh = loft("Face", headSections, 44, sculpt);
export const chin = loft("Cropped beard", headSections.slice(0, 4), 22,
  (x,y,z,theta,row) => [x*1.052, y-.062 + (row/3)**3 * (
    .75*Math.sin(theta)**2 - .17*Math.max(0,-Math.cos(theta))), z*1.066]);
// Preserve the profile on the map, but skip subpixel features in distant crowds.
export const farFace = loft("Face at street scale", headSections.filter((_, i) => i % 2 === 0), 10,
  (x, y, z, theta, row) => sculpt(x, y, z, theta, row * 2));

// Vary the hairline around the skull from a short part above the forehead
// through the temples, dipping behind both ears to the nape.
export const crown = loft("Hairline", [
  [-.99,.92,1.1,-.19],[-.72,1.11,1.35,-.12],[-.25,1.14,1.4,-.12],
  [.42,1.15,1.4,-.1],[.93,1.07,1.28,-.11],[1.35,.81,1,-.13],
  [1.56,.48,.65,-.1],[1.64,.05,.1,-.08],
], 22, (x,y,z,theta,row) => {
  const cos = Math.cos(theta);
  const line = Math.max(0, cos + .26) * 1.45 + Math.sin(theta * 2) * .09;
  return [x, y + line * [1,.91,.69,.39,.19,.05,0,0][row], z];
});
export const lock = loft("Swept hair", [
  [-1,.06,.08,.03,.18],[-.68,.6,.46,.12,-.04],[-.15,.94,.77,.04,-.11],
  [.41,.98,.88,-.08,.02],[.78,.7,.67,-.12,.15],[1,.12,.12,-.18,.31],
], 8);
export const detail = loft("Soft detail", [
  [-1,.1,.08],[-.75,.68,.64],[0,1,1],[.75,.68,.64],[1,.1,.08],
], 10);
export const collar = loft("Neckline", [
  [-.16,.99,.85,.04],[-.075,.95,.83],[.15,.83,.76],[.24,.81,.74],
], 12);
export const neck = loft("Neck", [
  [.15,.94,.75,-.06],[.61,.73,.68,-.03],[1.1,.628,.657,.007],
  [1.59,.645,.76,.119],[1.82,.7,.81,.12],
]);
export const fold = loft("Folded cloth", [
  [-1,.02,.28],[-.51,.36,.63],[.36,.97,1],[.86,.98,.86],[1,.8,.5],
], 8);
export const apron = loft("Apron", [
  [-1.63,1.93,.26,1.36],[-1.59,1.96,.27,1.36],[-.27,1.96,.29,1.37],[1.31,1.89,.28,1.07],
  [2.1,1.59,.224,1.15],[2.28,1.31,.21,1.17],
  [4.2,1.153,.21,1.445],[4.61,1.17,.21,1.44],
], 12, (x,y,z) => [x,y,z-(y<0 ? .118 : .18)*x*x]);
export const cuff = loft("Cuff", [
  [-1,.44,.453],[-.86,.47,.479],[-.15,.474,.483],[0,.45,.45],
], 8);
export const uniformBelt = loft("Service belt", [
  [-.56,2.02,1.49],[-.49,2.13,1.58],[-.17,2.11,1.56],[-.13,2.04,1.53],
], 16, (x,y,z,theta) => [x,y,z*(1+.18*Math.sin(theta)**2)]);
export const upperArm = loft("Upper arm", [
  [-1.17,.33,.38],[-1,.483,.515],[-.73,.51,.54],[-.3,.553,.602],[.02,.51,.566],
], 9);
export const torso = loft("Tailored shirt", [
  [-.56,2.01,1.46,-.03],[-.45,2.03,1.51,-.04],[.28,1.97,1.4,-.05],
  [1,1.76,1.22],[1.45,1.69,1.2],[2.05,1.72,1.18],
  [2.9,1.84,1.26,.03],[4.12,2.08,1.44,.08],[4.95,2.14,1.44,.04],
  [5.55,2.51,1.31,-.04],[5.96,2.38,1.16,-.07],[6.24,1.93,1.04,-.08],
  [6.61,.93,.79,-.09],[6.64,.77,.65,-.1],
], 16, (x,y,z,theta) => [x,y,z*(1+.18*Math.sin(theta)**2)]);
export const brim = loft("Peak", [
  [-.1,.88,.73],[-.04,1,.99],[.04,1,1],[.1,.89,.84],
], 14, (x,y,z) => [x,y - .16*x*x,z]);
export const peak = loft("Uniform cap", [
  [-.44,1.14,1.4,-.04],[-.15,1.18,1.41,-.04],[.15,1.32,1.53,.08],
  [.3,1.3,1.55,.11],[.48,1.15,1.35,.08],[.54,.4,.55,.1],
], 16, (x,y,z) => [x,y + z*.09,z]);
export const toque = loft("Pleated toque", [
  [-.75,1.17,1.44],[-.64,1.21,1.47],[.02,1.21,1.48],
  [.2,1.43,1.68],[.66,1.54,1.78],[.94,1.39,1.61],[1.08,1.03,1.28],[1.14,.22,.24],
], 28, (x,y,z,theta) => {
  const pleat = y > 0 ? 1 + .045 * Math.cos(14 * theta) : 1;
  return [x*pleat,y + .08*x,z*pleat];
});
export const hips = loft("Waistband", [
  [-.99,1.36,1.07],[-.87,1.72,1.16,-.16],[-.22,1.94,1.26,-.13],
  [.42,1.87,1.24,-.06],[.9,1.75,1.19],
], 12);
export const thigh = loft("Thigh", [
  [-1.15,.34,.4],[-1.04,.69,.77],[-.8,.75,.86],[-.4,.89,1.039],
  [-.16,.926,1.026],[.04,.86,.97],[.15,.48,.72],
]);
export const calf = loft("Trouser crease", [
  [-1.02,.63,.65],[-.98,.68,.69],[-.87,.61,.64],[-.82,.67,.69],
  [-.57,.64,.74],[-.32,.73,.8],[-.09,.69,.72],[.065,.68,.73],[.13,.37,.44],
]);
export const shoe = loft("Laced shoe", [
  [0,.69,1.29,.57],[.12,.72,1.36,.59],[.36,.72,1.34,.6],[.51,.64,1.26,.56],
  [.65,.63,1.02,.29],[.94,.59,.67,-.04],[1.04,.55,.59,-.04],
], 12, (x,y,z) => [x*(.96+.07*z),y,z]);
export const sleeve = loft("Sleeve", [
  [-1.1,.46,.45],[-1.02,.565,.57],[-.94,.56,.6],[-.69,.6,.71],
  [-.39,.65,.77],[-.11,.71,.84],[.025,.63,.76],[.11,.42,.55],[.146,.21,.27],
]);
export const wrist = loft("Forearm", [
  [-1,.335,.35],[-.83,.347,.373],[-.45,.46,.49],[-.21,.54,.55],
  [-.04,.51,.53],[.09,.39,.38],
]);
export const hand = loft("Palm", [
  [-1.18,.13,.22],[-1.11,.27,.4],[-.73,.34,.52],[-.42,.31,.47],[.12,.3,.35],
], 8);
