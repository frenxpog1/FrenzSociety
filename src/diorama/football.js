// The replay and the live pitch share the same five skeletons and ball.
import * as form from "./anatomy.js";
import { elbowPoint } from "./motion.js";
import { jersey, footballFace, squad } from "./football-kit.js";
import { backNet } from "./football-pitch.js";
import { footballMotion, footballDuration, tracks, touches, strike, net, pass, trap, takeoff, landing, radius, mix, ease, peak, unit } from "./football-motion.js";
import { matchBall } from "./football-ball.js";
export { footballPitch } from "./football-pitch.js";
export { footballMotion, footballView, footballDuration, footballLine } from "./football-motion.js";

const sides=[-1,1], turf=1.45, chalk="#f5ebd6", pi=Math.PI;
const between=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const sizes=[.946,1.032,.98,1,1.025];
const stride=[.524,.596,.57,.622,.55];
const offsets=[.421,.18,.26,.41,.16];

// Take a world-space footprint at mid-stance. Interpolate to the next one
// only while the foot is in the air. This also works for defensive shuffles
// where the player faces across (or against) the direction of travel.
function step(id,side,t,a,scale,stance) {
  const period=stride[id], path=tracks[id], offset=offsets[id]+(side<0?.5*period:0);
  const last=offset+period*Math.floor((t-offset)/period+.19);
  const u=(t-last)/period, swing=unit((u-.19)/.62);
  function plant(time) {
    const mark=path(time);
    const x=mark.x+Math.cos(mark.yaw)*side*stance*scale;
    const z=mark.z-Math.sin(mark.yaw)*side*stance*scale;
    return [(x-a.x)/scale,(z-a.z)/scale,mark.yaw-a.yaw];
  }
  const from=plant(last), to=plant(last+period);
  const [x,z,angle]=between(from,to,ease(swing,0,1));
  const moving=unit(Math.hypot(to[0]-from[0],to[1]-from[1])/6);
  const arc=Math.sin(pi*swing), pitch=moving*(.54*peak(swing,0,.27,.81)-.125*peak(swing,.62,.92,1));
  const lift=moving*(1.84*arc*arc+.32*arc)+Math.max(1.96*pitch,-.8*pitch);
  const c=Math.cos(a.yaw), s=Math.sin(a.yaw);
  const step=[c*x-s*z,lift,s*x+c*z,pitch,angle+side*.082];
  return between([side*stance,0,side*.18,0,side*.082],step,ease(t,0,.24)-ease(t,footballDuration-.51,footballDuration));
}

// Leave the last footprint on the turf while the hips pass over it. Pull
// the heels up during the turn, then spread both feet for the landing.
function jumpFoot(foot,a,side,t,scale) {
  const plant=tracks[0](takeoff);
  const behind=(plant.z-a.z)/scale, across=(plant.x-a.x)/scale;
  const c=Math.cos(a.yaw), s=Math.sin(a.yaw);
  const last=[side*1.27+c*across-s*behind,0,s*across+c*behind,0,plant.yaw-a.yaw];
  const heels=[side*1.47,(side>0?2.53:1.75)*a.tuck,(-2.79+side*.81)*a.tuck,.67*a.tuck,.07*side];
  const air=between(last,heels,ease(t,takeoff,6.35));
  const wide=[side*4.07,0,side*.21,0,side*.32];
  return between(foot,between(air,wide,ease(t,6.49,landing)),a.pose);
}

// Sweep past the chest, touch hands overhead, then whip them out past
// the shoulders. The wrists finish low and a little behind the hips.
function siuuuHands(grip,s,t) {
  let hand=[s*4.3,1.41,-3.79];
  hand=between(hand,[s*3.02,5.45,5.86],ease(t,6.04,6.23));
  hand=between(hand,[s*.62,11.39,1.39+s*.28],ease(t,6.23,6.45));
  hand=between(hand,[s*8.39,6.89,.73],ease(t,6.56,6.74));
  hand=between(hand,[s*5.49,.69,-2.46],ease(t,6.74,6.92));
  hand=between(hand,[s*5.96,.42,-1.55],ease(t,6.94,7.36));
  return between(grip,hand,ease(t,5.74,6.02)-ease(t,8.04,8.52));
}

// A touch is timed at the end of the forward swing. Finish through the ball
// on the drive, but land the foot behind the ball after the short touches.
function playBall(foot,m,id,side,scale) {
  const keeper=id===1, a=keeper?m.keeper:m.anka, {t,ball}=m;
  const shoot=keeper?pass:strike, kick=keeper?-1:1;
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw),x=(ball.x-a.x)/scale,z=(ball.z-a.z)/scale;
  const across=c*x-s*z, ahead=s*x+c*z;
  const load=peak(t,shoot-.35,shoot-.115,shoot);
  const through=peak(t,shoot,shoot+.126,shoot+.47);
  if(side===kick) {
    const tap=keeper?0:touches.slice(1,-1).reduce((v,p)=>v+peak(t,p.t-.145,p.t,p.t+.116),0);
    const trapBall=keeper?0:peak(t,trap-.21,trap,trap+.46);
    const contact=ease(t,shoot-.076,shoot)-ease(t,shoot,shoot+.086);
    const toe=[across,.54,ahead-3.09,.086,0];
    foot=between(foot,toe,tap+trapBall);
    foot=between(foot,[side*1.47,3.9,-5.1,.91,side*.13],load);
    // The instep reaches the surface at impact. Use the launch position
    // after release so the boot cannot be dragged along in the ball's wake.
    const hit=keeper?[-.4,.51,1.02,.16,0]:[1.93,.55,1.87,.12,0];
    foot=between(foot,hit,contact);
    foot=between(foot,[side*.81,3.89,6.25,-.24,-side*.22],through);
  } else {
    const planted=ease(t,shoot-.23,shoot-.09)-ease(t,shoot+.082,shoot+.25);
    const mark=tracks[id](shoot);
    const dx=(mark.x-a.x)/scale, dz=(mark.z-a.z)/scale, turn=mark.yaw-a.yaw;
    const l=side*1.24, f=keeper?1.44:1.94;
    foot=between(foot,[c*dx-s*dz+l*Math.cos(turn)+f*Math.sin(turn),0,
      s*dx+c*dz+f*Math.cos(turn)-l*Math.sin(turn),0,turn+.03*side],planted);
  }
  // Keep the laces and toe clear throughout a cut, even on the frames
  // between two authored contacts. A flexed ankle changes which part of
  // the curved shoe reaches the leather first.
  if(ahead>0 && ahead-foot[2]<4 && Math.abs(across-foot[0])<3.7) {
    const verts=form.shoe.attributes.position;
    const R=radius/scale, up=ball.y/scale, [fx,fy,,pitch,yaw]=foot;
    const cp=Math.cos(pitch), sp=Math.sin(pitch), cy=Math.cos(yaw), sy=Math.sin(yaw);
    for(let i=0;i<verts.count;i++) {
      const vx=verts.getX(i), vy=verts.getY(i)-.79, vz=verts.getZ(i);
      const forward=vy*sp+vz*cp;
      const dx=across-(fx+vx*cy+forward*sy), dy=up-(fy+.79+vy*cp-vz*sp);
      const reach=R*R-dx*dx-dy*dy;
      if(reach>0)foot[2]=Math.min(foot[2],ahead+vx*sy-forward*cy-Math.sqrt(reach));
    }
  }
  return foot;
}

function leg(k,p,side,waist,foot,close) {
  const [x,lift,z,pitch,yaw]=foot;
  const hip=[side,0,0],ankle=[x,.79+lift-waist,z];
  const dx=x-side, rise=-ankle[1], span=Math.hypot(dx,rise)||.01, d=Math.hypot(span,z);
  const bend=Math.sqrt(Math.max(0,4.36**2-d*d/4))/d;
  const knee=[side+dx/2-z*bend*dx/span,-rise/2+z*bend*rise/span,z/2+span*bend];
  k.limb(form.thigh,hip,knee,.92,p.skin);
  k.limb(form.thigh,hip,between(hip,knee,.68),1.1,p.shorts);
  k.limb(form.calf,knee,ankle,.82,p.socks||p.trim);
  if(close){
    k.limb(form.calf,knee,between(knee,ankle,.15),.9,p.skin);
    k.limb(form.cuff,between(knee,ankle,.16),between(knee,ankle,.24),1.28,p.stripe||p.shirt);
    k.limb(form.cuff,between(hip,knee,.61),between(hip,knee,.68),1.55,p.stripe||p.trim);
  }
  k.joint(...ankle,yaw,pitch);
  k.model(form.shoe,0,-.79,0,1,1,1,p.boots);
  if(close){
    k.model(form.shoe,0,-.79,0,1.018,.153,1.015,"#333439");
    // Two rows of moulded studs. The tips bury into soft ground when
    // planted and show against the sole on the trailing foot.
    for(const s of sides) for(const z of [-.36,.07,.89,1.34,1.62]) {
      const r=z>1.4?.28:.39;
      k.cylinder(s*r,-.835,z,.115,.072,.152,z<.5?"#a59972":"#c8b88c",6);
    }
    for(const j of [-1,0,1]) k.beam(-.33,-.058+j*.053,.81-.22*j,.33,-.058+j*.053,.81-.22*j,.082,chalk);
    for(const j of sides) k.beam(.68*j,-.41,.12,.55*j,-.29,1.32,.137,p.socks||chalk);
  }
  k.endJoint();
}

// Bring the feet under the body in pitch space, then convert back to the
// rolled hip frame. One knee tucks under the shirt, the other boot takes
// the weight before the first step toward the ball.
function recoverFoot(foot,side,t,roll,height,waist,grounded,a,scale) {
  const tuck=ease(t,6.88,8.06), stepUp=ease(t,side===1?8.31:8.73,8.89);
  const c=Math.cos(roll), s=Math.sin(roll);
  const trail=side===1, swing=Math.sin(pi*tuck);
  // The lead boot already occupies the first footprint of the walk.
  const plant=trail?[1.5,1.35,-4.56,1.18,0]:step(1,side,8.82,a,scale,1.16+.78*.44);
  const x=mix(-6.54,plant[0],tuck), z=mix(trail?1.36:-1.41,plant[2],trail?tuck**2.25:tuck);
  const y=mix(trail?1.03:2.47,plant[1]+.79,tuck)+swing*(trail?.27*(2*tuck-1):1.1);
  const pitch=trail?mix(.19,1.18,tuck):.24*(1-tuck);
  const folded=[c*x+s*(y-height),waist-.79-s*x+c*(y-height),z,pitch,plant[4]*tuck];
  if(t<8.06) return between(foot,folded,grounded);
  foot[1]+=waist-height;
  const result=between(folded,foot,stepUp);
  if(trail) result[1]+=1.08*Math.sin(pi*stepUp);
  return result;
}

// Lock the bottom glove into the grass as the torso turns upright. Solve
// from the fingertips, including the extra length of the padded glove.
function supportArm(shoulder,elbow,grip,pose) {
  const {height,roll,tilt,support}=pose;
  const upper=3.22, forearm=4.49;
  const c=Math.cos(roll),s=Math.sin(roll);
  // As the glove rotates from its side onto its fingers, the point on its
  // centre line changes height while the contact patch stays on the grass.
  const y=.09-.35*s+.19*peak(pose.t,6.98,7.32,7.66)-height;
  const x=4.1*c+y*s, v=y*c-4.1*s;
  const plant=[x,v*Math.cos(tilt)+5.7*Math.sin(tilt),5.7*Math.cos(tilt)-v*Math.sin(tilt)];
  const tip=between(between(elbow,grip,forearm/upper),plant,support);
  const delta=tip.map((n,i)=>n-shoulder[i]), d=Math.hypot(...delta);
  const dir=delta.map(n=>n/d);
  // Guide the elbow back around the ribs as the outstretched arm folds.
  const pole=between(elbow.map((n,i)=>n-shoulder[i]),[c+.92*s,s,-.7],support);
  const arc=Math.sin(pi*support);
  pole[0]+=s*1.65*arc;
  pole[2]-=.75*arc;
  const dot=dir.reduce((v,n,i)=>v+n*pole[i],0);
  const out=pole.map((n,i)=>n-dot*dir[i]);
  const along=(d*d+upper**2-forearm**2)/(2*d);
  const bend=Math.sqrt(Math.max(0,upper**2-along**2))/Math.hypot(...out);
  elbow=shoulder.map((n,i)=>n+along*dir[i]+bend*out[i]);
  return {elbow,grip:between(elbow,tip,upper/forearm)};
}

function arms(k,p,id,pose,close) {
  const {travel,swing,spread,dive,slide,cheer,reach,brace,t}=pose;
  for(const s of sides){
    const shoulder=[s*2.46,5.52,0];
    const pump=-s*swing;
    let grip=[s*(3.26+.27*travel+.82*brace),-.43+travel*(2.46+1.4*pump)+1.14*brace,
      .68+(1.31+3.23*pump)*travel+2.25*brace];
    grip=between(grip,[s*7.53,5.11+s*1.51,1.57+s*.84],spread);
    grip=between(grip,[s*7.21,7.36+s*1.67+.34*Math.sin(t*6+s),2.21],cheer);
    if(id===0 && t>5.74 && t<8.52) grip=siuuuHands(grip,s,t);
    if(id===2 && s<0) {
      const call=ease(t,1.24,1.51)-ease(t,1.94,2.19)+ease(t,2.37,2.64)-ease(t,3.28,3.64);
      grip=between(grip,[-1.46,7.87,1.64],call);
    }
    if(id===4) {
      // The last defender pulls up with both hands on his hips.
      grip=between(grip,[s*2.48,.89,.98],ease(t,5.32,5.94)-ease(t,8.42,9.27));
    }
    grip=between(grip,s>0?[3.85,.55,-.72]:[-5.84,8.52,1.62],slide);
    if(id===1) {
      // Sweep the lower glove out first. Only raise the trailing arm
      // overhead once the keeper is almost horizontal.
      const sweep=s>0?[4.11,1.81,3.4]:[-2.67,3.75,4.24];
      const stretch=between(sweep,[s*1.97,11.31+s*.18,1.91-s*.51],ease(t,4.693,4.851));
      grip=between(grip,stretch,reach);
      grip=between(grip,[s*1.78,6.56+s*1.09,4.57],dive*(1-reach));
    }
    let elbow=elbowPoint(shoulder,grip,s);
    if(id===1 && s>0 && pose.support) {
      ({elbow,grip}=supportArm(shoulder,elbow,grip,pose));
    }
    k.limb(form.upperArm,shoulder,elbow,1,p.skin);
    k.limb(form.sleeve,shoulder,between(shoulder,elbow,.69),1.08,p.shirt);
    if(close) k.limb(form.cuff,between(shoulder,elbow,.67),between(shoulder,elbow,.755),1.44,p.stripe||p.trim);
    if(id===0 && s===1) k.limb(form.cuff,between(shoulder,elbow,.36),between(shoulder,elbow,.61),1.79,p.trim);
    const wrist=between(elbow,grip,.82);
    k.limb(form.wrist,elbow,wrist,1,id===1?p.shirt:p.skin);
    k.limb(form.hand,wrist,between(elbow,grip,id===1?1.29:1.15),id===1?1.52:1.05,id===1?chalk:p.skin);
    if(id===1 || (id===0&&s===-1)) k.limb(form.cuff,between(elbow,grip,.68),wrist,1.17,chalk);
  }
}

function player(k,m,id,close) {
  const p=squad[id], a=[m.anka,m.keeper,...m.defenders][id], {t}=m;
  const scale=sizes[id], before=tracks[id](t-.068), after=tracks[id](t+.068);
  const speed=Math.hypot(after.x-before.x,after.z-before.z)/.136;
  const phase=2*pi*(t-offsets[id])/stride[id];
  const dive=a.dive||0, set=a.set||0, feint=id===0?m.check:0;
  const slide=id===3?ease(t,1.72,2.13)-ease(t,2.94,3.96):0;
  const jab=id===2?peak(t,.91,1.14,1.48):id===4?peak(t,3.41,3.65,4.08):0;
  const brace=id===1?.44+.56*set:id>1?1-ease(t,[0,0,1.36,2,3.83][id],[0,0,1.85,2.5,4.35][id])+ease(t,14.27,footballDuration):0;
  const cheer=id===0?ease(t,5.1,5.58)-ease(t,5.71,6.04):0;
  const {jump=0,gather=0,tuck=0,bend=0,stance=0,pose=0}=a;
  const load=id<2?peak(t,(id?pass:strike)-.37,(id?pass:strike)-.12,(id?pass:strike)+.02):0;
  const follow=id<2?peak(t,(id?pass:strike)-.06,(id?pass:strike)+.15,(id?pass:strike)+.56):0;
  const reach=id===1?ease(t,4.535,4.67)-ease(t,5.13,5.78):0;
  const travel=unit(speed/20)*(1-dive)*(1-slide)*(1-.72*jab)*(1-pose);
  const swing=Math.cos(phase-1.31);
  const spread=unit(.48*Math.abs(feint)+load+.79*follow+.438*jab);
  const breath=Math.sin(2*pi*t*(id+3)/footballDuration+id*2);
  const waist=9.03-.68*travel-.53*travel*Math.cos(phase)**2-.45*Math.abs(feint)
    -.78*load-.84*brace-.89*set-1.46*jab+.057*breath-1.78*gather-1.46*bend-.27*stance;
  const roll=-1.39*dive;
  const grounded=a.grounded||0;
  const support=id===1?ease(t,5.01,5.28)-ease(t,8.03,8.42):0;
  const flight=mix(waist,1.69,slide)*Math.cos(roll)-3.22*Math.sin(roll)+1.97*peak(t,4.6,4.81,5.22)*(id===1);
  const height=mix(flight,2.27+2.93*ease(t,6.98,7.86),grounded);
  k.joint(a.x,0,a.z,a.yaw,0,0,scale,scale,scale);
  k.shade(0,0,6.6+10*dive+jump*.4,5+6*slide+jump*.35,.37-jump*.039,.18);
  k.joint(0,height+jump,0,0,0,roll);
  k.model(form.hips,0,0,0,1,1,1,p.shorts);
  for(const side of sides) {
    let foot=step(id,side,t,a,scale,1.16+.78*brace);
    if(id<2)foot=playBall(foot,m,id,side,scale);
    if(pose)foot=jumpFoot(foot,a,side,t,scale);
    if(jab) foot=between(foot,side===1?[3.6,.17,4.28,-.14,.31]:[-2.64,0,-1.95,0,-.59],jab);
    if(slide) {
      foot=between(foot,side===1?[1.96,.27,8.13,-.93,.06]:[-2.68,.31,3.97,-.58,-.72],slide);
      // As the toes rise the heel pivots against the grass. The sole
      // extends .72 behind the ankle and .79 below its rotation centre.
      const pitch=foot[3];
      foot[1]=Math.max(foot[1],.79*(Math.cos(pitch)-1)-.72*Math.sin(pitch));
    }
    if(dive) foot=between(foot,[side*1.25,2+side*.69,side*1.53,.43,.07],dive);
    if(grounded) foot=recoverFoot(foot,side,t,roll,height,waist,grounded,a,scale);
    leg(k,p,side,mix(waist,1.69,slide),foot,close);
  }
  const twist=.17*travel*swing-.39*load+.43*follow+.35*jab-.28*slide+.23*gather-.43*tuck;
  // The lunge carries the outside shoulder forward. Nico's hip hits the
  // ground first, then the chest turns away and rebounds on the forearm.
  const recoil=id===3?peak(t,2.03,2.27,2.72):0;
  const cut=id===0?peak(t,1.82,2.1,2.42):0;
  const tilt=.079+.217*travel+.22*load-.13*follow+.237*brace+.19*jab-.53*slide-.19*recoil+.12*cut
    -.11*cheer-.16*reach+.025*breath+grounded*(.11+.86*(1-dive))
    +.45*gather-.17*tuck+.31*bend-.179*stance;
  const bank=-.29*feint-.41*jab+.22*follow-.22*slide-.07*travel*swing-.16*recoil+.12*cut;
  k.joint(0,0,0,twist,tilt,bank);
  jersey(k,p,close);
  // Lead the cut with a glance, then look towards the next threat. A beaten
  // defender follows the shot and drops his head a beat after the net moves.
  const target=Math.atan2(m.ball.x-a.x,m.ball.z-a.z)-a.yaw;
  const look=id===0?(after.yaw-before.yaw)*.58-.17*cheer+.13*stance:
    .74*Math.tanh(1.8*Math.sin(target));
  const disappointment=id>0?peak(t,5.11+id*.12,5.89+id*.18,7.7+id*.09):0;
  const down=id===0?.31-.25*ease(t,4.1,4.52)+.25*ease(t,13.51,15.45)-.15*cheer-.19*stance+.29*bend:
    .14+.35*disappointment-.22*peak(t,4.56,4.94,5.42)+.34*grounded*(1-dive);
  // On his side a lateral glance would turn the keeper into the turf.
  // Lift his chin to follow the rebound, then lower it as he pushes up.
  const glance=grounded*dive, rebound=peak(t,5.27,6.42,7.21);
  k.joint(0,8.57,.17,mix(look,-.13-.21*rebound,glance)-.81*twist,
    mix(down,-.04-.54*rebound,glance)-.75*tilt,-.38*bank);
  const mood=stance>.43?"excited":cheer>.42||pose>.32?"happy":disappointment>.33?"sad":null;
  footballFace(k,p,t,close,mood,m.line?.speaker===p.name);
  k.endJoint();
  arms(k,p,id,{travel,swing,spread,dive,slide,cheer,reach,brace,t,support,height,roll,tilt},close);
  k.endJoint();k.endJoint();k.endJoint();
}

// A narrow spray of earth follows the boot. Each divot has its own
// launch speed and ballistic arc in the same 9 cm units as the ball.
function scuff(k,t,at,x,z,dir) {
  if(t<at||t>at+.54)return;
  for(let i=0;i<19;i++){
    const dt=t-at-.005*i, flight=.23+.18*Math.sin(2.7*i)**2;
    if(dt<=0||dt>=flight)continue;
    const dx=x+dir*dt*(8+i*.71), dz=z+Math.sin(11*i)*10*dt;
    const y=54.5*dt*(flight-dt), roll=i+19*dt;
    const size=.066+.061*Math.cos(1.23*i)**2;
    if(i%3!==1)k.model(form.detail,dx,y,dz,size*1.8,size,size*1.13,i%2?"#7f5b38":"#59492d",roll,.43,roll);
    if(i%3!==0)k.beam(dx,y,dz,dx+.4*Math.sin(roll),y+.38*Math.cos(roll),dz+.26,.107,i%2?"#748d3a":"#526f2d");
  }
}

export function drawFootball(k,x,z,seconds,scale=1,playing=true) {
  const close=scale>2.3;
  k.at(x,turf,z);
  if(!playing){backNet(k,1,0,close);k.resetOrigin();return;}
  const m=footballMotion(seconds), b=m.ball;
  for(let i=0;i<squad.length;i++)player(k,m,i,close);
  if(close){
    scuff(k,m.t,2.01,-14.4,12.5,-1);
    scuff(k,m.t,2.15,-9,13,1);
    scuff(k,m.t,strike-.08,27.6,-1,-1);
    scuff(k,m.t,5.11,52,6,1);
    if(m.t>=landing && m.t<landing+.54) {
      const plant=tracks[0](landing);
      for(const s of sides) scuff(k,m.t,landing,plant.x+3.45*s,plant.z+.65*s,s);
    }
  }
  k.shade(b.x,b.z,2.31+b.y*.13,2.12+b.y*.11,.47-.023*b.y,.16);
  const spin=unit((m.t-strike)/(net-strike))-ease(m.t,net,net+1.65);
  k.joint(b.x,b.y,b.z,spin*3.54,(b.z+5.19)/radius,-(b.x+44.83)/radius+spin*14);
  if(close)k.model(matchBall,0,0,0,radius,radius,radius,"#ffffff");
  else k.ball(0,0,0,radius,radius,radius,chalk);
  k.endJoint();
  backNet(k,1,m.pull,close,m.ball,m.t);
  k.resetOrigin();
}
