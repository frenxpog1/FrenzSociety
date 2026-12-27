// A pocket-sized grass pitch behind the houses. All coordinates are local to
// the parcel. The net is the only moving part and shares the ball's clock.
import { plantVerge } from "./verge.js";
import { landmark } from "./districts.js";
import { range, skin } from "./bake.js";
import { radius, mix, net } from "./football-motion.js";

const sides = [-1,1], chalk="#e1dcc5", goal="#e8e3ce", cord="#c6c6b5", iron="#344b47";
const pi = Math.PI, turf = 1.45;
const rand = i => { const n=Math.sin(i*29.37)*5837.1; return n-Math.floor(n); };

// The perimeter cords terminate on the same pegs and rail as the side net.
// Reserve a little slack in the centre. Only the strands near the impact
// (z=10, y=11) take the full load. The first and last knots never move.
const knots=range(0,9,9).map(h=>range(-8,8,16).map(j=>{
  const u=h/9, bow=1-(j/8)**2, z=j*2;
  const x=70-5*u+1.16*bow*Math.sin(pi*u);
  const y=.24+17.76*u-.35*bow*u;
  const give=Math.exp(-((z-10)**2+(y-11)**2)/29)*Math.min(1,(8-Math.abs(j))/2,h/2,(9-h)/2);
  return {x,y,z,give,range:Math.hypot(z-10,y-11)};
}));
export function backNet(k,s,pull,detail,ball,time=0) {
  // Close to goal, the ball itself supplies the outward force. An unbounded
  // spring would move before impact, then cut through the ball on recoil.
  const contact=ball && s*ball.x+radius>65;
  const thickness=detail?.099:.14;
  // A tug propagates out from the pocket before the outer knots spring
  // back. Solve each shared knot once, with the perimeter laced to the rails.
  const displaced=knots.map(row=>row.map(p=>{
    if(!p.give) return [s*p.x,p.y,p.z];
    const dt=time-net+.034-p.range/83;
    const wave=dt>0 && dt<1.2 ? Math.sin(dt*29)*Math.exp(-6.2*dt)*Math.sqrt(p.give) : 0;
    const y=p.y+.26*wave*(11-p.y), z=p.z+.26*wave*(10-p.z);
    if(!contact) return [s*(p.x+pull*p.give+wave),y,z];
    const free=p.x+Math.min(0,pull)*p.give;
    const d2=(ball.y-y)**2+(ball.z-z)**2;
    // Fit a shallow cup around the ball. One squared half-cell of allowance
    // keeps the straight cord between adjacent knots outside the leather.
    const cup=s*ball.x+radius+thickness*.72+.22*(1.06-d2);
    return [s*Math.max(cup,free+wave),y,z];
  }));
  const strand=(a,b)=>k.beam(...a,...b,thickness,cord);
  // At town scale omit alternate cords, keeping knots on those that remain
  // so even the distant view shows the impact.
  for(let h=0;h<=9;h++) for(let j=0;j<=16;j++) {
    const a=displaced[h][j];
    if(h<9 && j>0 && j<16 && (detail||j%2)) strand(a,displaced[h+1][j]);
    if(j<16 && h>0 && (detail||h%2)) strand(a,displaced[h][j+1]);
  }
}

function goalFrame(k,s) {
  const x=60*s;
  for(const j of sides) {
    const z=j*16;
    k.cylinder(x,9,z,.52,.52,18,goal);
    k.cylinder(x,1.16,z,.55,.55,2.24,"#a55438");
    k.cylinder(x,.27,z,.67,.67,.54,iron);
    k.cylinder(x,17.56,z,.57,.57,.61,"#cecabb");
    k.beam(x,18,z,65*s,18,z,.45,goal);
    k.beam(x,.24,z,70*s,.24,z,.49,iron);
    k.beam(70*s,.24,z,65*s,18,z,.48,goal);
    k.beam(x,15,z,63*s,18,z,.43,iron);
    // Three low hoop anchors and a worn band around each brace.
    for(const d of [3,7,9.6]) k.box(x+d*s,.27,z,.27,.59,.76,"#827867");
    for(const y of [5,11,15]) k.cylinder(x,y,z,.55,.55,.16,"#c0bda7",8);
    for(let i=1;i<9;i++) {
      const {y,x:end}=knots[i][0];
      k.beam(x,y,z,end*s,y,z,.093,cord);
    }
    for(let i=1;i<=4;i++) k.beam((60+i*2)*s,.24,z,(60+i)*s,18,z,.093,cord);
    k.shade(65*s,z,7,1.1,.36,.13);
  }
  k.cylinder(x,18,0,.53,.53,33.06,goal,12,0,pi/2);
  k.beam(s*70,.24,16,s*70,.24,-16,.49,iron);
  k.shade(s*70,0,.95,20,.32,.1);
  for(const n of [-12,-4,4,12]) k.box(70*s,.27,n,.76,.59,.26,"#827867");
  // The canopy hangs from the crossbar to the top row of knots.
  for(const {x:end,y,z} of knots[9]) k.beam(x,18,z,end*s,y,z,.103,cord);
  for(let i=1;i<5;i++) for(let j=0;j<16;j++) {
    const a=knots[9][j], b=knots[9][j+1];
    k.beam(x+s*i,mix(18,a.y,i/5),a.z,x+s*i,mix(18,b.y,i/5),b.z,.095,cord);
  }
  if(s<0) backNet(k,s,0,true);
}

// Torn grass follows the keeper's lateral push-off. Narrow cuts and loose
// ends break up the worn patch without stamping circular puddles on the lawn.
const scuff=skin([
  [[-.37,0,-.44],[-.08,0,-.14],[.31,0,-.47]],
  [[-.52,0,-.21],[.09,0,-.07],[.33,0,-.19]],
  [[-.29,0,.05],[0,0,.02],[.51,0,.12]],
  [[-.43,0,.4],[-.04,0,.25],[.19,0,.49]],
],{flip:true});
const tuft=skin([
  [[-.34,.04,-.03],[-.15,0,-.08],[0,0,0],[.11,0,.04],[.28,0,.09]],
  [[-.59,.65,-.15],[-.18,.22,.05],[-.22,1,.27],[.08,.15,-.04],[.69,.8,.13]],
]);
// The old grass banks feather out into the verge instead of leaving a
// vertical step between the footpath and the pitch. Use the same grass
// surface treatment as the lawn (the shader keys off instance scale).
const bank=skin(range(0,128,128).map(i=>{
  const edge=i%128, u=edge%32/16-1;
  const [a,b]=[[u,1],[1,-u],[-u,-1],[-1,u]][Math.floor(edge/32)];
  const spread=.09*rand(edge*4);
  return [[a*7.25,1.38,b*4.46],[a*7.39,1.26,b*4.55],
    [a*(7.56+spread),.71+.32*rand(edge),b*(4.61+spread)],[a*7.69,-.2,b*4.79]];
}));
// Patches left by weeks of tackles and hurried turns. The centre of each
// patch is trampled earth. Dry roots and living blades soften its edges.
function wornLane(k,x,z,width,length,angle) {
  k.joint(x,turf,z,angle);
  for(let i=0;i<72;i++) {
    const seed=i*17+x, a=rand(seed)*2*pi, r=rand(seed+3)**.61;
    const u=Math.sin(a)*width*r, v=Math.cos(a)*length*r;
    const s=.18+.87*rand(seed+1);
    const dirt=i%2?"#735737":"#85633c", root=i%3?"#86794b":"#8e8555";
    k.model(scuff,u,.012+.03*rand(seed+5),v,s,1,2.7*s,
      r<.33?dirt:r<.59?root:i%2?"#788049":"#718343",.57-rand(seed+4)*1.14);
    if(r>.4)k.model(tuft,u,-.02,v,.49*s,.33*s,.56*s,
      i%3?"#778442":"#929849",a);
  }
  k.endJoint();
}
function grass(k) {
  k.box(0,1.23,0,145,.3,89.2,"#627e40");
  k.model(bank,0,0,0,10,1,10,"#627e40");
  for(let j=0;j<10;j++)
    k.box((j-4.5)*12,1.385,0,12,.13,74,j%2?"#527b43":"#5c8248");
  for(const patch of [[-33,-5,2.3,5.5,.5],[-10.8,11.7,2.3,6,1.31],[-1,.3,4.8,6.2,1.2],
    [12,-12.3,2.4,4.9,-1],[27.8,-1.3,2.2,4.1,1.22],[51,1.5,3.6,9.2,.16]])
    wornLane(k,...patch);
  for(let i=0;i<410;i++) {
    const a=rand(i*17-4), b=rand(i*27+4), h=.1+.24*rand(i+6);
    k.model(tuft,117*a-58.5,turf-.04,72*b-36,h*1.5,h,h,
      i%3?"#79954f":"#486c35",i*2.39);
  }
  for(const s of sides) {
    for(let i=0;i<152;i++) {
      const u=rand(57*i+s)+rand(i+249)-1, v=rand(78*i-s)*2-1;
      const wear=Math.max(0,1-u*u*1.6-v*v);
      const tint=wear<.25?"#708047":wear<.55?"#81824a":i%3?"#958353":"#887944";
      k.model(scuff,s*(55+u*10),turf+.011+.025*rand(i+56),v*12+u*3,
        .48+rand(i+46)*1.24,1,(.77+2.61*rand(i*17))*(.54+wear),tint,
        s*(rand(i-1)*1.48-.74));
    }
    for(let i=0;i<86;i++) {
      const u=rand(2*i+53)*143-71, v=s*(38.7+rand(i-93)*5.9);
      const h=.3+.83*rand(i+s);
      k.model(tuft,u,1.34,v,h,h,h,i%3?"#88954a":"#50683a",rand(i+81)*3.7-1.7);
    }
  }
}

// The hoist is stitched flat to the staff. The free corners curl downwind.
const flag=skin(range(0,1,8).map(t=>{
  const ripple=.46*Math.sin(2*pi*t);
  return [[4.6*t,2.62-.61*t*t,ripple],[4.4*t,-.57*t*t,ripple-.49*t]];
}));
const pennant=skin([
  [[-1.83,0,0],[0,0,0],[1.83,0,0]],
  [[-.92,-1.6,-.21],[.1,-1.6,.11],[1.03,-1.6,-.08]],
  [[.17,-3.27,.4],[.19,-3.27,.41],[.21,-3.27,.42]],
],{flip:true});
function markings(k){
  const stripe=(a,b,c,d,w=.55)=>k.box((a+c)/2,1.495,(b+d)/2,w,.054,Math.hypot(c-a,d-b)+.12,chalk,Math.atan2(c-a,d-b));
  function arc(u,v,r,a,b,n) {
    const at=i=>[u+Math.cos(mix(a,b,i/n))*r,v+Math.sin(mix(a,b,i/n))*r];
    for(let j=0;j<n;j++) stripe(...at(j),...at(j+1));
  }
  const dot = u=> k.cylinder(u,1.51,0,.84,.84,.08,chalk);
  stripe(0,-37,0,37); arc(0,0,12,0,2*pi,48); dot(0);
  for(const s of sides) {
    stripe(-60,s*37,60,s*37); stripe(s*60,-37,s*60,37);
    dot(s*42);
    const offset = s<0?0:pi;
    arc(42*s,0,11,offset-Math.acos(4/11),offset+Math.acos(4/11),18);
    for(const [dx,dz] of [[22,27],[9,20]]) {
      const a=(60-dx)*s;
      stripe(a,-dz,a,dz);
      for(const j of sides) stripe(a,j*dz,s*60,j*dz);
    }
    for(const j of sides) {
      const a=s*60,b=j*37;
      arc(a,b,3,offset,offset+s*j*pi/2,6);
      k.cylinder(a,7.2,b,.18,.22,11.7,chalk,8);
      k.cylinder(a,1.84,b,.29,.29,.86,iron,8);
      k.model(flag,a,10.21,b,1,1,1,s*j>0?"#cd5432":"#edac33",.1+.25*s*j);
    }
  }
}

const towel=skin(range(-2.4,2.4,12).map(u=>{
  const fold=.105*Math.sin(3*u), h=4.82+fold;
  return [[u,h,-43.3],[u,h,-39.6],[u,4.62+fold,-39.23],
    [u,3.9,-39.11+fold],[u,1.76+u*.21,-39+2*fold]];
}));

export function footballPitch(k,x,z) {
  landmark(k,"showFootball","Anka’s football pitch",x,z,154,96,24);
  k.at(x,0,z);
  grass(k);
  markings(k);
  k.at(x,turf,z);
  for(const s of sides) goalFrame(k,s);
  // Repurposed hardwood boards, a damp towel and the team's shared cooler.
  k.shade(-2,-42,25,6,.36,.1);
  for(const s of sides) {
    k.box(s*14,3.66,-42,1.22,.68,5,iron);
    for(const d of sides) k.beam(s*14,3.66,-42+d*1.55,s*14,.03,-42+d*2,.68,iron);
    k.beam(s*14,1.3,-40.2,s*11,3.76,-40.2,.5,iron);
    k.box(0,4.27,-42+s*1.35,38,.76,2.48,s>0?"#915938":"#9c5f33");
    k.box(s*10,5.4,-45.9,1.4,10.8,1.4,iron);
    for(let i=0;i<2;i++) k.box(s*14,4.72,-43+i*2,.36,.2,.36,"#c09965");
  }
  k.box(0,9,-45,26,5,.6,"#174b4d");
  if(typeof document!=="undefined") k.sign(x,9+turf,z-44.61,25,4.8,"LIGA SA PUROK","#174b4d","#ffe4a3");
  k.model(towel,-8,0,0,1,1,1,"#dbb456");
  k.shade(23,-41.7,4,4,.36,.1);
  k.cylinder(23,3.35,-41.7,2.83,2.83,6.7,"#bf6137");
  for(const h of [.33,5.93]) k.cylinder(23,h,-41.7,2.93,2.93,.39,"#9c4d31");
  k.cylinder(23,6.9,-41.7,3.1,3.1,.86,chalk);
  k.cylinder(23,2.1,-38.64,.48,.48,1.17,iron,8,0,pi/2);
  k.cylinder(23,1.9,-38.08,.31,.31,.88,chalk,8);
  k.box(23,2.68,-38.14,.75,.18,.72,"#973830");
  for (const [u,v,h] of [[12,-41.25,3.2],[14.5,-42.63,2.85]]) {
    k.cylinder(u,4.65+h/2,v,.79,.79,h,"#69988d");
    k.cylinder(u,4.65+h,v,.48,.48,.61,chalk);
    k.cylinder(u,6.03,v,.83,.83,.9,"#c2cbb4");
  }
  k.at(x,turf-.83,z);
  plantVerge(k, [[-59,12],[-54,7],[-27,8],[-22,5],[28,8],[35,14],[40,7],[58,12],[64,6]]);
  k.at(x,turf,z);
  // Reused fiesta pennants on a line tied around the light masts.
  const wire=u=>[u,23+4.2*(u/46)**2,-44.9];
  for(let j=0;j<18;j++) {
    const u=-46+92*j/18, v=-46+92*(j+1)/18, [a,b,c]=wire((u+v)/2);
    k.beam(...wire(u),...wire(v),.17,iron);
    const tint=["#ba5934","#dfaa43","#1e6767","#e8d39c"][j%4];
    k.model(pennant,a,b,c,1,.94+.095*rand(j),1,tint,.04,.27*Math.cos(j),.18*a/46);
  }
  // Two angled banks of lights clear the field of view.
  for (const s of sides) {
    k.shade(46*s,-45,2,2,.32,.1);
    k.cylinder(46*s,16,-45,.51,.8,32,iron,8);
    k.box(46*s,31,-45,9.4,5.8,1.1,iron,0,.35);
    for(const j of sides) for(const i of [-1,0,1])
      k.glass(46*s+i*2.9,30.7+j*1.24,-44.12+j*.44,2.53,2,.17,i===0 && j===1?"#fff0ba":"#ffecb5");
    k.poolOfLight(41*s,-9,76,80,.14,"#ffe1a1");
  }
  k.resetOrigin();
}
