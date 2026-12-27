// Banwa's schoolyard. The slab is the players' floor. Rims, upholstery,
// painted lines and the hanging ropes share one set of court coordinates.
import { plantVerge } from "./verge.js";
import { landmark } from "./districts.js";
import { skin, range } from "./bake.js";
import { block, casing, cushion } from "./furnishings.js";
import { TorusGeometry, SphereGeometry } from "../vendor/three.module.min.js";

export const rim = { x:40, z:-5, height:30.5, radius:2.64 }, slab=1.41;
export const leather = new SphereGeometry(1,22,16);
const rust="#974932", cream="#e7debd", paint="#ece4ce", iron="#344342", steel="#8b8e82",
  coal="#182925", pad="#225658", oak="#995d37", clay="#b36447", ochre="#e6ad4c", hoop="#e9571c";
const sides=[-1,1], pi=Math.PI, tau=2*pi;
const ring=new TorusGeometry(rim.radius,.204,9,48);
const rand=i=>{const n=Math.sin(i*29.37)*5837.1;return n-Math.floor(n)};

function backstop(k) {
  const {x,z,height}=rim, y=height+slab;
  // Concrete shoe, anchor bolts and a split vinyl wrap with two webbing ties.
  k.shade(62,z,9,7,.39,slab+.01);
  k.model(block,62,2.08,z,8,1.5,8.5,"#837c6d");
  k.box(62,2.88,z,7,.31,7.55,iron);
  k.box(62,16.87,z,2.48,27.75,2.61,iron);
  k.model(casing,62,10.16,z,4.14,14.14,4.51,pad);
  for(const h of [4.5,15.76]){
    k.model(casing,62,h,z,4.34,.54,4.76,ochre);
    k.box(62.88,h,z+2.38,.77,.74,.16,steel);
    k.box(62.88,h,z+2.5,.52,.43,.12,oak);
  }
  for(const s of sides){
    k.box(60.05,10.24,z+1.62*s,.16,13.5,.13,"#477775");
    for(const v of sides){
      k.cylinder(62+2.84*s,3.26,z+v*3,.37,.37,.48,steel,6);
      k.cylinder(62+2.84*s,3.56,z+v*3,.19,.19,.25,rust,8);
    }
    // Welded triangulation behind a repainted board. The fork widens at
    // the top and bottom bolts. Lateral bracing leaves a clear view through.
    const rear=z+s*1.1, edge=z+s*6.42;
    k.beam(62,17.73,rear,45.17,y-.53,edge,.91,iron);
    k.beam(62,29.97,rear,45.17,y+7.17,edge,.89,iron);
    k.beam(54.74,23.7,z+s*3.4,54.74,33.9,z+s*3.4,.51,rust);
    k.beam(45.16,y-.97,edge,45.16,y+7.75,edge,.72,iron);
    k.beam(45.13,y-.67,edge,45.13,y+7.29,z,.58,iron);
  }
  k.box(62,30.7,z,2.64,.48,2.82,rust);
  k.box(44.59,y+3.45,z,.94,12.47,20.7,iron);
  k.box(44.03,y+3.45,z,.27,11.83,20.08,"#ab996f");
  for(let i=0;i<5;i++)
    k.box(43.86,y-1.24+2.35*i,z,.18,2.318,20.01,[cream,"#e2d7b5","#e4dab7",cream,"#dbd2b1"][i]);
  // Faded double border, target square, washers and two areas of flaked paint.
  for(const s of sides) {
    k.box(43.73,y+2.45,z+s*3.47,.1,5.24,.43,rust);
    k.box(43.73,y+2.45+s*2.42,z,.1,.41,7.33,rust);
    k.box(43.73,y+3.45,z+s*9.19,.1,10.72,.35,pad);
    k.box(43.73,y+3.45+s*5.2,z,.1,.36,18.7,pad);
    for(const v of sides) {
      k.cylinder(43.72,y+3.45+v*3.99,z+s*6.42,.31,.31,.2,"#aa8d64",10,0,0,pi/2);
      k.cylinder(43.58,y+3.45+v*3.99,z+s*6.42,.195,.195,.24,iron,6,0,0,pi/2);
    }
    for(let i=0;i<18;i++){
      const a=(rand(i+311)-.5)*3.3;
      k.box(43.665,y+3.45+s*4.87+a*.23,z+s*6.5+a,.04,.045+.09*rand(i),.19+rand(i+94)*.76,
        i%2?"#c7b38b":"#cfc09b",0,.25*rand(i+16));
    }
  }
  k.model(block,44.32,y-2.47,z,1.74,1.03,20.88,pad);
  k.box(43.53,y-.55,z,.36,2.05,2.46,rust);
  k.box(42.99,y-.17,z,1.01,.56,1.8,hoop);
  for(const s of sides){
    k.beam(43.51,y-1.42,z+.94*s,41.99,y-.11,z+1.72*s,.26,rust);
    k.cylinder(43.31,y-1.15,z+s*.72,.14,.14,.28,steel,6,0,0,pi/2);
  }
  k.model(ring,x,y,z,1,1,1,hoop,0,pi/2);
  for(let i=0;i<12;i++) {
    const a=tau*i/12, u=x+rim.radius*Math.cos(a),v=z+rim.radius*Math.sin(a);
    k.cylinder(u,y-.23,v,.137,.08,.39,rust,6);
  }
}

// Hand-flipped cards hang on a pair of metal hooks. The outgoing leaf turns
// up toward the camera to uncover the winning point.
const tableX=35.6, tableZ=-42.27, cardY=20.64;
function scorecard(k,t){
  const turn=Math.max(0,Math.min(1,(t-3.92)/.31));
  const angle=turn*turn*(3-2*turn)*pi/2;
  function leaf(u,one,color,rotation=0,offset=0){
    k.joint(u,cardY-slab,tableZ+offset,0,-rotation);
    k.box(0,-3.36,0,4.68,6.72,.16,"#13272b");
    const stroke=(x,y,w,h)=>k.box(x,y-3.42,.108,w,h,.073,color);
    if(one){
      stroke(.25,0,.61,4.85);
      stroke(0,-2.18,2.45,.45);
      k.beam(-.91,-2.1,.108,.18,-1.17,.108,.47,color);
    }else{
      for(const s of sides){
        stroke(s*1.36,0,.53,4.84);
        stroke(0,s*2.18,2.62,.48);
      }
    }
    k.endJoint();
  }
  leaf(tableX-9.28,true,ochre);
  leaf(tableX-4.07,true,ochre);
  if(turn<1)leaf(tableX-4.07,false,ochre,angle,.29);
  leaf(tableX+4.07,true,cream);
  leaf(tableX+9.28,false,cream);
}

export function drawNet(k,seconds,close=true){
  scorecard(k,seconds);
  // A knot on each welded lug, loose diamonds below. Load builds when the
  // leather reaches the narrow throat, then travels back up the cords.
  const {x,z,height,radius}=rim;
  const rows=close?5:2;
  let prev;
  for(let row=0;row<=rows;row++){
    const f=row/rows, age=Math.max(0,seconds-3.655-f*.075);
    const pull=Math.sin(17*age)*Math.exp(-4.95*age)*f;
    const sway=Math.sin(12*age)*Math.exp(-3.81*age)*f;
    const r=radius-1.21*Math.sin(pi*.49*f)+.79*pull;
    const points=[];
    for(let j=0;j<12;j++) {
      const a=tau*(j+.5*(row%2))/12+.088*sway;
      const u=r+.057*f*Math.sin(j*2.93);
      points.push([x+u*Math.cos(a)+.55*sway,height-.32-f*(4.57+.11*Math.sin(j*3.95))-2.12*pull,
        z+u*Math.sin(a)+.22*sway]);
    }
    if(row>0)for(let i=0;i<12;i++){
      const cord=row===1?"#d7c9a4":paint;
      k.beam(...prev[i],...points[i],.097,cord);
      k.beam(...prev[i],...points[(i+(row%2?11:1))%12],.097,cord);
    }
    prev=points;
  }
}
// Small torn-edged islands of the older coat show through at the foul line
// and the point where shoes land, rather than a uniform field of confetti.
const chip=skin([
  [[-.35,0,-.39],[-.14,0,-.26],[.27,0,-.43],[.31,0,-.12]],
  [[-.46,0,-.06],[-.07,0,-.05],[.25,0,-.01],[.55,0,-.03]],
  [[-.28,0,.45],[-.03,0,.22],[.17,0,.26],[.39,0,.42]]
],{flip:true});
const playing="#537e7b", apron="#827e72";
function surface(k) {
  k.box(0,.62,0,151,1.24,94,"#777266");
  k.box(0,1.25,0,150,.17,93,apron);
  k.box(-.5,1.331,.5,125,.056,70,pad);
  k.box(-.5,1.356,.5,113,.04,64,playing);
  k.box(32.5,1.378,-5,47,.036,35,clay);
  const stripe=(a,b,c,d,w=.58,col=paint,h=1.418)=>{
    k.box((a+c)/2,h,(b+d)/2,w,.027,Math.hypot(c-a,d-b)+.055,col,Math.atan2(c-a,d-b));
  };
  function arc(x,z,r,a,b,n,w,dash=false){
    const point=t=>[x+r*Math.cos(t),z+r*Math.sin(t)];
    for(let i=0;i<n;i++){
      if(dash&&i%4===0)continue;
      stripe(...point(a+(b-a)*i/n),...point(a+(b-a)*(i+1)/n),w);
    }
  }
  for(const u of [-57,56])stripe(u,-31.5,u,32.5);
  for(const v of [-31.5,32.5])stripe(-57,v,56,v);
  for(const s of sides){
    const v=rim.z+s*17.5;
    stripe(9,v,56,v);
    for(const a of [18.5,25.5,32.5,39.5])stripe(a,v,a,v+1.85*s);
    stripe(40,rim.z+s*9,43.3,rim.z+s*9,.5);
  }
  stripe(9,-22.5,9,12.5);
  arc(9,rim.z,12,pi/2,pi*1.5,36,.57);
  arc(9,rim.z,12,-pi/2,pi/2,36,.52,true);
  arc(40,rim.z,9,pi/2,pi*1.5,28,.5);
  // The rear wall steals one corner of the street court. Clip the arc to
  // the sideline instead of squeezing it into an ellipse around the key.
  arc(40,rim.z,50,pi-Math.asin(37.5/50),pi+Math.asin(26.5/50),54,.64);
  arc(-57,.5,12,-pi/2,pi/2,32,.62);
  // An old ochre sunrise in the half-circle, painted inside its outline.
  for(let i=-4;i<=4;i++){
    const a=i*pi/10;
    stripe(-57+5.8*Math.cos(a),.5+5.8*Math.sin(a),-57+9.95*Math.cos(a),.5+9.95*Math.sin(a),i%2?.66:1.18,"#c19c5c");
  }
  for(let i=0;i<22;i++){
    const a=pi*(i/22-.5);
    stripe(-56.63,.5,-56.63+4.68*Math.cos(a),.5+4.68*Math.sin(a),.74,"#c19c5c",1.4);
  }
  // Breaks at pour joints, a chipped repair and a few old heel pivots.
  for(const u of [-63,-35,-7,21,49,63])
    stripe(u,-34.5,u,35.5,.075,"#55655c",1.402);
  for(const [x,z,a] of [[-60,17,-.9],[51,22,-2.1],[32,34,-2.1],[-14,-33,1.3],[19,-19,-.4]]){
    let u=x,v=z;
    for(let i=0;i<12;i++){
      const n=a+.91*(rand(i+z)*2-1),d=.6+1.36*rand(i+x);
      const p=u+d*Math.cos(n),q=v+d*Math.sin(n);
      stripe(u,v,p,q,.17-i*.009,"#575d51",1.406);
      if(i===4)stripe(p,q,p+1.3,q-2,.094,"#5f685f",1.406);
      u=p;v=q;
    }
  }
  for(const [x,z,inside] of [[35,-3,true],[13,3,true],[44,6,true],[6,-7,false],[-18,6,false],[-42,-20,false]]){
    for(let i=0;i<56;i++){
      const u=rand(i+x)+rand(13*i+z)-1,v=rand(i*27+z)+rand(i*11+x)-1;
      const w=.24+rand(i*17+z)**3*2.7;
      const color=inside?["#b87557","#a15d47","#bf8565"]:["#638887","#477570","#75908a"];
      k.model(chip,x+u*(Math.abs(x-9)<7?2.7:8),1.401+.006*rand(i),z+v*6,w,1,w*(.25+.33*rand(i+32)),
        color[i%3],pi*rand(i+x));
    }
  }
  for(let i=0;i<14;i++){
    const u=rand(i+9)*46-2,v=rand(i+62)*26-18,a=rand(i)*tau;
    for(let j=0;j<5;j++) {
      const b=a+j*.24;
      stripe(u+1.8*Math.cos(b),v+1.8*Math.sin(b),u+1.8*Math.cos(b+.24),v+1.8*Math.sin(b+.24),
        .118,u>9?"#905039":"#386360",1.408);
    }
  }
  for(const s of sides){
    k.box(67.4*s,1.364,2,2.55,.1,78,"#514f45");
    for(let j=0;j<64;j++)k.box(67.4*s,1.448,-36.25+j*1.215,2.78,.14,.53,steel);
    for(let j=0;j<5;j++)stripe(63*s,-37+j*18,74*s,-37+j*18,.125,"#5f6054",1.373);
  }
}

const pennant=skin([
  [[-1.7,0,0],[0,.01,.04],[1.7,0,0]],
  [[-.97,-1.5,.24],[.1,-1.59,-.08],[.89,-1.48,.19]],
  [[.2,-3.65,.41],[.26,-3.66,.43],[.28,-3.64,.45]],
],{flip:true});
function fence(k,x,z){
  k.box(0,4.6,-44,150,7.4,2.5,"#bea680");
  k.box(0,3.07,-42.7,150,3.6,.32,pad);
  k.box(0,8.35,-44,151,.85,3.27,"#958364");
  for(let i=-3;i<=3;i++){
    const u=24*i;
    k.box(u,14,-44,1.1,26,1.14,iron);
    k.box(u,5,-44,2.73,8.6,3.26,"#c9b38f");
    k.box(u,26.8,-44,1.38,.45,1.38,rust);
    for(const h of [10.3,24.6]) k.box(u,h,-44,1.22,.41,1.33,steel);
  }
  k.box(0,25.3,-44,145,.55,.58,iron);
  for(let i=-72;i<=72;i+=2.4)for(const s of sides){
    const d=Math.min(16.3,72-s*i);
    if(d>.1)k.beam(i,9,-44,i+s*d,9+d,-44,.098,"#546458");
  }
  // The league banner is tied above the bench, to the left of the scoring rig.
  k.box(-13,22,-42.99,37.7,8.9,.51,cream);
  for(const s of sides)for(const v of sides){
    const u=-13+s*18.22,h=22+v*3.87;
    k.cylinder(u,h,-42.68,.21,.21,.16,steel,7,0,pi/2);
    k.beam(u,h,-42.65,u+s*1.23,h+.55*v,-44,.113,oak);
  }
  k.box(tableX,19.52,-43.08,25.91,13.73,.87,oak);
  k.box(tableX,19.52,-42.59,25,12.95,.16,iron);
  for(const s of sides) {
    k.box(tableX+6.67*s,23.45,-42.42,11.52,3.35,.16,s<0?ochre:"#284d70");
    for(const a of [4.07,9.28])for(const b of sides)
      k.box(tableX+a*s+1.4*b,cardY,-41.89,.24,1.19,.3,steel);
    k.box(tableX,17.4+s*.95,-42.27,.52,.54,.17,cream);
  }
  if(typeof document!=="undefined"){
    k.sign(x-13,22,z-42.69,35.21,8.26,"LIGA NG BANWA",pad,cream,0,true);
    k.sign(x+tableX-6.67,23.45,z-42.28,11.22,3.21,"PUROK",ochre,coal);
    k.sign(x+tableX+6.67,23.45,z-42.28,11.22,3.21,"DAYO","#284d70",cream);
  }
  for(const u of [-70,70]){
    k.cylinder(u,22,-42,.67,1.03,42,iron,10);
    k.box(u,42,-42,8.1,4.6,2,iron,0,.4);
    k.glass(u,41.5,-41,7.3,3.7,.35,"#fff0ba",0);
    k.halo(u,41.5,-40,20,"#ffe6b6");
    k.poolOfLight(.52*u,-6,104,97,slab+.14);
  }
  const cord=t=>[t,34.3+.0012*t*t,-42];
  for(let i=-70;i<70;i+=5){
    const [u,h,d]=cord(i+2.5);
    k.beam(...cord(i),...cord(i+5),.117,coal);
    k.model(pennant,u,h,d,1,.85+.26*rand(i),1,[clay,ochre,cream,pad][(i+70)/5%4],.11,rand(i)*.48,-.0024*u);
  }
}
const towel=skin(range(-2.08,2.08,16).map(u=>{
  const wave=.125*Math.sin(u*3.2);
  return [[u,6.61+wave,-40.3],[u,6.61+wave,-35.23],[u,6.31+wave,-34.81],
    [u,5.81,-34.73+wave],[u,2.85+.26*u,-34.35+wave*2]];
}));
function benches(k){
  for(const offset of [-42,14]){
    for(const s of sides) {
      const u=offset+s*12;
      k.box(u,5.3,-38,1.13,.78,5.64,iron);
      for(const v of sides) {
        k.beam(u,5.2,-38+v*1.76,u,1.35,-38+v*2.37,.78,iron);
        k.box(u,1.5,-38+v*2.37,1.51,.36,1.24,iron);
      }
      k.beam(u,1.56,-38+2.31,u,1.56,-38-2.31,.29,steel);
    }
    k.box(offset,3.1,-38,24,.59,.59,iron);
    for(let i=0;i<3;i++){
      const v=-39.96+i*1.96;
      k.box(offset,6.02,v,34,.7,1.85,[oak,"#b77b49","#a96d3f"][i]);
      for(const s of sides)k.cylinder(offset+s*12,6.39,v,.152,.15,.07,steel,6);
    }
    k.shade(offset,-38,22,6,.31,1.42);
  }
  k.joint(-28,0,0); k.model(towel,0,0,0,1,1,1,cream);k.endJoint();
  k.model(cushion,-55,8.36,-38,8.42,4.6,4.79,"#4a5861");
  for(const s of sides){
    k.model(block,-55+2.3*s,8.78,-38,.54,4.47,4.96,oak);
    k.beam(-55+2.3*s,10.8,-37,-55+s,11.61,-37.8,.26,oak);
  }
  k.box(-55,11.61,-37.8,2.4,.41,.43,coal);
  // Tsinelas kicked off beside the bag and a thermos at the end of the seat.
  for(const s of sides){
    k.joint(-54+1.49*s,1.56,-33.3,.45*s+.51);
    k.model(cushion,0,0,0,1.95,.48,3.68,coal);
    for(const v of sides)k.beam(0,.58,.81,v*.84,.14,-.31,.24,ochre);
    k.endJoint();
  }
  k.cylinder(28,9.1,-38,2.36,2.15,5.46,"#b84a29",16);
  k.cylinder(28,11.9,-38,2.5,2.5,.8,cream,16);
  k.cylinder(28,12.44,-38,1.29,1.29,.34,oak);
  k.box(28,8.2,-35.6,.7,.72,1,cream);
  for(const s of sides){
    k.cylinder(28,9.45+1.25*s,-38,2.34,2.34,.17,cream,16);
    k.cylinder(2+s,7.42,-38,.64,.5,2.03,cream);
    k.cylinder(2+s,8.45,-38,.58,.58,.059,"#75644e");
  }
}

export function halfCourt(k,x,z){
  landmark(k,"showCourt","Liga ng Banwa",x,z,151,94,42);
  k.at(x,0,z);
  surface(k);
  backstop(k);
  fence(k,x,z);
  benches(k);
  plantVerge(k,[[-62,22],[-55,14],[-38,12],[-8,10],[12,19],[18,15],[51,15],[56,24],[65,21]]);
  k.resetOrigin();
}
