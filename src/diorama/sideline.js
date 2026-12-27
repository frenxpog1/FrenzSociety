// Friends on the two wooden benches, local to the court floor. They follow
// the ball on the pickup game's clock, including in a slow-motion replay.
import * as form from "./anatomy.js";
import { face, garment } from "./wardrobe.js";
import { elbowPoint } from "./motion.js";
import { slab } from "./court.js";

const apron = 1.335, bench = 6.37, seatZ = -36.82;

const friends = [
  { x:-36, size:.92, seed:179, gender:"Female", hairstyle:3, hair:"#2d201e",
    shirt:"#b35e49", shirtShade:"#e1af76", trousers:"#41495c", skin:"#da9660", skinShade:"#a46740", barehanded:true, films:true },
  { x:8, size:.99, seed:141, gender:"Male", hairstyle:1, hair:"#211e20",
    shirt:"#52667a", shirtShade:"#31394d", trousers:"#292c37", skin:"#ae734f", skinShade:"#78422f", claps:true },
  { x:20, size:.966, seed:231, gender:"Male", hairstyle:4, hair:"#231918",
    shirt:"#dfd1b7", shirtShade:"#b39979", trousers:"#174344", skin:"#c88355", skinShade:"#935330", barehanded:true, cap:true }
];
// Replay close-ups also resolve the Purok supporters beside the benches.
// Some watch from their seats. Others spring up a fraction of a beat apart.
const supporters = [
  ...friends,
  { x:-45.6, size:1.02, seed:387, gender:"Male", hairstyle:0, hair:"#241c1a",
    shirt:"#27596b", trousers:"#263c4a", skin:"#a96946", skinShade:"#7b422c", claps:true },
  { x:-21.5, size:.94, seed:317, gender:"Female", hairstyle:2, hair:"#2e231e",
    shirt:"#d3963d", trousers:"#303953", skin:"#c48a60", skinShade:"#884c30", launch:3.88 },
  { x:-12.3, size:1.03, seed:609, gender:"Male", hairstyle:1, hair:"#212025",
    shirt:"#843039", trousers:"#283340", skin:"#9b5e43", skinShade:"#713932", launch:3.99 },
  { x:-4.5, size:.96, seed:410, gender:"Female", hairstyle:3, hair:"#332129",
    shirt:"#dea035", shirtShade:"#722730", trousers:"#483437", skin:"#d69772", skinShade:"#a0623f", launch:3.78 },
  { x:36.8, size:.97, seed:178, gender:"Male", hairstyle:4, hair:"#2e1d16",
    shirt:"#a84737", trousers:"#4a473e", skin:"#c38360", skinShade:"#92502f", launch:3.91 }
];
const sides = [-1, 1];
const blend = (a,b,u) => a.map((v,i) => v+(b[i]-v)*u);
const smooth = (t,a,b) => {
  const u = Math.max(0, Math.min(1, (t-a)/(b-a)));
  return u*u*(3-2*u);
};
const beat = (t,a,b,c,d) => smooth(t,a,b)-smooth(t,c,d);

function legs(k,p,hip,forward,turn,close) {
  k.model(form.hips,0,hip,forward,.965,1,.97,p.trousers,turn*.84);
  for (const s of sides) {
    // Plant the feet just inside the apron. Solve the knee from two equal
    // bones as the weight travels from the bench to the balls of the feet.
    const root = [s,hip,forward], foot = [s*(p.films ? 1.22 : p.cap ? 1.72 : 2.15),.79,3.28+.17*s];
    const dy = foot[1]-hip, dz=foot[2]-forward, d=Math.hypot(dy,dz);
    const f = Math.sqrt(Math.max(0,4.43**2-(d*d+(foot[0]-s)**2)/4))/d;
    const knee = [(s+foot[0])/2,hip+dy/2+f*dz,forward+dz/2-f*dy];
    k.limb(form.thigh,root,knee,1,p.trousers);
    k.limb(form.calf,knee,foot,p.films ? .96 : .81,p.films ? p.trousers : p.skin);
    if (close && !p.films) k.limb(form.calf,blend(knee,foot,.58),foot,.87,"#d0c7ac");
    k.joint(foot[0],0,foot[2],s*.17);
    k.model(form.shoe,0,0,0,1,1,1,p.films ? "#ddc9a1" : p.claps ? "#804735" : "#343236");
    if (close) {
      k.model(form.shoe,0,0,0,1.02,.27,1.03,"#ede1be");
    }
    k.endJoint();
  }
}

function arms(k,p,t,rise,cheer,shutter,applause,close) {
  const spread = .265+.92*(1+Math.cos((t-3.82)*16));
  for (const s of sides) {
    const shoulder = [s*2.32,5.57,0];
    let palm = [s*2.18,1.59,3.64];
    if (p.films) {
      // Both thumbs touch the ends of the phone, even when she tips it up.
      palm = [s*.97,2.74+4.54*shutter,4.37+.57*shutter];
    } else if (p.launch) {
      const wave=beat(t-p.launch,-.17,.12,.53,1.09);
      const thrust=.55*Math.sin(13*(t-p.launch)+s);
      palm=blend([s*3.16,.65+1.22*rise,1.78],[s*4.09,10.65+thrust,.94+s*.53],wave);
    } else if (p.claps) {
      palm = blend([s*.38,1.84+.07*s,4.33],[s*spread,5.05+.21*Math.sin(t*8),4.42],applause);
    } else {
      palm = blend(palm,[s*3.05,.56,1.36],rise);
      const pump = beat(t,4.12,4.28,4.33,4.55);
      palm = blend(palm,s<0 ? [-3.98,11.43-1.75*pump,1.24] : [4.58,5.34,4.11],cheer);
    }
    const elbow = elbowPoint(shoulder,palm,s);
    const wrist = blend(elbow,palm,.813);
    k.limb(form.upperArm,shoulder,elbow,.98,p.skin);
    k.limb(form.sleeve,shoulder,blend(shoulder,elbow,.66),1.09,p.shirt);
    k.limb(form.wrist,elbow,wrist,1,p.skin);
    if (close) k.limb(form.hand,wrist,blend(wrist,palm,1/.64),1,p.skin);
    else k.model(form.detail,...palm,.41,.55,.45,p.skin);
  }
  if (p.films) {
    k.joint(0,2.86+4.54*shutter,4.43+.57*shutter,0,.59-.91*shutter);
    k.box(0,0,0,1.83,.94,.19,"#22232b");
    if (close) k.model(form.detail,.62,.22,.105,.15,.15,.06,"#818b93");
    k.endJoint();
  }
}

export function drawSideline(k,seconds,scale,ball) {
  if (scale<.72) return;
  const t = (seconds%12+12)%12, close = scale>4;
  const drive = beat(t,1.09,3.74,8.11,11.65);
  const [x,,z] = ball ?? [-22+57*drive,10,5-5*drive];
  const lift = beat(t,2.84,3.47,3.78,4.37);
  const cheer = beat(t,3.72,4.07,4.65,5.16);
  const applause = beat(t,3.82,4.05,5.14,5.57);
  const shutter = beat(t,.53,1.38,5.77,6.8);
  for (const p of scale>9 ? supporters : friends) {
    const delay = p.cap ? 0 : p.films ? .11 : .18;
    const watch = beat(t-delay,2.06,3.31,3.47,3.96);
    const rise = p.launch ? 1 : p.cap||p.claps ? beat(t-delay,3.48,3.98,5.59,6.26) : 0;
    const shift = p.launch ? 1 : p.cap||p.claps ? beat(t-delay,3.31,3.91,5.79,6.42) : 0;
    const seated = (bench-apron)/p.size+.99;
    const elapsed=t-(p.launch??20), flight=.37+.025*(p.seed%4);
    const jump=54.5*Math.max(0,elapsed*(flight-elapsed));
    const compress=beat(elapsed,-.3,-.14,-.14,0)+beat(elapsed,flight,flight+.1,flight+.1,flight+.37);
    const hip = seated+rise*(9.32-seated)-1.57*compress-.44*jump;
    const forward = 3.12*shift;
    const breath = Math.sin(t*Math.PI*(p.cap ? 4 : p.films ? 3 : 5)/6+p.seed);
    const lean = (p.claps ? .28-.21*applause : .13)+.019*breath+(p.cap ? .24 : .1)*watch+.22*compress
      -.18*rise+(p.cap ? .17*beat(t,5.65,5.93,6.17,6.54) : 0);
    // Share a quick look during the players’ exchange, then follow the reset.
    const glance = p.cap ? -1.29*beat(t,4.94,5.26,5.7,6.02) :
      p.claps ? .72*beat(t,5.16,5.49,5.94,6.33) : 0;
    const gaze = Math.atan2(x-p.x,z-seatZ)+glance;
    const turn = gaze*(p.films ? .89 : .34);
    k.joint(p.x,apron-slab,seatZ,0,0,0,p.size,p.size,p.size);
    k.shade(0,3.5,5.5,3.6,.3/(1+jump*.4),.064);
    k.joint(0,jump/p.size,0);
    legs(k,p,hip,forward,turn,close);
    k.joint(0,hip,forward,turn,lean);
    garment(k,p,close);
    k.model(form.neck,0,6.01,0,1,1,1,p.skinShade);
    k.joint(0,8.51,.03,gaze-turn,.073-lean-.46*lift+.05*breath);
    const reaction = beat(t-delay,3.61,3.96,5.71,6.66);
    face(k,p,t+p.x*.12+8,close,reaction>.32?"excited":null,p.cap&&cheer>.72,false,false,p);
    if (p.cap) {
      k.model(form.detail,0,1.16,.1,1.57,1.08,1.94,"#933e32");
      k.model(form.brim,0,.76,.07,1.54,1.7,1.93,"#802f24");
      k.model(form.brim,0,.72,1.57,1.32,.94,1.21,"#853529",0,.08);
      if (close) k.model(form.detail,0,2.19,-.04,.16,.1,.16,"#6f3125");
    }
    k.endJoint();
    arms(k,p,t,rise,cheer,shutter,applause,close);
    k.endJoint();
    k.endJoint();
    k.endJoint();
  }
}
