// Purok 7 vs Dayo. The same analytic clock drives the two rigs, ball and net.
// The two players have separate take-off lanes. The contest reads in profile.
import * as form from "./anatomy.js";
import { face } from "./wardrobe.js";
import { elbowPoint } from "./motion.js";
import { rim, slab, drawNet } from "./court.js";
import { kiko as a, jun as b, basketballJersey, shortsLeg, sneaker, gameBall } from "./basketball-kit.js";
import { drawSideline } from "./sideline.js";

const pi=Math.PI, sides=[-1,1], radius=1.4, white="#f9edd6";
export const dunkDuration=12;
const clamp=v=>Math.min(1,Math.max(0,v));
const mix=(a,b,t)=>a+(b-a)*t;
const lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const ease=(t,l,r)=>{const u=clamp((t-l)/(r-l));return u*u*(3-2*u)};
const windowed=(t,l,r,s,e)=>ease(t,l,r)-ease(t,s,e);
const arc=(t,l,r)=>{const u=clamp((t-l)/(r-l));return 4*u*(1-u)};
const cycle=t=>(t%dunkDuration+dunkDuration)%dunkDuration;

export function dunkLine(seconds) {
  const t=cycle(seconds);
  return t>=4.72 && t<6.6 ? {speaker:a.name, text:"Bai, apil ka sa poster!"} :
    t>=6.9 && t<8.13 ? {speaker:b.name,text:"Usab ta, bai!"} : null;
}
export function dunkView(seconds) {
  const t=cycle(seconds), e=(l,r)=>ease(t,l,r);
  const follow=e(1.07,3.62)-e(8.2,11.88);
  const high=windowed(t,2.64,3.36,3.74,4.52);
  const talk=windowed(t,4.08,5.24,7.32,8.55);
  // Give the drive some lead room. Rise with the gather and hold the two
  // faces in a quieter composition for the reply.
  return {
    x:-5+41*follow+6*talk-3.5*e(6.61,7.49)*(1-e(7.97,8.65)),
    z:3-3*follow+4*talk, y:12+3*follow+4.45*high-4.53*talk,
    span:77+1*follow-31*talk-10*high,
    pitch:.31-.095*follow+.021*talk, yaw:-.31+.17*follow+.31*talk
  };
}

// Bend at the waist on contact, then brace on the forearm, sit up and stand.
// Fall is a hip pivot, never a rotation of the whole defender below the floor.
export function dunkMotion(seconds) {
  const t=cycle(seconds), e=(l,r)=>ease(t,l,r), w=(l,r,s,f)=>windowed(t,l,r,s,f);
  const jump=arc(t,2.99,4.08), lift=w(2.75,3.39,3.68,4.09), drive=e(1.09,3.74),
    settle=w(3.99,4.18,4.19,4.61), spring=w(2.57,2.86,2.86,3.13);
  const talk=w(4.41,4.93,6.41,6.78), back=e(8.11,11.65), getBall=e(6.65,7.48);
  const run=w(1.06,1.62,2.74,3.09)+w(7.97,8.42,11.22,11.69);
  const pivot=w(6.49,7.48,11.04,11.86);
  const x=-22+57*drive-.2*e(4.07,4.92)-1.41*w(3.02,3.28,3.36,3.47)-4.76*getBall-52.04*back;
  const fake=w(1.54,2.04,2.09,2.57);
  const z=5+3*w(.38,1.13,1.28,1.96)+2.35*fake-7.5*e(1.23,2.85)+6.2*e(3.61,4.61)-9.17*getBall+10.47*back;
  const yaw=pi/2+.38*w(1.04,1.87,2.46,3.06)-.39*fake-.52*w(4.16,4.9,6.42,7.12)-pi*pivot;
  const gait=(57*drive+52.04*back)*.288;
  const hesitation=w(.18,.66,.74,1.32), cut=w(1.81,2.19,2.24,2.53);
  const bend=1.1*hesitation+1.44*cut+1.95*spring+2.4*settle+3.17*w(7.11,7.57,7.62,8.11);
  const carry=w(2.43,2.57,3.75,4.19);
  const shooter={x,z,yaw,gait,run,cut,hesitation,jump:jump*13.25+2.27*w(3.05,3.34,3.41,3.57)+.47*w(3.46,3.55,3.59,3.71),air:jump,hip:9.08-bend-.56*run-.34*Math.sin(2*gait)*run,
    lean:.087+.108*hesitation+.117*cut+.165*run+.22*spring+.33*settle+.095*talk+.49*w(7.11,7.57,7.62,8.11)-.012*lift,
    look:-.17-.32*jump+.82*talk+.41*w(7,7.62,7.66,8.2),talk,fall:0,sit:0};
  const contest=w(2.4,3.21,3.46,3.88), down=w(3.55,4.21,6.19,7.18);
  const fall=w(3.52,4.21,4.38,5.25), sit=w(3.52,4.19,5.91,7.18);
  const reset=e(8.05,11.5), shuffle=e(1.06,3.57), recoil=e(3.46,4.32);
  const defender={x:4+37.6*shuffle+7.5*recoil-45.1*reset-2.05*w(2.02,3.3,3.45,4.09),
    z:5-3.2*e(.1,.87)+1.65*e(1.28,3.44)+3*recoil-1.45*reset-.72*w(2.76,3.3,3.47,3.9),
    yaw:-pi/2+.21*w(.01,.82,1.3,2.46)-.34*w(1.72,2.83,3.3,3.88)+.18*w(4.45,5.4,7.3,8.21),
    run:w(1.28,1.85,2.74,3.19)+w(7.97,8.4,11.12,11.61),
    jump:arc(t,2.92,3.63)*4.19,air:arc(t,2.92,3.63),
    gait:(-36*shuffle+43.9*reset)*.288,
    hip:8.99-.69*w(.34,.91,1.09,1.6)-1.05*w(2.42,2.71,2.77,2.95)-.61*w(4.78,5.26,6.08,6.37)-1.23*(1-e(2.76,3.15)+e(10.99,12))-7.32*down+.42*arc(t,4.2,4.42),
    lean:.17-.29*contest-.53*sit-1.136*fall+.77*w(5.98,6.39,6.55,7.37),
    look:-.13-.42*contest+.44*fall-.4*sit,talk:w(6.82,7.08,7.91,8.22),fall,sit,contest};
  const dribble=2*t-Math.floor(2*t);
  const pulse=Math.cos(dribble*pi)**2;
  // Hand releases at the top of every bounce. Ball then follows gravity.
  const bounce=1-4*Math.min(dribble,1-dribble)**2;
  const hold=carry+w(7.13,7.53,8,8.25);
  const cross=w(2.08,2.47,6.5,6.95);
  const pick=w(7.16,7.57,7.63,8.16);
  // Sell the first lane with the outside shoulder. Bounce in front of the
  // planted knee, then gather on the other side without crossing the shins.
  const spread=3.7+1.05*w(1.39,1.8,2.42,2.58);
  const gather=w(2.49,2.69,2.94,3.21);
  const palm=lerp([mix(-spread,spread,cross),1.04-1.57*(1-pulse),3.42],
    [mix(-3.87,2.8,cross)-1.23*gather,4.96-5.92*pick-1.84*w(2.39,2.52,2.65,2.99),3.94-.38*pick-.83*gather],hold);
  shooter.ballHand=lerp(palm,[2.5,10.99,3.85+.77*w(3.4,3.49,3.51,3.58)],lift);
  // Court coordinates from the actual hand joint after hip and chest rotation.
  const [dx,dy,dz]=shooter.ballHand, co=Math.cos(shooter.lean),si=Math.sin(shooter.lean);
  const forward=dz*co+dy*si;
  const grip=[x+dx*Math.cos(yaw)+forward*Math.sin(yaw),shooter.hip+shooter.jump+dy*co-dz*si,z-dx*Math.sin(yaw)+forward*Math.cos(yaw)];
  const move=2.9*arc(t,2.01,2.485);
  const place=[grip[0]+(.94*carry+.22+move)*Math.sin(yaw),
    Math.max(radius,mix(radius,grip[1]-1.78+.36*carry,bounce*(1-hold)+hold)),grip[2]+(.94*carry+.22+move)*Math.cos(yaw)];
  const release=3.57;
  const slam=lerp(place,[rim.x,rim.height+1.53,rim.z],e(3.457,release));
  let ball=slam;
  if(t>release){
    const u=t-release;
    // Time of impact and restitution of a rubber ball on concrete.
    const initial=rim.height+1.53, g=99, v=18;
    const hit=(Math.sqrt(v*v+2*g*(initial-radius))-v)/g;
    let elapsed=u-hit, speed=(v+hit*g)*.615;
    let height=initial-v*u-g*u*u/2;
    if(elapsed>=0){
      for(let i=0;i<12&&elapsed>2*speed/g;i++){elapsed-=2*speed/g;speed*=.65}
      height=radius+Math.max(0,elapsed*(speed-g*elapsed*.5));
    }
    ball=lerp([rim.x-12.9*(1-Math.exp(-Math.max(0,u-hit)*.74)),height,rim.z-4.27*e(3.67,5.84)],place,e(7.565,7.66));
  }
  return {t,shooter,defender,ball,grip,lift,hold,cross};
}

// Each ground contact is a stationary footprint in court space, including
// the backpedal. Only the swing foot travels to the next mark. The punch
// step at 2.21 s and the final plant before the leap get their own timing.
const drives=[
  [[0,.52,1.04,1.61,2.21,2.8,3.01],[0,.81,1.32,1.9,2.49,2.91]],
  [[0,.64,1.29,1.88,2.51,2.89],[0,.95,1.58,2.16,2.78]],
];
const returns=[
  [[4.18,4.77,6.38,6.92,7.49,8.04,8.51,9.08,9.63,10.17,10.71,11.27,12],
   [4.1,4.48,6.31,6.69,7.2,7.63,8.24,8.8,9.35,9.9,10.45,11.0,11.56,12]],
  [[3.64,4.2,6.3,7.41,8.36,8.98,9.6,10.21,10.83,11.45,12],
   [3.61,4.2,6.3,7.41,8.66,9.28,9.9,10.52,11.14,11.69,12]],
];
const marks=new Map();
function mark(attack,s,time){
  const key=(attack?"a":"b")+s+"/"+time;
  if(!marks.has(key)){
    const pose=dunkMotion(time), m=attack?pose.shooter:pose.defender;
    const wide=attack?1.45+.64*m.hesitation+.38*m.cut:2.14-.82*m.run;
    const u=s*wide,v=s*.71*(1-m.run);
    const c=Math.cos(m.yaw),d=Math.sin(m.yaw);
    marks.set(key,[m.x+c*u+d*v,m.z-d*u+c*v,m.yaw+s*.09]);
  }
  return marks.get(key);
}

function footprint(m,s,attack,t){
  const list=t<(attack?3.55:3.28)?drives:returns;
  const times=list[attack?0:1][s<0?0:1];
  let i=0;
  while(i+2<times.length && times[i+1]<t)i++;
  const begin=times[i],end=times[i+1],swing=Math.min(.46,.69*(end-begin));
  const u=clamp((t-(begin+end-swing)*.5)/swing);
  const a=mark(attack,s,begin),b=mark(attack,s,end);
  const [x,z,yaw]=lerp(a,b,u*u*(3-2*u));
  const amount=clamp(Math.hypot(a[0]-b[0],a[1]-b[1])/6);
  const pitch=amount*(.57*arc(u,0,.68)-.14*arc(u,.64,1));
  const lift=amount*1.68*Math.sin(pi*u)**2+Math.max(1.98*pitch,-.8*pitch);
  const c=Math.cos(m.yaw),d=Math.sin(m.yaw);
  return [c*(x-m.x)-d*(z-m.z),lift,d*(x-m.x)+c*(z-m.z),pitch,yaw-m.yaw];
}

function leg(k,p,m,s,t,close) {
  const attack=p===a;
  let step=footprint(m,s,attack,t);
  if(attack) {
    const leap=windowed(t,2.96,3.24,3.77,4.08);
    const trailing=s<0;
    step=lerp(step,trailing?[-1.48,2.84,-4.57,.92,-.22]:[1.35,5.18,3.67,.19,.06],leap);
  }else{
    const rise=windowed(t,2.91,3.14,3.4,3.63);
    step=lerp(step,[s*1.49,1.27,s*1.47,.29,s*.22],rise);
    const sit=windowed(t,3.48,4.22,6,7.17);
    const plant=ease(t,5.6+s*.12,6.43+s*.12);
    const angle=-1.19*(1-plant);
    const sitPose=[s*1.45,0,mix(s>0?6.28:7.93,s>0?1.5:3.5,plant),angle,s*.16];
    step=lerp(step,sitPose,sit);
    // Heel height follows the actual interpolated angle, even mid-fall.
    if (step[3]<0) step[1]+=.78*(-Math.sin(step[3])+Math.cos(step[3])-1);
  }
  const [x,lift,z,pitch,yaw]=step;
  const side=1.02*s, hip=[side,m.hip,0], foot=[x,.8+lift,z];
  // A fixed sagittal bend keeps a seated knee facing up as the hips lower
  // through ankle height. Each half of the leg keeps the same bone length.
  const dx=x-side,dy=m.hip-foot[1],span=Math.hypot(dy,z)||.001;
  const bend=Math.sqrt(Math.max(0,4.44**2-(dx*dx+span*span)/4))/span;
  const knee=[side+dx/2,m.hip-dy/2+z*bend,z/2+dy*bend];
  k.limb(form.thigh,hip,knee,.99,p.skin);
  if(close) shortsLeg(k,p,hip,lerp(hip,knee,.79));
  else k.limb(form.thigh,hip,lerp(hip,knee,.8),1.18,p.shorts);
  k.limb(form.calf,knee,foot,.84,p.skin);
  k.limb(form.calf,lerp(knee,foot,.54),foot,.92,white);
  if(close) {
    k.limb(form.cuff,lerp(knee,foot,.55),lerp(knee,foot,.61),1.45,p.shirt);
    if(!attack&&s===1)k.limb(form.calf,lerp(hip,knee,.88),lerp(knee,foot,.33),1.22,"#1e2534");
    k.shade(x,.46+z,2.35,3.35,.42/(1+lift+m.jump),.064-m.jump);
  }
  k.joint(...foot,yaw,pitch);
  sneaker(k,p,s,close);
  k.endJoint();
}

function upper(k,p,m,play,close) {
  const {t}=play, attacking=p===a;
  k.joint(0,m.hip,0,0,m.lean);
  basketballJersey(k,p,close);
  const retort=windowed(t,6.57,6.98,7.81,8.21);
  const glance=attacking?-.17+.29*m.talk-.6*windowed(t,6.43,6.72,7.08,7.61):.09-.23*m.sit-.39*retort;
  const nod=(attacking?.081:.115)*Math.sin(t*11)*m.talk;
  k.joint(0,8.49,.08,glance,m.look-m.lean*.83+nod);
  face(k,p,t+(attacking?.36:1.47),close,m.talk>.2?"happy":m.fall>.3?"scared":null,!!dunkLine(t)&&m.talk>.4,false,false,p);
  if(close) {
    // Light catches a bead under the headband and another near the jaw.
    const slip=.21*windowed(t,1.43,3.52,5.71,8.09);
    for(const s of sides) {
      k.model(form.detail,s*.96,.22-slip,.62-.18*slip,.04,.069+.18*slip,.038,"#efc09b",s*.68);
      k.model(form.detail,s*.863,-.405,.798,.032,.054,.028,"#eab486",s*.58);
    }
  }
  if(attacking) {
    k.cylinder(0,.64,-.11,1.44,1.42,.44,p.trim,24,.07,-.066);
    if(close) k.cylinder(0,.72,-.12,1.45,1.44,.061,p.shirt,24,.07,-.066);
  }
  k.endJoint();
  for(const s of sides) {
    const shoulder=[s*2.44,5.55,.04];
    let hand=[s*3,1.29+1.45*m.run,1.7-2.7*s*Math.sin(m.gait)*m.run];
    if(attacking){
      const right=play.cross;
      const take=s===1 ? right*(1-windowed(t,3.7,4.09,6.52,7.04)) : 1-right;
      hand=lerp(hand,m.ballHand,take);
      if(s===-1) {
        hand=lerp(hand,[-4.11,4.3,-4.65],m.air);
        // The guide hand cups the other side during the two-step gather.
        // Resolve the ball's vertical offset into the tilted chest frame.
        const [x,y,z]=m.ballHand,c=Math.cos(m.lean),d=Math.sin(m.lean);
        hand=lerp(hand,[x-1.84,y-1.42*c+1.16*d,z+1.16*c+1.42*d],windowed(t,2.48,2.7,2.99,3.25));
      }
      if(s===1) {
        // Snap the wrist over the ball, then let the elbow lead the
        // follow-through away from the iron as the knees take the landing.
        const finish=windowed(t,3.565,3.668,3.79,4.19);
        const drop=ease(t,3.68,4.05);
        hand=lerp(hand,[2.78+.72*drop,10.73-5.4*drop,-.24+.87*drop],finish);
      }
      if(s===-1) hand=lerp(hand,[-3.2,4.75+.38*Math.sin(t*9),5.45+.33*Math.cos(8*t)],m.talk);
      else hand=lerp(hand,[3.3,.19,-.16+.38*Math.sin(5*t)],m.talk);
    }else{
      hand=lerp(hand,[s*5.75,4.76,3.5],1-m.run);
      hand=lerp(hand,s<0?[-4.26,10.46,3.74]:[3.98,9.27,2.52],m.contest);
      hand=lerp(hand,[s*3.66,1.57,-.9],m.sit);
      hand=lerp(hand,[s*5.98,3.7,1.58],m.fall);
      // Brace one palm behind the hip. Invert the chest tilt so the palm
      // remains on the concrete while his weight rocks forward.
      const brace=windowed(t,4.31,4.93,6.09,6.48);
      const h=.52-m.hip, d=-3.72+.59*s;
      hand=lerp(hand,[s*3.42,h*Math.cos(m.lean)+d*Math.sin(m.lean),d*Math.cos(m.lean)-h*Math.sin(m.lean)],brace);
      if(s===1)hand=lerp(hand,[s*4.21,5.79+.56*Math.sin(t*10),4.53],m.talk);
    }
    const elbow=elbowPoint(shoulder,hand,s);
    if(attacking && s===1) elbow[2]-=.64*windowed(t,3.43,3.535,3.61,3.705);
    if(!attacking) {
      const reach=windowed(t,2.58,3.11,3.47,3.8);
      elbow[0]+=s*.43*reach;
      elbow[2]-=.32*reach;
    }
    k.limb(form.upperArm,shoulder,elbow,1.13,p.skin);
    const wrist = lerp(elbow,hand,.835);
    k.limb(form.wrist,elbow,wrist,1.06,p.skin);
    // The hand mesh grips at 64% of its length. Keep that knot on the
    // contact point used by the dribble and release at every zoom.
    if (close) k.limb(form.hand,wrist,lerp(wrist,hand,1/.64),1.03,p.skin);
    else k.ball(...hand,.46,.63,.51,p.skin);
    if(attacking && s===-1 && m.talk) k.beam(...hand,hand[0],hand[1]-.31*m.talk,hand[2]+1.17*m.talk,.22,p.skin);
    if(attacking && s===1) k.limb(form.wrist,lerp(elbow,hand,.58),lerp(elbow,hand,.86),1.39,p.trim);
  }
  k.endJoint();
}

export function drawBasketball(k,x,z,seconds,scale=1,playing=true) {
  const play=dunkMotion(seconds), close=scale>2;
  k.at(x,slab,z);
  drawNet(k,playing?play.t:0,close);
  if(!playing){k.resetOrigin();return}
  for(const [m,p] of [[play.defender,b],[play.shooter,a]]) {
    k.shade(m.x+3.3*m.sit,m.z,5.3+5.5*m.sit,4,.37-m.jump*.016,.07);
    k.joint(m.x,m.jump,m.z,m.yaw);
    k.model(form.hips,0,m.hip,0,1,1,1,p.shorts);
    for(const s of sides)leg(k,p,m,s,play.t,close);
    upper(k,p,m,play,close);
    k.endJoint();
  }
  const [u,h,v]=play.ball;
  k.shade(u,v,2+h*.088,1.8+h*.088,.4-h*.009,.071);
  const t=play.t;
  const dribble=Math.min(t,2.5)+Math.max(0,t-8.25);
  const flight=Math.max(0,t-3.57);
  const spin=1.92*pi*dribble+2*pi*(1-Math.exp(-1.5*flight));
  k.joint(u,h,v,.37+.26*Math.sin(spin),.46*Math.cos(spin),-spin);
  gameBall(k,radius,close);
  k.endJoint();
  drawSideline(k,play.t,scale,play.ball);
  k.resetOrigin();
}
