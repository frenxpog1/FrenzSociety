// Attachments live in the same shoulder frame as the arm solver. A grip is
// the centre of the fingers, not a second estimate of the hand in world space.
import { detail } from "./anatomy.js";
import { isPatrolling, nightAmount } from "../resident-behavior.js";

const steel = "#81939c", midnight = "#19252f", leather = "#664333";
const axes = Math.PI / 2;
const both = [-1,1];

function flashlight(k, close) {
  k.cylinder(0,0,0,.32,.32,2.7,midnight,12,0,axes);
  k.cylinder(0,0,1.21,.58,.34,.63,"#435361",12,0,axes);
  k.cylinder(0,0,1.63,.61,.61,.39,midnight,12,0,axes);
  k.cylinder(0,0,1.84,.51,.51,.07,"#c2d8db",12,0,axes);
  if (close) {
    for (const z of [-1.22,-1.04,.68,.88,1.69])
      k.cylinder(0,0,z,z>1?.627:.354,z>1?.627:.354,.086,z===.88?"#e3a140":steel,12,0,axes);
    k.ball(0,.318,.47,.099,.068,.16,"#dd7f39");
  }
  k.glass(0,0,1.89,.59,.59,.06,"#fff8d9");
  k.halo(0,0,1.97,3.7,"#f7f5d9");
  return { lens:k.point(0,0,1.92), ray:k.point(0,0,2.92) };
}

// A dark blued silhouette with a bevel catching the sky, a warm grip, an
// open guard and a recessed front. The brief flash stays on the prop itself.
function sidearm(k,close,flash) {
  k.box(0,-.11,-.035,.58,1.53,.68,midnight,0,.21);
  k.box(0,-.86,-.19,.62,.16,.81,"#303943",0,.21);
  k.box(0,.59,.71,.59,.39,2.29,"#202934");
  k.box(0,.932,.695,.58,.39,2.55,"#394854");
  k.box(0,1.128,.7,.47,.043,2.46,steel);
  k.beam(0,.49,1.07,0,.048,.94,.12,midnight);
  k.beam(0,.048,.94,0,.048,.22,.12,midnight);
  k.cylinder(0,.926,1.984,.201,.201,.098,"#1b242a",10,0,axes);
  if (close) {
    k.box(0,1.223,1.74,.112,.16,.18,midnight);
    k.box(0,1.202,-.41,.45,.14,.23,midnight);
    k.cylinder(0,.926,2.04,.122,.122,.02,"#090f18",10,0,axes);
    for (const s of both) {
      k.box(s*.294,-.098,-.095,.06,1.135,.55,leather,0,.21);
      k.box(s*.298,.783,.75,.02,.057,2.31,midnight);
      for (let n=0;n<4;n++) k.box(s*.297,.951,-.448+n*.108,.024,.256,.049,midnight,0,.16);
    }
  }
  if (flash) {
    k.ball(0,.912,2.39,.45,.38,.84,"#fff2b1");
    k.cylinder(0,.91,3.1,.017,.34,1.18,"#ffae3b",5,0,axes);
    k.halo(0,.91,2.53,6.8,"#ff9a34");
  }
}
function knife(k,close) {
  k.cylinder(0,0,0,.24,.24,1.49,leather,8,0,axes);
  k.box(0,0,.65,.32,1.06,.14,"#b48a58");
  k.box(0,.08,1.42,.184,.539,1.46,steel);
  k.cylinder(0,.128,2.495,.014,.291,.85,"#dce4df",4,0,axes);
  if(close) k.box(0,-.18,1.42,.131,.075,1.47,"#f3eddb");
}
function phone(k) {
  k.box(0,0,0,.176,1.68,.88,midnight);
  k.box(.097,.01,.007,.041,1.57,.81,"#384858");
  for (const y of [.389,.59]) k.ball(.13,y,.259,.04,.08,.08,steel);
  k.box(-.098,0,0,.04,1.32,.76,"#91cacd");
}
function tray(k,close) {
  k.cylinder(0,.36,0,3.35,3.19,.24,"#664032",18);
  k.cylinder(0,.51,0,3.02,3.02,.09,"#b67a46",18);
  for (const s of both) {
    k.cylinder(1.3*s,.61,s*.48,1.16,.98,.14,"#e3d7c6",12);
    k.cylinder(1.3*s,1.22,s*.48,.78,.55,1.12,s===1?"#f1c776":"#f5eee0",12);
    k.cylinder(1.3*s,1.79,s*.48,.675,.675,.04,leather,12);
    if (close) {
      k.ball(1.3*s,1.83,s*.48,.37,.02,.24,"#f1ca8f");
      k.box(2.13*s,1.336,s*.48,.469,.48,.167,"#fbefdf");
    }
  }
}
function pan(k,t,close) {
  k.cylinder(0,0,1.36,.179,.179,3.8,leather,8,0,axes);
  k.cylinder(0,0,3.45,.163,.163,1,steel,8,0,axes);
  k.cylinder(0,-.24,5.66,2.36,1.87,1,midnight,16);
  k.cylinder(0,.21,5.66,2.34,2.31,.145,steel,16);
  k.cylinder(0,.305,5.66,2.14,2.14,.07,"#37434a",16);
  for (let i=0; i<(close?8:4);i++) {
    const toss = Math.max(0,Math.sin(3*t-i*.09))**6;
    k.ball(Math.sin(i*2.4)*1.15,.52+toss*(1.2+i*.083),5.65+Math.cos(i*2.4)*1.23,
      .46,.224,.57,["#f3bc46","#c3472c","#7ca248"][i%3]);
  }
}

// Each hand target is absolute in character space. Returning only the working
// hand keeps the other one free for the walking cycle or a conversational cue.
export function gripPose({p,c,shot,pose,moving,t,shoulder:h,head,hour,inside,detainee,service}) {
  const reach=(x,y,z,prop,tilt=0,yaw=0)=>({at:[x,h+y,z],prop,tilt,yaw});
  const pair=(right,left)=>({right,left});
  if (pose === "calling")
    return pair(reach(1.465,head-h-.3,.26,"phone",.12,-.23),reach(-2.45,-3.2,2.48));
  if (pose === "cuffed" || detainee)
    return pair(reach(.53,-4.7,-2.13,"cuff"),reach(-.53,-4.7,-2.13,"cuff"));
  if (pose === "arrest" && c?.encounter.confiscated)
    return pair(reach(2.06,-3.3,3.4,"evidence",.09),reach(-2,-3.381,3.38));
  if (pose === "surrender" || (pose === "frightened" && !moving))
    return pair(reach(3.61,3.65,1.14,"open"),reach(-3.61,3.68,1.04,"open"));
  if (c?.weapon === "pistol") {
    const kick = Math.max(0,1-shot/.26)**2;
    const level = c.encounter.phase === "aftermath" ? .63 : 0;
    const z = 5.61-.58*kick-level, y = -.22+.345*kick-level*3.2;
    return pair({...reach(.255,y,z,"pistol",level-.26*kick),flash:shot<.095},
      reach(-.375,y-.31,z-.11,"support",level-.26*kick));
  }
  if (c?.weapon === "knife")
    return pair(reach(1.83,-1.58,5.17,"knife",-.13+.07*Math.sin(4*t)),reach(-2.6,-2.3,3.24));
  if (c) return null;
  if (!inside && isPatrolling(p,hour) && nightAmount(hour))
    return pair(reach(2.78,-2.6+.19*Math.sin(t*3),4.18,"torch",.283+.024*Math.sin(2*t),.22*Math.sin(t*1.3)));
  if (moving) return null;
  if (pose === "sweeping") {
    const sweep = Math.sin(2.4*t)*1.21;
    return pair(reach(1.5+sweep,-4.42,3.33,"broom"),reach(-.38+sweep,-.7,3.16,"shaft"));
  }
  if (pose === "cooking" && service)
    return pair(reach(1.23,-3.22+.19*Math.sin(t*3),4.88,"pan",-.096*Math.cos(3*t)),reach(-2.77,-3.6,2.41));
  if (pose === "serving")
    return pair(reach(2.55,-3.74,2.41),reach(-2.22,-2.79,4.13,"tray"));
  return null;
}

export function handProp(k,grip,other,a,s,t,close) {
  const {at,prop,yaw,tilt}=grip;
  if (!prop) return;
  const [x,y,z] = at;
  const cream = "#f1e2c6";
  if (prop==="broom") {
    const top=other.at;
    const pt=h=>[x+(top[0]-x)*(h-y)/(top[1]-y),h,z+(top[2]-z)*(h-y)/(top[1]-y)];
    const [u,,v]=pt(1.38);
    k.beam(...pt(top[1]+1.95),u,1.38,v,.35,"#8a5635");
    k.box(u,1.14,v,5,.59,1.15,"#713925");
    for(let i=-3;i<=3;i++)k.box(u+i*.73,.44,v,.7,1.01,1.06,i%2?"#c4853a":"#d6a359");
  }
  k.joint(x,y,z,yaw,tilt);
  let beam;
  if (prop==="pistol") sidearm(k,close,grip.flash);
  if (prop==="knife") knife(k,close);
  if (prop==="phone") phone(k);
  if (prop==="torch") beam=flashlight(k,close);
  if (prop==="pan") pan(k,t,close);
  if (prop==="tray") tray(k,close);
  if (prop==="cuff") {
    k.cylinder(0,.244,0,.526,.503,.28,steel,12);
    if(s>0)k.beam(0,.244,0,-1.06,.244,0,.128,steel);
  }
  if (prop==="evidence") {
    k.box(-2.03,-.041,.19,4.38,2.89,.53,"#c09a66");
    k.box(-2.03,.93,.496,4.38,.46,.12,"#ae4930");
    k.box(-2.03,-.24,.48,2.83,1.48,.07,cream);
    for(const y of [.21,-.18,-.55])k.box(-2.124,y,.542,1.87,.09,.09,midnight);
  }
  if (close && prop!=="cuff") {
    const open=prop==="open", radial=["torch","knife","pan"].includes(prop);
    for(let i=0;i<4;i++) {
      const u=i-1.5;
      const [ix,iy,iz]=open?[.207*u,.6,.04]:radial?[.036,-.252,.198*u]:
        prop==="phone"?[.122,u*.19,-.01]:[-.03*s,.186*u,.305];
      k.model(detail,ix,iy,iz,open?.118:.345,open?.635:radial?.16:.118,radial?.135:.145,
        a.skin,0,open?.096:0,open?-u*.09:-s*.16);
    }
    k.model(detail,-s*.269,.238,.078,.178,.314,.171,a.skin,.29,-.33,-s*.38);
  }
  k.endJoint();
  return beam;
}
