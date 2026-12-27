// A breath catches twice, the person dries one eye and steadies their breathing.
// All gestures sample the same pausable clock and are local to the cemetery.
import { detail, fold } from "./anatomy.js";

function ease(v) {
  const f = Math.max(0, Math.min(1, v));
  return f * f * (3 - 2 * f);
}
function swell(t, start, peak, end) {
  return ease((t - start) / (peak - start)) * ease((end - t) / (end - peak));
}

export function mourningMotion(seed, seconds) {
  const side = seed & 1 ? -1 : 1;
  const rhythm = seconds / (7.9 + (seed % 7) * .31) + ((seed >>> 8) % 77) / 77;
  const t = (rhythm - Math.floor(rhythm)) * 9;
  const breath = Math.sin(seconds * 1.62 + (seed % 13));
  const sob = u => swell(u, .24, .53, .94) + .72 * swell(u, .88, 1.08, 1.51)
    + .88 * swell(u, 3.29, 3.57, 3.98) + .45 * swell(u, 5.16, 5.48, 5.86);
  const catchBreath = sob(t);
  const settle = swell(t, 1.06, 3.27, 6.94);
  const bow = swell(t, .08, 1.59, 4.8) + .73 * swell(t, 4.83, 5.86, 8.86);
  const dab = ease((t - .98) / 1.01) * ease((4.84 - t) / 1.13);
  const wipe = swell(t, 1.99, 2.51, 3.22) + .55 * swell(t, 3.17, 3.49, 3.76);
  const shiver = .025 * Math.sin(21 * t) * settle;
  return {
    side, dab, wipe, t, catchBreath, settle,
    body: {
      pitch: .065 + .17 * bow + .055 * sob(t - .11),
      headPitch: .095 + .22 * bow + .08 * sob(t - .15) - .08 * dab,
      headYaw: side * (.13 * dab + .06 * wipe + .065 * breath),
      nod: -.14 * bow - .065 * sob(t - .08),
      breath: .094 * breath + .32 * catchBreath - .14 * settle,
      lean: side * (.12 * breath + .17 * settle),
      twist: side * (.023 * breath - .11 * dab),
      roll: side * (.03 * settle + .036 * catchBreath + shiver),
      compression: .18 * bow + .12 * sob(t - .12),
    },
  };
}

// The hand approaches in an arc, so the cloth clears the chin and glasses.
// The opposite hand keeps the stem close to the chest and clear of the wrist.
export function mourningHands(a, h, head, grief, size = 1) {
  const { side, dab, wipe, settle, catchBreath, body } = grief;
  const yaw = body.headYaw, pitch = body.headPitch;
  const lateral = side * (.47 + .3 * wipe) * size;
  const down = (-.36 - .27 * wipe) * size;
  const depth = (a.glasses ? 1.52 : 1.31) * size;
  const forward = down * Math.sin(pitch) + depth * Math.cos(pitch);
  const cheek = [
    lateral * Math.cos(yaw) + forward * Math.sin(yaw),
    head + down * Math.cos(pitch) - depth * Math.sin(pitch),
    .137 + forward * Math.cos(yaw) - lateral * Math.sin(yaw),
  ];
  const arc = 4 * dab * (1 - dab);
  const cloth = [
    side * (1.13 * (1 - dab) + .41 * arc + .15) + cheek[0] * dab,
    (h - 3.12 + .22 * catchBreath) * (1 - dab) + (cheek[1] - .32) * dab,
    2.34 * (1 - dab) + (cheek[2] + .4) * dab + .96 * arc,
  ];
  const stem = [-side * (.96 + .26 * dab), h - 3.93 + .73 * settle, 2.55 + .15 * settle];
  return side > 0 ? { left: { at: stem }, right: { at: cloth } }
    : { left: { at: cloth }, right: { at: stem } };
}

// Place the cloth between fingertips and cheek. A corner hangs loose while the
// folded hem compresses against the eye, with a little color from the lining.
export function handkerchief(k, hand, grief) {
  const { side, dab, wipe } = grief;
  k.joint(...hand, side * .15, -.26 * dab, -side * (.31 + .24 * wipe));
  k.model(fold, -.09 * side, .22, -.28, .56, .53, .27, "#fdf7e8", .4, .2, side * .36);
  k.model(detail, .18 * side, .32, -.18, .34, .35, .24, "#e7e9e1", .18, .05, side * .49);
  k.model(fold, .27 * side, -.22, .16, .25, .69, .13, "#f8f4e8", .29, -.24, side * .29);
  k.model(fold, .37 * side, -.16, .22, .05, .46, .04, "#9dbac5", .29, -.24, side * .29);
  k.endJoint();
}

// These follow the head joint, including changes in age and face proportions.
// The glint travels down a curved wet cheek, then recedes under the cloth.
export function drawTears(k, a, grief) {
  const { side, dab, t } = grief;
  const width = 1.04 + .027 * ((a.seed >>> 6) % 5);
  const height = .971 + .023 * ((a.seed >>> 11) % 4);
  k.joint(0, -.046, 0, 0, 0, 0, width, height, 1.01);
  for (const s of [-1, 1]) {
    const u = ((t + (s === side ? 1.12 : .13)) % 3) / 3;
    const wet = (s === side ? 1 - dab : 1) * ease(u * 9) * ease((1 - u) * 6);
    if (wet < .01) continue;
    const x = s * (.514 + .064 * u), y = -.172 - .81 * u * u, z = 1.106 - .15 * u * u;
    k.model(detail, x, y, z, .086 * wet, .133 * wet, .078 * wet, "#9ec7d2", s * .49, .22);
    k.model(detail, x, y + .035, z + .05 * wet, .039 * wet, .061 * wet, .04 * wet, "#fff8df");
    k.model(detail, x, (y - .17) / 2, (z + 1.097) / 2, .039 * wet, .42 * u * u, .05 * wet,
      "#c8e3e3", s * .42, .17);
  }
  k.endJoint();
}
