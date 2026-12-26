import * as form from "./anatomy.js";

const ink = "#252126", brass = "#dcb870", linen = "#f2ebd8";
const sides = [-1, 1];

// Darken or lighten underpaint in sRGB. Memoize the few swatches used by the
// wardrobe rather than parsing and mixing the same colors on every frame.
const tones = new Map();
function tone(hex, delta) {
  const key = hex + delta;
  if (!tones.has(key)) {
    const base = parseInt(hex.slice(1), 16);
    let mix = 0;
    for (const bits of [16, 8, 0])
      mix |= Math.min(255, Math.max(0, ((base >>> bits) & 255) + delta)) << bits;
    tones.set(key, mix);
  }
  return tones.get(key);
}

function hair(k, a, close) {
  const cap = a.role === "police" || a.role === "driver", cook = a.role === "cook";
  const style = a.hairstyle, color = a.hair, shine = tone(color, 11), under = tone(color, -12);
  k.model(form.crown,0,0,0,1,1,1,color);
  if (style === 2) {
    // A shoulder-length bob, with the two sides falling at different angles.
    k.model(form.lock,0,-.81,-1.01,1.42,2.18,.91,under,0,.07);
    for (const s of sides) {
      k.model(form.lock,s*1.01,-.68,-.48,.45,1.72,.88,color,0,-.14,.08*s);
      k.model(form.lock,s*1.045,-.44,.19,.208,1.26,.384,shine,.12*s,.19,-s*.08);
    }
  } else if (style === 3) {
    // A tied roll and loose tail at the nape.
    k.model(form.lock,0,-.43,-1.53,.68,.82,.72,under,0,.36);
    k.model(form.lock,-.13,-1.29,-1.78,.56,1.55,.61,color,0,.2,-.16);
    k.model(form.detail,0,-.75,-1.73,.49,.16,.52,a.shirtShade);
  }
  if (cap) {
    const band = a.role === "driver" ? "#1d534b" : "#25354a";
    k.model(form.peak,0,1.22,0,1,1,1,band);
    k.model(form.brim,0,.86,1.22,1.06,.86,.89,ink,0,.105);
    k.model(form.brim,0,.94,0,1.17,.61,1.48,a.role === "driver" ? brass : "#192437",0,-.077);
    k.model(form.detail,0,1.51,1.554,.2,.235,.14,brass,0,.21);
    if (close) k.model(form.detail,0,1.51,1.681,.096,.12,.024,band);
  } else if (cook) {
    k.model(form.toque,0,1.62,0,1,1,1,linen);
    k.model(form.brim,0,.98,0,1.21,.54,1.48,"#d0c8b3");
  } else if (style === 1) {
    // An uneven crest of short curls, rising above a cropped temple.
    for (let j = -2; j <= 2; j++)
      k.model(form.lock,.39*j,1.21-.09*j*j,.23,.55,.81-(j%2)*.08,1.21,
        j % 2 ? color : shine,.09*j,-.34,.49-.17*j);
  } else {
    const part = style === 4 ? -1 : 1;
    k.model(form.lock,-.26*part,1.22,.88,.53,1.03,.51,color,.08,.17,-1.06*part);
    k.model(form.lock,.76*part,.94,.8,.36,.65,.43,under,-.13,.2,.51*part);
    if (close) {
      k.model(form.lock,-.5*part,1.11,1.1,.19,.79,.24,shine,.42*part,.25,-1.06*part);
      k.model(form.lock,.51*part,1.41,.96,.15,.46,.18,shine,.12,.29,.88*part);
    }
  }
  for (const s of sides)
    k.model(form.lock,s*1.015,.39,.35,.135,.67,.24,color,.22*s,.04,.09*s);
}

function spectacles(k, s) {
  // Thin octagonal rims wrap around the temple rather than crossing the face.
  let prev;
  for (let i = 0; i <= 10; i++) {
    const theta = i * Math.PI / 5, dx = Math.cos(theta) * .367;
    const next = [s * (.482 + dx), -.041 + Math.sin(theta)*.258, 1.27 - dx*.3];
    if (prev) k.beam(...prev,...next,.046,ink);
    prev = next;
  }
  k.beam(s*.84,.016,1.16,s*1.13,.074,-.04,.052,ink);
}

export function face(k, a, t, close, mood, speaking, masked, prone, person) {
  k.model(close ? form.faceMesh : form.farFace,0,0,0,1,1,1,a.skin);
  hair(k, a, close);
  const beard = !person.isChild && person.gender === "Male" && a.seed%4 < 2;
  if (!masked && beard) k.model(form.chin,0,0,0,1,1,1,tone(a.hair,-28));
  if (masked) k.model(form.detail,0,-.76,.74,1.03,.61,.79,"#283947");
  if (!close) return;
  const alarm = mood === "scared", smile = ["happy","excited","relieved"].includes(mood);
  const slope = mood === "angry" ? .35 : mood === "sad" || alarm ? -.31 : .023;
  const blink = prone || t % 5.4 < .12, lid = blink ? 0 : alarm ? .139 : smile ? .074 : .091;
  const iris = [ink,"#4d3828","#46605c","#68513a"][(a.seed >>> 8) % 4];
  const brow = tone(a.hair,-45);
  const spacing = .411 + .017 * (a.seed%5);
  for (const s of sides) {
    k.model(form.detail,s*1.03,-.225,-.03,.177,.32,.173,a.skin,0,.24,-s*.16);
    k.model(form.detail,s*1.117,-.21,.079,.082,.21,.084,a.skinShade,0,.28,-s*.14);
    k.joint(spacing*s,-.041,1.008,s*.35,0,s*.048);
    if (!blink) {
      k.model(form.detail,0,0,.014,.234,lid,.063,"#e8dccb");
      k.model(form.detail,-.014*s,0,.078,.082,Math.min(.106,lid),.026,iris);
      k.model(form.detail,-.014*s,.006,.096,.052,Math.min(.067,lid),.016,ink);
      k.model(form.detail,-.014*s-.029,.038,.112,.019,.019,.009,linen);
    }
    k.model(form.detail,0,lid*.76,.073,.243,.022,.03,ink,0,0,-.012*s);
    const lift = alarm ? .084 : .013*(a.seed%5);
    k.model(form.detail,-.02,.233+lift,.064,.297,.038+.007*(a.seed%4),.046,brow,0,0,s*slope);
    k.model(form.detail,.24*s,.2+lift+slope*.21,.059,.131,.036,.036,brow,.16*s,0,s*(slope-.29));
    k.endJoint();
    if (a.glasses) spectacles(k,s);
  }
  if (a.glasses) k.beam(-.13,.024,1.389,.13,.024,1.389,.052,ink);
  if (masked) return;
  for (const s of sides) {
    k.model(form.detail,.145*s,-.537,1.253,.095,.077,.108,a.skin);
    k.model(form.detail,.126*s,-.589,1.31,.056,.024,.026,tone(a.skinShade,-23));
  }
  const open = speaking ? .055 + .081 * Math.abs(Math.sin(t*11)) : alarm ? .15 : .022;
  const curve = smile ? .31 : mood === "sad" || mood === "angry" ? -.17 : .067;
  const lip = tone(a.skinShade,-12);
  k.model(form.detail,0,-.874-open*.45,1.113,.21,.057,.045,a.skinShade);
  k.model(form.detail,0,-.809,1.141,alarm ? .16 : .253,open,.034,"#522e29");
  for (const s of sides) {
    if (beard) k.model(form.detail,.209*s,-.714,1.116,.223,.061,.063,tone(a.hair,-15),.23*s,0,-s*.25);
    k.model(form.detail,.107*s,-.781,1.141,.135,.043,.04,lip,.12*s,0,-s*.16);
    k.model(form.detail,.219*s,-.815+.081*curve,1.119,.144,.022,.023,"#522e29",s*.29,0,s*curve);
  }
}

// The torso deforms between the pelvis and clavicle independently of the
// height of the neck and face. All details use the same fitted frame.
export function garment(k,a,close) {
  const uniform = a.role === "driver" || a.role === "police";
  const apron = a.role === "cook" || a.role === "server";
  const outer = a.jacket ? a.shirtShade : a.shirt;
  const trim = uniform || apron ? linen : tone(outer,-32);
  k.model(form.torso,0,0,0,1,1,1,outer);
  k.model(form.collar,0,6.48,-.04,1,1,1,trim);
  if (a.jacket) {
    k.model(form.fold,0,4.084,1.37,1.04,1.99,.333,a.shirt,0,-.141);
    for (const s of sides)
      k.model(form.fold,s*.708,4.52,1.331,.411,1.88,.211,trim,s*.32,-.123,-s*.394);
  }
  if (apron) {
    k.model(form.apron,0,0,0,1,1,1.1,linen);
    k.model(form.brim,0,2.16,.04,1.95,1.63,1.54,"#946349");
    for (const s of sides) k.beam(.87*s,6.3,.75,1.02*s,4.57,1.49,.23,linen);
  }
  if (uniform) {
    k.model(form.uniformBelt,0,0,-.048,1,1,1,"#323a44");
    k.box(0,-.35,1.56,.62,.34,.105,brass);
    k.model(form.fold,0,4.59,1.414,.219,1.58,.162,"#21343c",0,-.116);
    k.model(form.fold,0,6.17,1.077,.279,.37,.193,"#2e4350",0,-.42);
    k.model(form.detail,.981,5.127,1.348,.301,.365,.083,brass,.34);
    for (const s of sides) k.model(form.detail,s*1.93,6.09,0,.69,.15,.671,a.shirtShade,0,0,-s*.31);
  }
  if (!uniform && !apron && !a.jacket && a.seed%2) {
    // Worn canvas crossbody bag and shoulder strap.
    const leather = a.seed%3 ? "#614635" : "#475558";
    k.beam(-1.65,6.19,.73,-1,5.05,1.34,.284,leather);
    k.beam(-1,5.05,1.34,.52,2.85,1.333,.284,leather);
    k.beam(.52,2.85,1.333,1.93,.93,.37,.284,leather);
    k.beam(-1.65,6.19,.73,-1.65,5.74,-1,.284,leather);
    k.beam(-1.65,5.74,-1,.33,2.67,-1.3,.284,leather);
    k.beam(.33,2.67,-1.3,1.93,.93,-.596,.284,leather);
    k.model(form.detail,1.82,.09,-.39,.67,1.36,1.36,leather,0,.24);
    k.model(form.detail,1.94,.42,.61,.49,.42,.42,tone(leather,22));
  }
  if (!close) return;
  for (const s of sides) {
    if (a.jacket || uniform || apron)
      k.model(form.fold,.596*s,5.99,.986,.39,.651,.192,trim,.29*s,-.53,-s*.38);
    if (uniform) k.model(form.detail,1.06*s,4.264,1.344,.57,.084,.066,a.shirtShade,.34*s);
  }
}
