import * as form from "./anatomy.js";

const ink = "#252126", brass = "#dcb870", linen = "#f2ebd8";
const sides = [-1, 1];

// Only some shared profiles carry local pigment. Primitives and props use
// the unmodified instance colour, even in the same Lambert draw pass.
export function tintResidents(material) {
  material.vertexColors = true;
  material.defaultAttributeValues = { ...material.defaultAttributeValues, color: [1,1,1] };
}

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
  const style = a.hairstyle, color = a.hair, shine = tone(color, 9), under = tone(color,-8);
  k.model(form.crown,0,0,0,1,cap ? .96 : 1,1,color);
  if (style===2) {
    // Let the back swing away from the collar and layer the front locks
    // around the cheek. Keep both ears clear under a uniform cap.
    const long = a.coat==="raincoat" || a.longHair;
    k.model(form.detail,0,-.76,-1.02,1.36,2.11,.91,under,0,.13);
    for (const s of sides) {
      k.model(form.bob,s*1.014,-.06,cap ? -.39 : 0,1,long ? 1.14 : .94,.93,color,.052*s,.074,.115*s);
      if (close) {
        k.model(form.lock,s*1.096,-.861,cap ? -.14 : .44,.127,1.475,.237,shine,.12*s,.14,.065*s);
        k.model(form.lock,s*.834,-1.14,-1.127,.566,1.63,.626,color,.21*s,.17,.03*s);
      }
    }
    if (long) {
      for (let i=-2; i<=2; i++)
        k.model(form.lock,i*.399,-1.762,-1.411+.097*i*i,.524,2.43+.129*Math.sin(i*2),.69,
          i%2 ? color : shine,i*.06,.185,-i*.04);
    }
  } else if (style===3) {
    // A high bun for staff, a loose folded ponytail for everyone else.
    const bun = cook || cap || a.role==="server";
    const ribbon = a.role==="server" ? "#dd643b" : a.shirtShade;
    k.model(form.detail,0,bun ? .18 : -.32,-1.46,.73,.72,.69,under);
    k.model(form.detail,0,bun ? .47 : -.79,-1.67,.57,.208,.54,ribbon,0,-.21);
    if (bun) {
      k.model(form.detail,0,.82,-1.74,.78,.77,.76,color);
      if (close) for (const s of sides)
        k.model(form.lock,s*.29,.92,-2.12,.31,.61,.38,shine,.38*s,-.42,.41*s);
    } else k.model(form.lock,-.08,-1.75,-1.79,.55,1.26,.66,color,0,.21,-.16);
  }
  if (cap) {
    const driver = a.role==="driver", band = driver ? "#18465b" : "#203450";
    k.model(form.peak,0,1.21,0,1,1,1,band);
    k.model(form.brim,0,.85,1.22,1.092,.86,.926,ink,0,.105);
    k.model(form.brim,0,.97,0,1.19,.58,1.52,driver ? "#f4a72e" : brass,0,-.077);
    k.model(form.detail,0,1.49,1.554,.223,.25,.135,brass,0,.21);
    if (close) {
      k.model(form.detail,0,1.49,1.671,.146,.16,.04,band);
      k.box(0,1.505,1.708,.118,.118,.03,linen,0,0,.785);
      for (const s of sides) k.model(form.detail,1.13*s,.951,.47,.081,.081,.071,brass);
    }
  } else if (cook) {
    k.model(form.toque,0,1.62,0,1,1,1,linen);
    k.model(form.brim,0,.98,0,1.21,.54,1.48,"#d0c8b3");
  } else if (style===1) {
    // Overlapping curls, denser at the crown than at the temples.
    for (let i=0; i<7; i++) {
      const c=Math.cos(i*.91), s=Math.sin(i*.91);
      const bend=.145*Math.cos(i*2.61+a.seed%8);
      k.model(form.detail,.787*c,1.16-.194*c*c+.08*s+bend,.84*s,.569,.643,.643,i%2?color:under);
      if (close) k.model(form.lock,.941*c,1.224-.216*c*c+bend,1.01*s,.391,.46,.52,shine,i*.84,.4,.52);
    }
    k.model(form.detail,0,1.57,-.11,.85,.6,.89,color);
  } else {
    const part=(style===4 ? -1 : 1) * (style===2 ? .141 : .252 + .04*(a.seed%4));
    for (const s of sides) {
      const long=part*s<0, ext=.49-part*s*.46;
      const height=(style===3 ? .858 : 1.04) + .025*(a.seed%4);
      k.model(s<0?form.sweptLeft:form.fringe,part+s*ext,.55,0,
        height,ext,style===3 ? .918 : .985,long ? color : under,0,0,Math.PI/2);
    }
  }
  for (const s of sides)
    k.model(form.lock,s*1.012,.406,.379,.112,.612,.225,color,.219*s,.04,.09*s);
}

function spectacles(k, s) {
  let prev;
  for (let i=0;i<=16;i++) {
    const theta=i*Math.PI/8, dx=Math.cos(theta)*.386;
    const next=[s*(.482+dx),-.019+Math.sin(theta)*.284,1.281-dx*.346];
    if (prev) k.beam(...prev,...next,.034,ink);
    prev=next;
  }
  k.beam(s*.87,.05,1.149,s*1.131,.074,-.04,.061,ink);
  k.model(form.detail,s*.85,.041,1.156,.052,.036,.035,brass);
}

// Keep the two eyes in the same phase. The upper lid, pupil height and
// catchlight follow the aperture, including on the way into a blink.
function eyes(k, a, t, mood, prone) {
  const alarm=mood==="scared", worried=mood==="sad" || mood==="nervous";
  const cheerful=mood==="happy" || mood==="excited" || mood==="relieved";
  const angry=mood==="angry";
  const slope = angry ? .25 : (worried || alarm) ? -.326 : cheerful ? -.127 : -.094;
  const phase=t%(3.91+.19*(a.seed%7));
  const openness=prone ? 0 : Math.min(1,Math.abs(phase-.106)*10);
  const lid=openness*(alarm ? .135 : worried ? .091 : angry ? .068 : cheerful ? .081 : .087+.005*((a.seed>>>10)%5));
  const iris=["#633e27","#39272b","#5d412b","#654831"][(a.seed>>>8)%4];
  const brow=tone(a.hair,-6), spacing=.423+.011*(a.seed%5);
  const glance=.014*Math.sin(t*1.7)+.009*Math.sin(t*3.1);
  for (const s of sides) {
    const span=.238+.009*((a.seed>>>7)%4);
    const tilt=angry ? .139 : -.012+.024*((a.seed>>>3)%5);
    k.joint(spacing*s,-.028,.968-(spacing-.426)*.46,s*.497,0,s*tilt);
    if (lid>.017) {
      const x=glance-.026*s, r=alarm ? .078 : .097;
      k.model(form.almond,0,0,.009,span*1.087,lid,.094,"#eddfd3");
      k.model(form.detail,x,lid*.11,.093,r+.012,lid*.987,.022,ink);
      k.model(form.detail,x,lid*.025,.109,r,lid*.88,.012,iris);
      k.model(form.detail,x,lid*.13,.121,.061,lid*.674,.008,"#20191b");
      if (lid>.07) {
        k.model(form.detail,x-.035,lid*.411,.132,.023,.023,.009,"#fff9df");
        k.model(form.detail,x+.039,-lid*.448,.132,.012,.012,.008,"#efc07b");
      }
      k.model(form.lid,0,lid+.037,.044,.047,span*1.084,.055,a.skin,0,0,Math.PI/2);
      k.model(form.lid,0,-lid-.027,.029,.041,span*1.072,.046,a.skin,0,0,-Math.PI/2);
    }
    k.model(form.lash,0,lid*.96,.105,.012+lid*.096,span*1.052,.027,ink,0,0,lid>.016 ? Math.PI/2 : -Math.PI/2);
    const lift=alarm ? .146 : angry ? -.03 : worried ? .071 : cheerful ? .058 : .027;
    const y=.241+lift+.013*(a.seed%4)+(s<0 && cheerful ? .031 : 0);
    k.model(form.brow,.014*s,y,.118,.031+.005*(a.seed%4),.327,.032,brow,0,0,Math.PI/2+s*slope);
    k.endJoint();
    if (a.glasses) spectacles(k,s);
  }
  if (a.glasses) k.beam(-.13,.026,1.411,.13,.026,1.411,.053,ink);
}

function mouth(k, a, t, mood, speaking, beard) {
  const happy=mood==="happy" || mood==="excited" || mood==="relieved";
  const alarm=mood==="scared", frown=mood==="angry" || mood==="sad" || mood==="nervous";
  const open=speaking ? .045+.086*Math.abs(Math.sin(t*11)) :
    alarm ? .107 : mood==="excited" ? .11 : happy ? .071 : .014;
  const width=(alarm ? .184 : happy ? .384 : .304)+.013*(a.seed%3);
  const tilt=happy ? .365 : frown ? -.37 : .11;
  const y=-.816-open*.28, depth=alarm ? .033 : happy ? .069 : .049;
  k.model(form.lips,0,y,1.171,width,open,depth,"#54272a",0,tilt);
  k.model(form.lips,0,y-open-.015,1.137,width*.844,.053,depth*1.084,a.skinShade,0,tilt);
  k.model(form.lips,0,y+open+.007,1.14,width*.881,.032,depth,tone(a.skinShade,-12),0,tilt);
  if (happy) k.model(form.lips,0,y+open*.39,1.219,width*.766,open*.41,depth*.629,"#e8d5bf",0,tilt);
  if (beard) for (const s of sides)
    k.model(form.detail,.204*s,-.705,1.132,.209,.053,.068,tone(a.hair,-6),.27*s,0,-s*.303);
}

export function face(k,a,t,close,mood,speaking,masked,prone,person) {
  // Shared topology keeps each head in the same instance batch. Vary its
  // proportions in one local frame so the eyes, hair and hats stay fitted.
  const width=1.04+.027*((a.seed>>>6)%5), height=.971+.023*((a.seed>>>11)%4);
  k.joint(0,-.046,0,0,0,0,width,height,1.01);
  k.model(close?form.faceMesh:form.farFace,0,0,0,1,1,1,a.skin);
  hair(k,a,close);
  const beard=!person.isChild && person.gender==="Male" && a.seed%4<2;
  if (!masked && beard) k.model(form.chin,0,0,0,1,1,1,tone(a.hair,-9));
  if (masked) k.model(form.detail,0,-.76,.74,1.03,.61,.79,"#283947");
  if (close) {
    for (const s of sides) {
      k.model(form.detail,s*1.03,-.225,-.03,.177,.32,.173,a.skin,0,.24,-s*.16);
      k.model(form.detail,s*1.117,-.21,.079,.082,.21,.084,a.skinShade,0,.28,-s*.14);
      if (!person.isChild && a.seed%3===1)
        k.model(form.detail,s*1.124,-.454,.039,.074,.078,.078,brass);
    }
    eyes(k,a,t,mood,prone);
    if (!masked) {
      for (const s of sides) {
        k.model(form.detail,.128*s,-.514,1.209,.087,.077,.083,a.skin);
        k.model(form.detail,.108*s,-.57,1.271,.034,.017,.022,tone(a.skinShade,-19));
      }
      mouth(k,a,t,mood,speaking,beard);
    }
  }
  k.endJoint();
}

function raincoat(k,a,close) {
  const leather = "#593020";
  k.model(form.coatTail,0,0,0,1,1,1,a.shirtShade);
  k.model(form.uniformBelt,0,1.74,0,.88,1.15,.89,"#85501c");
  k.model(form.detail,0,5.43,-1.12,2.11,1.15,.78,a.shirt,0,.31);
  // Follow the curve of the shoulder, chest, then the near hip. The satchel
  // sits just behind the wrist rather than moving with the arm.
  const strap = [
    [-2.19,.18,.53],[-1.51,1.94,1.07],[-.52,3.24,1.49],[.32,4.65,1.59],
    [1.35,6.1,.93],[1.45,6.49,-.18],[.93,5.63,-1.43],
    [-.61,3.61,-1.44],[-1.92,1.37,-.86],[-2.19,.16,-1.89],
  ];
  for (let i=1; i<strap.length; i++) k.beam(...strap[i-1],...strap[i],.205,leather);
  k.model(form.satchel,-2.14,-.85,-1.08,1,1,1,leather,-.24,.16,-.12);
  if (!close) return;
  k.model(form.satchel,-2.45,-.5,-1.09,.6,.57,.98,"#84482a",-.24,.16,-.12);
  k.model(form.detail,-2.84,-.96,-1.36,.075,.173,.16,brass);
  k.model(form.detail,.14,1.34,1.42,.38,.215,.067,brass);
  for (const h of [2.23,3.4,4.48])
    k.model(form.detail,.27,h,h>3 ? 1.565 : 1.207,.097,.097,.078,"#5d331d");
}

function overshirt(k,a,close) {
  // A sliver of the tee between open fronts, with separate plackets.
  k.model(form.torso,0,.11,.145,.355,.968,1, "#c2bdab");
  for (const s of sides) {
    k.model(form.torso,s*.57,0,.18,.112,1,1,a.shirt);
    if (close) {
      k.model(form.pocket,s*1.17,4.04,1.307,.577,.783,.924,a.shirt,s*.36,-.08);
      k.model(form.detail,s*1.17,4.61,1.41,.565,.102,.073,"#284562",s*.36);
      k.model(form.detail,s*1.17,4.45,1.463,.078,.078,.049,brass,.36*s);
      k.beam(s*.47,5.87,1.27,s*.49,4.18,1.71,.052,"#d7af7a");
      k.beam(s*.49,4.18,1.71,s*.49,1.77,1.41,.052,"#d7af7a");
    }
  }
}

function kitchen(k,a,close) {
  const cook=a.role==="cook", canvas=cook ? "#2e5059" : "#fce1b6";
  const binding=cook ? "#b84335" : "#854331";
  k.model(form.apron,0,0,0,1,1,1.1,canvas);
  k.model(form.brim,0,2.13,.04,1.96,1.56,1.57,binding);
  // Crossover braces and a waist bow read from behind the takeaway line.
  for (const s of sides) {
    k.beam(.87*s,6.3,.75,1.02*s,4.57,1.49,.23,binding);
    k.beam(.87*s,6.3,.75,1.01*s,6.56,-.19,.226,binding);
    k.beam(1.01*s,6.56,-.19,.95*s,5.66,-1.35,.224,binding);
    k.beam(.95*s,5.66,-1.35,-1.26*s,2.09,-1.06,.234,canvas);
    k.model(form.fold,.24*s,1.56,-1.39,.176,.723,.12,binding,0,.14,.36*s);
    if (cook) k.model(form.fold,.296*s,5.8,1.243,.248,.79,.158,binding,.2*s,-.51,-.43*s);
  }
  if (cook) k.model(form.detail,0,5.42,1.507,.243,.214,.189,binding);
  if (!close) return;
  // Stitched pocket, pen, and a pair of brass eyelets at the bib.
  const pocket=cook ? "#446471" : "#e6b97d";
  k.model(form.pocket,0,.473,1.709,1.08,.85,1,pocket,0,-.17);
  k.box(0,1.02,1.736,1.96,.141,.13,binding);
  k.box(.58,1.21,1.654,.133,.77,.126,ink,0,0,-.16);
  k.box(.642,1.537,1.658,.134,.127,.13,brass);
  for (const s of sides) {
    k.model(form.detail,.754*s,4.332,1.735,.098,.098,.057,brass,.22*s);
    k.model(form.detail,.206*s,2.07,-1.568,.308,.17,.171,binding,0,0,.26*s);
  }
}

function serviceUniform(k,a,close) {
  const driver=a.role==="driver", band=driver ? "#f7b83f" : brass;
  k.model(form.uniformBelt,0,0,-.048,1,1,1,"#242b37");
  k.box(0,-.35,1.56,.62,.34,.105,band);
  if (driver) {
    // A neckerchief and a route stripe echo the jeepney's yellow roof.
    k.model(form.collar,0,6.484,.046,1.27,1.47,1.31,band);
    k.model(form.fold,-.19,5.48,1.357,.287,.84,.14,band,0,-.55,-.29);
    k.model(form.detail,0,6.037,1.177,.309,.31,.243,"#e49323");
    k.beam(-1.77,5.18,-1.057,0,5.18,-1.47,.24,band);
    k.beam(1.77,5.18,-1.057,0,5.18,-1.47,.24,band);
  } else {
    k.model(form.fold,0,4.59,1.424,.265,1.79,.18,"#17283f",0,-.116);
    k.model(form.fold,0,6.17,1.077,.279,.37,.193,"#2e4350",0,-.42);
    k.model(form.fold,1.03,5.08,1.371,.313,.38,.082,brass,.34,-.12);
    for (const s of sides) k.model(form.detail,s*1.93,6.09,0,.69,.15,.671,a.shirtShade,0,0,-s*.31);
  }
  if (!close) return;
  if (!driver) {
    // Enamel centre and a small metal name plate on the opposite pocket.
    k.model(form.detail,1.03,5.173,1.432,.125,.135,.054,"#2c5773",.34);
    k.box(-1.063,4.98,1.397,.935,.249,.062,a.shirtShade,-.34);
    k.box(-1.058,4.98,1.43,.683,.076,.04,linen,-.34);
  }
  for (const s of sides) {
    k.model(form.pocket,s*1.07,3.828,1.305,.565,.717,.872,tone(a.shirt,-14),s*.331,-.127);
    k.box(1.045*s,4.28,1.408,1.026,.183,.095,a.shirtShade,.34*s);
    k.model(form.detail,s*1.068,4.153,1.438,.069,.069,.05,band,.34*s);
    if (!driver) k.box(s*1.953,6.219,.11,.18,.123,1.02,brass,0,0,-s*.31);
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
  if (a.coat === "raincoat") raincoat(k,a,close);
  else if (a.coat === "denim") overshirt(k,a,close);
  else if (a.jacket) {
    k.model(form.fold,0,4.084,1.37,1.04,1.99,.333,a.shirt,0,-.141);
    for (const s of sides)
      k.model(form.fold,s*.708,4.52,1.331,.411,1.88,.211,trim,s*.32,-.123,-s*.394);
  }
  if (apron) kitchen(k,a,close);
  if (uniform) serviceUniform(k,a,close);
  if (a.role==="resident" && !a.jacket && !(a.seed%2)) {
    // An embroidered centre panel on the light formal shirts.
    k.model(form.collar,0,6.56,-.04,1,1.42,1,outer);
    for (const s of sides) {
      k.beam(.413*s,5.97,1.089,.412*s,4.87,1.473,.138,a.shirtShade);
      k.beam(.412*s,4.87,1.473,.412*s,4.12,1.528,.138,a.shirtShade);
      k.beam(.412*s,4.12,1.528,.412*s,2.83,1.307,.138,a.shirtShade);
      if (close) for (let i=0;i<4;i++)
        k.box(s*.399,4.84-i*.467,1.568-.083*Math.abs(i-1),.236,.236,.076,trim,0,0,.785);
    }
  }
  if (!uniform && !apron && !a.jacket && !a.barehanded && a.seed%2) {
    // Worn canvas crossbody bag and shoulder strap.
    const leather = a.seed%3 ? "#614635" : "#475558";
    k.beam(-1.65,6.19,.73,-1,5.05,1.388,.284,leather);
    k.beam(-1,5.05,1.388,-.334,4.116,1.571,.284,leather);
    k.beam(-.334,4.116,1.571,.52,2.85,1.333,.284,leather);
    k.beam(.52,2.85,1.333,1.93,.93,.37,.284,leather);
    k.beam(-1.65,6.19,.73,-1.65,5.74,-1,.284,leather);
    k.beam(-1.65,5.74,-1,-.56,4.047,-1.455,.284,leather);
    k.beam(-.56,4.047,-1.455,.33,2.67,-1.3,.284,leather);
    k.beam(.33,2.67,-1.3,1.93,.93,-.596,.284,leather);
    k.model(form.satchel,1.883,.021,-.45,.986,1.072,.917,leather,-.226,.089,.064);
    if (close) {
      k.model(form.satchel,2.229,.392,-.467,.538,.526,.901,tone(leather,16),-.226,.089,.064);
      k.model(form.detail,2.388,.13,.442,.081,.166,.152,brass,-.226,.089,.064);
    }
  }
  if (!close) return;
  for (const s of sides) {
    if (a.jacket || uniform || apron)
      k.model(form.fold,.596*s,5.99,.986,.39,.651,.192,trim,.29*s,-.53,-s*.38);
  }
}
