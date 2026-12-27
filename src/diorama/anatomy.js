// Original section drawings in local joint space. A pair of loops always has
// the same number of points, so the silhouette and smooth normals survive
// changes of pose. Positive Z faces forward. All residents share these meshes.
import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";

function loft(name, sections, count = 10, deform, acrossBase = false) {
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
  for (let i = 1; i < count - 1; i++) {
    if (!acrossBase) triangles.push(0, i + 1, i);
    triangles.push(top, top + i, top + i + 1);
  }
  // A fan works for a flat section. Across fingertips, stitch opposite
  // vertices instead, so each tip rounds over without closing the next gap.
  if (acrossBase) for (let i=0; i<count/2; i++) {
    if (i) triangles.push(i, count-i, count-i-1);
    if (i+1<count/2) triangles.push(i, count-i-1, i+1);
  }
  const mesh = new BufferGeometry();
  mesh.name = name;
  mesh.setAttribute("position", new Float32BufferAttribute(points, 3));
  mesh.setIndex(triangles);
  mesh.computeVertexNormals();
  return mesh;
}

// Bake soft occlusion and pigment into a section drawing once. Colours are
// multipliers in linear light, shared across every skin tone and textile dye.
function tint(mesh, sample) {
  const p = mesh.attributes.position, rgb = [];
  for (let i = 0; i < p.count; i++) {
    const value = sample(p.getX(i), p.getY(i), p.getZ(i));
    if (typeof value === "number") rgb.push(value, value, value);
    else rgb.push(...value);
  }
  mesh.setAttribute("color", new Float32BufferAttribute(rgb, 3));
}
const falloff = (v, radius) => Math.exp(-((v / radius) ** 2));

// The face has a chin projecting forward of the throat, cheekbones, inset
// eye sockets, a brow ridge and a bridge continuous with the forehead.
const headSections = [
  [-1.41,.175,.24,.68], [-1.325,.389,.56,.493], [-1.13,.648,.83,.253],
  [-.94,.774,.975,.149], [-.79,.849,1.037,.116], [-.6,.943,1.095,.046],
  [-.5,.971,1.13,.017], [-.39,1.013,1.16,0], [-.26,1.034,1.19,-.045],
  [-.1,1.027,1.18,-.09], [.06,1.02,1.18,-.09], [.22,1.041,1.24,-.085],
  [.45,1.075,1.265,-.1], [.8,1.04,1.24,-.12], [1.1,.87,1.07,-.14],
  [1.33,.58,.76,-.15], [1.45,.28,.4,-.15], [1.48,.06,.1,-.15],
];
const bridge = [0,0,0,0,.01,.11,.265,.247,.19,.124,.084,.054,.015];
function sculpt(x, y, z, theta, row) {
  const front = Math.max(0, Math.cos(theta));
  const nose = (bridge[row] || 0) * Math.exp(-((x / (row === 5 || row === 6 ? .205 : .14)) ** 2));
  const socket = .066 * falloff(Math.abs(x) - .44,.26) * falloff(y,.14);
  const cheek = .101 * falloff(Math.abs(x) - .58,.35) * falloff(y + .27,.36);
  const chin = .027 * falloff(x,.34) * falloff(y + 1.18,.14);
  return [x, y, z + (nose + cheek + chin - socket) * front];
}
export const faceMesh = loft("Face", headSections, 44, sculpt);
tint(faceMesh, (x,y,z) => {
  const u = Math.abs(x);
  const patch = (x0, y0, w, h) => falloff(u - x0,w) * falloff(y - y0,h);
  const orbit = patch(.446,.068,.32,.224);
  const blush = patch(.58,-.33,.335,.255) + .39 * patch(0,-.5,.21,.13);
  const glow = .096 * patch(.04,.02,.128,.47) + .089 * patch(.53,-.245,.25,.132);
  const shade = .32 * orbit + .27 * patch(.03,-.611,.25,.074) + .19 * patch(0,-.95,.32,.09)
    + .22 * patch(.14,.95,1.16,.38) + .16 * patch(1,.008,.238,.994);
  const value = z < 0 ? .84 : 1 + glow - shade;
  return [value + .056*blush, value - .166*blush - .077*orbit, value - .105*blush];
});
// A beard follows the jaw all the way back to the ears. Sample the cheek
// surface along its upper edge to keep the sideburns attached when turning.
export const chin = loft("Cropped beard", headSections.slice(0, 5), 32,
  (x,y,z,theta,row) => {
    const side = Math.sin(theta), c = Math.cos(theta);
    const rise = Math.abs(side)**2.6 * .79 - .245;
    const top = row / 4;
    return [x*(1.09+.107*top*side*side), y-.054+rise*top**3, z*1.058];
  });
tint(chin, (x,y,z) => .76 + .57*falloff(y + 1.05 - x*x*.69,.12) + .14*Math.cos(34*x + 13*z));
// Preserve the profile on the map, but skip subpixel features in distant crowds.
export const farFace = loft("Face at street scale", headSections.filter((_, i) => i % 2 === 0), 10,
  (x, y, z, theta, row) => sculpt(x, y, z, theta, row * 2));

// Vary the hairline around the skull from a short part above the forehead
// through the temples, dipping behind both ears to the nape.
export const crown = loft("Hairline", [
  [-.93,.78,.94,-.26],[-.76,.998,1.19,-.21],[-.25,1.113,1.35,-.12],
  [.42,1.148,1.378,-.1],[.93,1.07,1.28,-.11],[1.35,.81,1,-.13],
  [1.56,.48,.65,-.1],[1.64,.05,.1,-.08],
], 32, (x,y,z,theta,row) => {
  const cos = Math.cos(theta);
  const line = Math.max(0, cos + .26) * 1.45 + Math.sin(theta * 2) * .09;
  const sweep = 1 + .016*Math.sin(9*theta + 1.83*y);
  return [x*sweep, y + line * [1,.91,.69,.39,.19,.05,0,0][row], z*sweep];
});
tint(crown,(x,y,z) => .93 + .158*Math.cos(11*Math.atan2(x,z) + 1.75*y) + .14*y);
export const lock = loft("Swept hair", [
  [-1,.06,.08,.03,.18],[-.68,.6,.46,.12,-.04],[-.15,.94,.77,.04,-.11],
  [.41,.98,.88,-.08,.02],[.78,.7,.67,-.12,.15],[1,.12,.12,-.18,.31],
], 12);
tint(lock,(x,y,z) => .875 + .23*Math.cos(4*Math.atan2(x,z) - y) + .17*falloff(y,.68));

// From the temple inward to the part. The fringe bends around the brow and
// ends in one continuous sweep instead of a pair of pointed volumes.
export const fringe = loft("Side part", [
  [-1,.04,.1,.34,.22], [-.88,.19,.24,.52,.31], [-.64,.28,.33,.91,.38],
  [-.3,.345,.403,1.067,.526],[.12,.38,.389,1.109,.662],
  [.48,.407,.413,1.07,.76],[.84,.312,.36,.974,.804],[1,.15,.22,.88,.841],
], 16, (x,y,z,t) => [x + .015*Math.cos(4*t-y), y, z + .017*Math.cos(5*t+y)]);
tint(fringe, (x,y,z) => .971 + .209*Math.cos(24*x - 8*y + 3*z) + .21*falloff(y+.15,.536));
// Mirroring an instance would reverse triangle winding for the entire draw.
// Reverse this side's indices once so that both parts can be lit normally.
export const sweptLeft = fringe.clone().scale(1,-1,1);
for (let i=0; i<sweptLeft.index.count; i+=3) {
  const idx=sweptLeft.index.array;
  [idx[i],idx[i+1]]=[idx[i+1],idx[i]];
}
// Follows the cheek from a rounded temple down to a curled hem at the
// shoulder. Narrow sections at the roots avoid spikes above the hair part.
export const bob = loft("Shoulder-length hair", [
  [-2.93,.065,.21,-.39],[-2.72,.331,.56,-.47],[-2.36,.398,.86,-.59],
  [-1.85,.42,1,-.56],[-1.27,.373,1.078,-.472],[-.68,.34,1.041,-.44],
  [-.05,.292,1.05,-.34],[.46,.287,.994,-.221],[.873,.274,.86,-.178],
  [1.044,.168,.531,-.133],[1.094,.08,.28,-.13],
],20,(x,y,z,t)=>[x+.036*Math.cos(y*2.7+t*5),y+Math.min(.107,.133*(1.1-y))*Math.sin(3*t),z+.064*Math.sin(y*2+t)]);
tint(bob, (x,y,z) => .86 + .23*Math.cos(z*11 + 1.52*y) + .23*falloff(y+.84,.47));
// Both eyes use one almond profile. The upper lid is swept across the top
// of the globe and compressed along with it during blinks.
export const almond = loft("Almond eye", [
  [-1,.16,.11],[-.82,.54,.46],[-.41,.88,.89],[.04,1,1],
  [.44,.88,.89],[.82,.52,.42],[1,.11,.09],
],16,(x,y,z) => [x*(1-.099*x*x),y*(1-.34*x*x),z]);
tint(almond,(x,y) => 1 - .35*Math.abs(x) - .32*Math.max(0,y));
export const lash = loft("Eyelid", [
  [-1,.09,.17],[-.9,.55,.68],[-.73,.79,.91],[-.44,.945,.96],[0,1,1],
  [.44,.945,.96],[.73,.79,.91],[.9,.55,.68],[1,.09,.17],
],8,(x,y,z) => [x - 3.9*y*y, y, z-1.28*y*y]);
export const lid = loft("Lid crease", [
  [-1,.09,.22],[-.76,.68,.72],[-.4,.93,.93],[0,1,1],
  [.4,.93,.93],[.76,.68,.72],[1,.09,.22],
],8,(x,y,z) => [x-1.94*y*y,y,z-.71*y*y]);
export const brow = loft("Brow", [
  [-1,.105,.21],[-.83,.543,.64],[-.51,.836,.91],[-.175,.983,.971],[.18,.931,.928],
  [.45,.823,.861],[.74,.556,.67],[1,.075,.1],
],8,(x,y,z) => [x+1.22*(1-y*y),y,z-1.04*y*y]);

// One curved strip for the upper lip, lower lip, opening, and teeth.
// Tilting the strip raises the corners without allocating new draw batches.
export const lips = loft("Lips", [
  [-1,.081,.13],[-.83,.286,.488],[-.61,.6,.784],[-.31,.909,.93],[0,1,1],
  [.31,.909,.93],[.61,.6,.784],[.83,.286,.488],[1,.081,.13],
],8,(x,y,z) => [y,-x+.49*y*y,z-1.568*y*y]);
export const detail = loft("Soft detail", [
  [-1,.1,.08],[-.75,.68,.64],[0,1,1],[.75,.68,.64],[1,.1,.08],
], 10);
export const collar = loft("Neckline", [
  [-.16,.99,.85,.04],[-.075,.95,.83],[.15,.83,.76],[.24,.81,.74],
], 12);
export const neck = loft("Neck", [
  [.15,.881,.75,-.06],[.61,.704,.68,-.03],[1.1,.594,.647,.007],
  [1.59,.645,.76,.119],[1.82,.7,.81,.12],
],16);
tint(neck,(x,y,z) => 1.207 - .48*falloff(y-1.4,.345) - .195*falloff(y-.47,.19));
export const fold = loft("Folded cloth", [
  [-1,.02,.28],[-.51,.36,.63],[.36,.97,1],[.86,.98,.86],[1,.8,.5],
], 8);
export const apron = loft("Apron", [
  [-1.63,1.93,.26,1.36],[-1.59,1.96,.27,1.36],[-.27,1.96,.29,1.37],[1.31,1.89,.28,1.07],
  [2.1,1.59,.224,1.15],[2.28,1.31,.21,1.17],
  [4.2,1.153,.21,1.445],[4.61,1.17,.21,1.44],
], 12, (x,y,z) => [x,y,z-(y<0 ? .118 : .18)*x*x]);
tint(apron,(x,y) => 1 - .196*falloff(y-2.1,.32) - .092*falloff(x-1,.36) - .088*falloff(x+.78,.265));
export const pocket = loft("Patch pocket", [
  [-.66,.61,.062],[-.59,.92,.093],[-.46,1,.132],
  [.49,1,.131],[.55,1.01,.152],[.65,1.013,.131],
],12,(x,y,z) => [x,y,z-.131*x*x]);
export const cuff = loft("Cuff", [
  [-1,.44,.453],[-.86,.47,.479],[-.15,.474,.483],[0,.45,.45],
], 8);
export const uniformBelt = loft("Service belt", [
  [-.56,2.02,1.49],[-.49,2.13,1.58],[-.17,2.11,1.56],[-.13,2.04,1.53],
], 16, (x,y,z,theta) => [x,y,z*(1+.18*Math.sin(theta)**2)]);
// Rows follow the waist joint. Flare the back below the belt and break the
// hemline with shallow folds that flatten as the fabric meets the belt.
export const coatTail = loft("Flared raincoat", [
  [-2.54,2.23,1.82,-.12],[-2.48,2.36,1.89,-.12],[-2.31,2.35,1.87,-.12],
  [-.42,2.15,1.63,-.05],[.47,2.03,1.5],[1.38,1.77,1.32],[1.6,1.65,1.16],
], 32, (x,y,z,t) => {
  const slack = (1.6 - y) / 4.14;
  const fold = (.035 * Math.cos(8*t) + .021 * Math.sin(5*t)) * slack;
  return [x*(1+fold), y+slack*(.14*Math.cos(t)+.07*Math.sin(4*t)), z*(1+fold+.17*Math.sin(t)**2)];
});
export const satchel = loft("Leather satchel", [
  [-1.18,.37,1.05],[-1.11,.54,1.27],[-.93,.62,1.38],
  [.52,.6,1.39],[.93,.5,1.32],[1.04,.32,1.19],
], 16, (x,y,z,t) => [x*(1+.46*Math.cos(t)**2), y-.08*Math.cos(t), z*(1+.31*Math.sin(t)**2)]);
export const upperArm = loft("Upper arm", [
  [-1.17,.33,.38],[-1,.483,.515],[-.73,.51,.54],[-.3,.553,.602],[.02,.51,.566],
], 9);
tint(upperArm,(_,y) => 1 - .32*falloff(y+.32,.27));

// Cloth hangs from the shoulder. Tailor the waist with shallow diagonal
// creases and keep the centre line flush under the placket and apron.
export const torso = loft("Tailored shirt", [
  [-.56,2.01,1.46,-.03],[-.45,2.03,1.51,-.04],[.28,1.977,1.4,-.05],
  [.73,1.857,1.293],[.88,1.896,1.32],[1.07,1.77,1.22],[1.34,1.838,1.246],
  [1.56,1.765,1.2],[2.05,1.731,1.18],[2.9,1.841,1.26,.03],[3.44,1.984,1.35,.052],
  [4.12,2.088,1.44,.08],[4.95,2.184,1.44,.04],
  [5.55,2.51,1.31,-.04],[5.96,2.432,1.16,-.07],[6.24,1.976,1.04,-.08],
  [6.61,.93,.79,-.09],[6.64,.77,.65,-.1],
], 24, (x,y,z,theta) => {
  const slack = falloff(y-1.586,1.431) * Math.min(1,Math.abs(x));
  const ripple = slack*(.023*Math.sin(7*theta+y) + .011*Math.cos(4*theta-5*y));
  return [x*(1+ripple),y+slack*(.18*Math.sin(2*theta) + .119*Math.cos(3*theta)),z*(1+.18*Math.sin(theta)**2+ripple)];
});
tint(torso,(x,y,z) => {
  const fold = .113 * Math.sin(6.34*x + .37*y) * falloff(y-2.2,2.11);
  const underarm = .335 * falloff(Math.abs(x)-2.031,.4) * falloff(y-4.57,.791);
  const collar = .329 * falloff(x,1.28) * falloff(y-6.35,.54);
  const waist = .198 * falloff(y-.98-.16*x,.236);
  return 1 - collar - underarm - waist + fold;
});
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
  [-1.15,.34,.4],[-1.04,.69,.77],[-.964,.711,.79],[-.913,.683,.754],
  [-.827,.779,.867],[-.494,.859,1.014],[-.31,.917,1.067],[-.232,.883,1.018],
  [-.16,.933,1.041],[.04,.86,.97],[.15,.48,.72],
],12,(x,y,z) => [x,y+.062*x*falloff(y+.79,.28),z]);
tint(thigh,(x,y) => 1 - .387*falloff(y+.087,.188) - .113*falloff(y+.902-.057*x,.063));
export const calf = loft("Trouser crease", [
  [-1.02,.637,.655],[-.98,.708,.711],[-.91,.684,.751],[-.871,.607,.638],[-.82,.67,.69],
  [-.636,.643,.708],[-.341,.742,.821],[-.174,.691,.736],[-.12,.713,.749],
  [-.057,.687,.712],[.065,.68,.73],[.13,.37,.44],
],12,(x,y,z) => [x,y-.055*x*Math.sin(y*5),z]);
tint(calf,(x,y,z) => 1 - .282*falloff(y+.866,.05) - .23*falloff(y+.063,.087) + .094*falloff(x,.148));
export const shoe = loft("Laced shoe", [
  [0,.69,1.29,.57],[.12,.72,1.36,.59],[.36,.72,1.34,.6],[.51,.64,1.26,.56],
  [.65,.63,1.02,.29],[.94,.59,.67,-.04],[1.04,.55,.59,-.04],
], 12, (x,y,z) => [x*(.96+.07*z),y,z]);
tint(shoe,(x,y,z) => .831 + .251*falloff(z-1.34,.374) - .434*falloff(y,.124));
export const sleeve = loft("Sleeve", [
  // The short sleeve overlaps the upper arm between 49% and 76% of the
  // shoulder-to-elbow length. Its inside edge must clear that entire span.
  [-1.097,.643,.684],[-1.073,.687,.726],[-.989,.68,.717],[-.961,.651,.694],
  [-.713,.659,.714],[-.49,.687,.762],[-.33,.727,.821],[-.118,.733,.849],
  [.015,.675,.768],[.089,.543,.618],[.137,.338,.427],[.159,.132,.168],
],12);
tint(sleeve,(x,y,z) => 1-.19*falloff(y+.961,.07)+.092*Math.sin(5.3*x + 2*z + y*6)*falloff(y+.623,.37));
export const wrist = loft("Forearm", [
  [-1,.335,.35],[-.83,.347,.373],[-.45,.46,.49],[-.21,.54,.55],
  [-.04,.51,.53],[.09,.39,.38],
]);
// Four knuckle pads and the webs between them are part of one continuous
// palm. Keep the grip centre at -.64 for the tray, rod, and steering wheel.
export const hand = loft("Palm", [
  [-1.227,.068,.414],[-1.162,.175,.456],[-.968,.211,.48],[-.819,.219,.484],
  [-.718,.257,.492],[-.641,.277,.511],[-.487,.269,.497],[-.246,.288,.417],[.12,.302,.35],
],32,(x,y,z,t) => {
  const u = Math.asin(Math.cos(t)) * 2 / Math.PI;
  const crease = .5 + .5*Math.cos(u*Math.PI*4);
  const fingers = Math.max(0, Math.min(1,(-y-.57)*3.3));
  const curl = .066 + .934*(1-Math.abs(u)**4);
  const edge = Math.sign(x)*Math.abs(x)**.72 * .705 * curl**.235;
  const ends = Math.max(0,-y-.821) * (.322*crease + .338*(u-.139)**2);
  return [x+(edge*(1-.264*crease)-x)*fingers, y+ends, z*(1-fingers)+.481*u*fingers];
},true);
tint(hand,(x,y,z) => 1 - .23*falloff(y+.033,.17) - .172*(.5+.5*Math.cos(z*26.13))*falloff(y+.949,.267));
