// One shared corner lot, seen at five different hours. These are neighbourhood
// extras, never cloned residents or standing reservations on the path network.
import { grill, cartSign, tendGrill } from "./ihaw.js";
import { landmark } from "./districts.js";
import * as form from "./anatomy.js";
import { face } from "./wardrobe.js";
import { elbowPoint } from "./motion.js";
import { bough, roots, spray } from "./foliage.js";
import { CylinderGeometry, TorusGeometry } from "../vendor/three.module.min.js";
import { casing, plant } from "./furnishings.js";
import { shortsLeg } from "./basketball-kit.js";

export const barangayShots = [
  { id:"taho", title:"Taho po!", description:"A scoop of warm tofu, arnibal and sago.", x:-56, z:-17, y:12, span:51, hour:8, duration:6 },
  { id:"tindahan", title:"Pabili po", description:"An ice-cold soda from the sari-sari store.", x:0, z:-26, y:14, span:64, hour:11, duration:6.8 },
  { id:"ihaw", title:"Ihaw-ihaw", description:"A woven fan stirs the coals before a brush of annatto oil.", x:56, z:-15, y:12.8, span:47, hour:17, duration:5.5 },
  { id:"sipa", title:"Sipa", description:"Keep the washer in the air with alternating kicks.", x:-38, z:33, y:12, span:50, hour:15, duration:5.6 },
  { id:"tumbang-preso", title:"Tumbang preso", description:"A slipper, a tin can and a very quick guard.", x:33, z:33, y:9, span:52, hour:16, duration:7.2 },
];
const clay="#b34f39", sea="#256c6a", sun="#e7af43", blue="#305168", coconut="#634330",
  stone="#ae9679", cane="#b88852", wood="#90613b", shade="#253237", ivory="#f4e3bc", ash="#89999d", iron="#3b4546";
const sides=[-1,1], pi=Math.PI, tau=pi*2;
const mix=(a,b,t)=>a+(b-a)*t;
const between=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const clamp=t=>Math.max(0,Math.min(t,1));
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const beat=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d);
const floor=1.36;
function soda(k,x,y,z,c,sealed=true) {
  k.cylinder(x,y+1,z,.54,.54,2,"#305246",10);
  k.cylinder(x,y+2.3,z,.24,.54,.6,"#446758",10);
  k.cylinder(x,y+2.94,z,.24,.24,.68,"#305246",10);
  k.cylinder(x,y+3.3,z,.29,.29,.14,sealed?sun:"#629281",10);
  k.cylinder(x,y+1.1,z,.56,.56,.93,c,10);
  k.box(x,y+1.1,z+.55,.65,.14,.05,ivory,0,0,.18);
}

// Marker on crooked, hand-cut price cards. Draw the little pen strokes in
// the same local frame as the packet so the cards can move with the stock.
const digits={
  2:[[0,.69],[.15,.86],[.45,.84],[.54,.69],[.51,.52],[.02,0],[.57,.02]],
  3:[[0,.82],[.56,.84],[.19,.48],[.51,.46],[.59,.22],[.46,.03],[.14,0],[0,.1]],
  5:[[.57,.85],[.12,.84],[.04,.47],[.46,.48],[.56,.27],[.49,.07],[.17,0],[0,.1]]
};
function ticket(k,x,y,z,price,roll) {
  k.joint(x,y,z,0,0,roll);
  k.box(0,0,0,2.07,1.29,.08,"#f4e1ac");
  const stroke=(a,b)=>k.beam(a[0]-.74,a[1]-.42,.066,b[0]-.74,b[1]-.42,.066,.08,"#382d28");
  const path=[[0,0],[.05,.86],[.45,.86],[.6,.71],[.55,.48],[.04,.41]];
  for(const points of [path, digits[price].map(([u,v])=>[u+.94,v])])
    for(let j=1;j<points.length;j++) stroke(points[j-1],points[j]);
  for(const h of [.6,.7])stroke([-.13,h],[.71,h]);
  k.endJoint();
}

// A fork grows out of a shoulder, not the tip of a pole. The root flare and
// bent taper meet a low, shaded canopy between the shop and the taho stand.
function shadeTree(k,x,z,phase) {
  const bark="#614537",fork=[x+1.35*Math.sin(phase),10.4,z+.63];
  function branch([u,y,v],[a,b,c],r) {
    const dx=a-u,dy=b-y,dz=c-v;
    k.cylinder((a+u)/2,(b+y)/2,(c+v)/2,r*.5,r,Math.hypot(dx,dy,dz)+.48*r,bark,6,
      Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy));
  }
  k.model(roots,x,0,z,14,14,14,bark,phase);
  k.shade(x,z,9,7,.32,.12);
  branch([x,0,z],fork,1.71);
  for(let j=0;j<5;j++) {
    const a=j*2.4+phase, dx=Math.cos(a), dz=Math.sin(a);
    const joint=[fork[0]+dx*3,13.2+j*1.4,fork[2]+dz*3];
    branch(fork,joint,.94);
    for(const side of sides) {
      const u=joint[0]+3.7*dx+side*2.5*dz, v=joint[2]+3.8*dz-side*2*dx;
      const h=joint[1]+4.11+1.61*Math.sin(a*side);
      branch(joint,[u,h,v],.55);
      k.model(bough,u,h+1.7,v,6.5,5.9,6.2,["#48663c","#678444","#77984b","#526a33","#416c39"][j],a);
      k.model(spray,u,h-.51,v,3.1,2.2,3.34,"#829948",a,.68);
    }
  }
}
function bench(k,x,z,length) {
  k.shade(x,z,length*.68,6,.4,.14);
  for (const s of sides) {
    const a=x+s*(length/2-2.8);
    k.box(a,2.5,z,2.3,5,5,"#ac9679");
    k.beam(a,3,z-2,a,10,z-3,.63,iron);
    k.box(x,5.2,z+s*1.36,length,.71,2.54,wood);
  }
  k.box(x,9,z-2.78,length,2.6,.63,cane,0,-.12);
}
function icebox(k,x,y,z,w,h,d,color) {
  const front=z+d/2;
  k.shade(x,z,w*.82,d*.85,.4,y+.09);
  k.model(casing,x,y+h*.5,z,w,h,d,color);
  k.model(casing,x,y+h-.46,z,w+.16,.38,d+.13,shade);
  k.model(casing,x,y+h,z,w+.42,.79,d+.46,"#dfd7bd");
  k.model(casing,x,y+h+.41,z,w-.41,.18,d-.49,ivory);
  for (const s of sides) {
    k.box(x+s*w*.32,y+h-.66,front+.15,.62,1.18,.41,iron);
    k.box(x+s*w*.32,y+h-.63,front+.37,.48,.76,.12,ash);
    k.box(x+s*w*.39,y+.18,z,w*.14,.36,d-.55,shade);
    k.box(x+s*w*.5,y+h*.56,z,.44,1.1,2.7,"#d7ccad");
  }
  // A moulded grip and a short drain plug near the base.
  k.model(casing,x,y+h*.58,front,w*.38,.93,.52,shade);
  k.box(x,y+h*.58+.27,front+.32,w*.38,.28,.4,ivory);
  k.cylinder(x+w*.34,y+.86,front,.32,.32,.54,ivory,10,0,pi/2);
}
function store(k) {
  // The shopkeeper works between the rear shelves and an open serving hatch.
  k.box(0,13,-12,43,26,2,sea);
  for (const s of sides) {
    k.box(s*21,12.9,-4,1.1,26,17,sea);
    k.box(s*20.9,12.8,4,1.3,25.6,1.2,coconut);
    k.box(s*16,16.5,2,9,14,2,coconut);
    for (let n=0;n<7;n++) k.box(s*(12.2+n*1.21),16.5,3.1,1.08,13,.5,n%3 ? cane:wood);
    k.box(s*15.9,16.2,3.5,9.4,.78,.42,coconut);
    plant(k,s*22,7,0,.49);
    k.box(s*13,23.9,2,4,.54,.8,iron);
    k.glass(s*13,23.5,2,3.4,.61,.76,"#fff0ba");
  }
  for(let i=0;i<23;i++) {
    k.box((i-11)*2,26,-4.5,2.04,.83,22,i%6 ? "#864634":"#a55338",0,.13);
    k.box((i-11)*2,26.53,-4.5,.26,.25,22,"#ad5d41",0,.13);
  }
  // Stand the fascia proud of the corrugations at the drip edge.
  k.box(0,23.5,6.38,46,4.64,1.4,sea);
  for(const y of [21.3,25.7]) k.box(0,y,7.15,46,.31,.38,sun);
  for(const s of sides) k.box(s*21,23,5.1,1.1,4.2,2.35,coconut);
  for(let i=-8;i<=8;i++) k.box(i*2.4,5,3,2.36,10,2,i%5 ? sea:"#3d7971");
  k.box(0,9.72,4,43,1,4.5,cane);
  k.box(0,9.99,6.32,43,.48,.44,ivory);
  // Cracker jars with hand-cut labels, stacked tins, cold drinks, shampoo sachets.
  for(let i=-2;i<=2;i++) {
    k.box(0,12.9+i*4.7,-9,38,.45,3.6,cane);
    for(let j=0;j<10;j++){
      const x=-16+j*3.6, tint=[clay,sun,ivory,sea,blue][(j+i*2+5)%5];
      k.cylinder(x,15+i*4.7,-8.6,1.45,1.45,3.57,tint);
      k.box(x,15+i*4.7,-7.13,1.57,.43,.1,ivory);
    }
  }
  for(let i=0;i<3;i++) {
    const x=-17+i*3.6;
    k.cylinder(x,12.4,4.5,1.67,1.67,4.25,i===1?"#dfb379":"#b47344");
    k.cylinder(x,14.6,4.5,1.72,1.72,.5,clay);
    ticket(k,x,12.5,6.23,[2,3,5][i],.05-.07*i);
    k.box(x-.87,13.48,5.94,.19,.99,.16,"#ffe8c4");
  }
  for(let i=0;i<6;i++) soda(k,10+i*1.63,10.28,5,i<4?clay:sea);
  // Welded grille. Leave a lift-up service hatch in the middle for the
  // buyer and shopkeeper. The shorter top bars stay above their sightline.
  for(let j=-10;j<=10;j++){
    const start=Math.abs(j)<5?19.84:10.19;
    k.cylinder(j*1.14,(start+21.56)/2,3.68,.083,.083,21.56-start,iron,8);
  }
  for(const h of [10.31,12.71,15.07,17.52,19.84,21.56]) for(const s of sides)
    k.beam(s*(h<19.84?5.7:0),h,3.69,s*11.59,h,3.69,.16,iron);
  for(const s of sides) {
    k.box(s*5.68,15.11,3.71,.33,9.92,.26,shade);
    k.box(s*5.54,10.92,3.83,.1,.59,.19,ash);
    k.box(s*12.61,21.33,6.03,12.31,.19,.2,iron);
  }
  // Loose change and a coin on its edge in the groove of the sill.
  for(let i=0;i<6;i++) {
    const x=-3.78+i*.81,z=5.72+.34*Math.sin(4*i);
    k.cylinder(x,10.26,z,.26,.26,.066,i%2?sun:ash,16);
    k.cylinder(x,10.3,z,.18,.18,.03,i%2?"#b6792b":"#c5c9bd",16);
  }
  for(const x of [-13.4,14.1]){
    icebox(k,x,0,12,8.8,4.25,6.6,x<0?"#913e30":clay);
    for(let i=0;i<4;i++) for(let j=0;j<2;j++) {
      if (x<0 && i+j>=3) continue;
      soda(k,x-3+i*2,4.74,11+j*2,clay);
    }
  }
}
function taho(k){
  // Nested stainless pails, wire handles, open lids and the shoulder pole.
  for (const s of sides) {
    const x=s*5.4,z=4.3;
    k.shade(x,z,6.8,6.4,.39,.14);
    k.cylinder(x,4.92,z,3.45,3.17,9.76,"#829198",32);
    for (const y of [.32,1.67,7.84,9.67]) {
      const r=3.29+.027*y;
      k.cylinder(x,y,z,r,r,.23,"#dce2de",32);
      k.cylinder(x,y-.15,z,r-.05,r-.05,.12,"#515f67",32);
    }
    k.cylinder(x,9.83,z,3.15,3.15,.1,shade,20);
    k.cylinder(x,9.91,z,2.94,2.94,.1,s===1?ivory:"#693328",20);
    k.joint(x,10,z-3.05,0,-1.37);
    k.cylinder(0,0,0,3.45,3.45,.32,"#677477",32);
    k.cylinder(0,-.19,0,3.22,3.22,.13,"#bbcac6",32);
    k.cylinder(0,-.28,0,2.81,2.81,.08,"#98a6a7",32);
    for (const d of sides) k.cylinder(d*.88,-.35,-1,.19,.19,.21,iron,10);
    k.endJoint();
    // The wire bail curves around the outside of the taper. A short
    // wooden sleeve makes the full pail comfortable to lift.
    for(let n=0;n<10;n++) {
      const p=i=>[x+3.61*Math.cos(i*pi/10),8.12-3.71*Math.sin(i*pi/10),z+3.68*Math.sin(i*pi/10)];
      k.beam(...p(n),...p(n+1),.15,iron);
    }
    k.cylinder(x,4.5,z+3.66,.28,.28,2.46,coconut,10,0,0,pi/2);
    for (const d of sides) {
      k.box(x+d*3.5,8.1,z,.42,.91,1.33,"#d1ddd6");
    }
    if (s<0) for(let i=0;i<29;i++) {
      const r=2.59*Math.sqrt((i+1)/29),a=2.4*i+.31*Math.sin(i);
      k.ball(x+r*Math.cos(a),9.99,z+r*Math.sin(a),.19,.13,.19,i%3?"#d5995d":"#edc090");
    } else for(let i=0;i<8;i++) {
      k.model(form.detail,x+1.68*Math.cos(i*2.4),9.95,z+1.72*Math.sin(i*2.4),.85,.16,1.16,i%3?ivory:"#e5d4ae",i*2);
    }
  }
  k.beam(-15,.53,-2,14,.53,-4,.94,cane);
  for(const d of sides) for(let i=0;i<4;i++) k.box(d*(11+i*.42),.55,-3-d*.81,.24,1,1.13,coconut);
  bench(k,-5,-13,26);
  icebox(k,-13,5.56,-13,5.1,4.84,5.1,clay);
  for(let j=0;j<6;j++) {
    k.cylinder(-7,6.69+j*.39,-13,1.1,.78,2.3,"#e2d5bd");
    k.cylinder(-7,7.83+j*.39,-13,1.15,1.15,.14,ivory);
  }
  k.cylinder(-7,9.87,-13,.98,.98,.05,stone);
  for (let i=0;i<3;i++) {
    k.model(casing,3,5.87+i*.65,-13,5.12,.69,3.63,i===1?"#8dabad":ivory,.12*i);
  }
}
function ring(k,x,z,r){
  for(let i=0;i<32;i++){
    const a=tau*i/32,b=tau*(i+1)/32;
    k.beam(x+r*Math.sin(a),.066,z+r*Math.cos(a),x+r*Math.sin(b),.066,z+r*Math.cos(b),.178,ivory);
  }
}

export function barangayPlaza(k,x,z){
  landmark(k,"showBarangay","Barangay plaza",x,z,184,124,34);
  k.at(x,floor,z);
  k.box(0,-.82,0,183,1.55,123,"#a9947b");
  for(let i=0;i<8;i++) for(let j=0;j<5;j++){
    const u=-79.8+22.8*i,v=-49+24.5*j;
    k.box(u,-.119,v,22.63,.236,24.36,["#c9b498","#c8b59c","#c3b197","#cbb69b"][(i*7+j*j)%4]);
    k.shade(u+7*Math.sin(j*i),v+4,5+(i%5),2.9,.1,.035);
  }
  for(const s of sides) {
    const edge=s*88;
    k.box(edge,1,-13,6,2.04,92,stone);
    for(let i=0;i<7;i++) plant(k,edge,-51+i*12,2,.58+.08*Math.sin(i*3));
    for(let i=0;i<8;i++) k.box(s*(25+i*8.6),5.5,-49,8.4,11,1, i%4?cane:"#a37a49");
    for(const h of [2,8]) k.box(s*54,h,-48.27,65,.65,.7,coconut);
    for(let i=0;i<3;i++)shadeTree(k,s*[78,44,30][i],-41-i,i*2.13+s);
  }
  k.joint(0,0,-31); store(k); k.endJoint();
  k.joint(-56,0,-19); taho(k); k.endJoint();
  k.joint(56,0,-18); grill(k); k.endJoint();
  bench(k,-63,16,21); bench(k,61,15,22);
  for(const u of [-78,74,40,-47,-19]) plant(k,u,14,0,.44+Math.sin(u)*.09);
  for(const u of [-74,-46,46,74]) {
    k.beam(u,0,-38,u,28,-38,.83,cane);
    const x1=u>0?23:-23;
    if (Math.abs(u)>50) continue;
    for(let i=0;i<13;i++) {
      const a=i/13,b=(i+1)/13;
      const coord=p=>[mix(x1,Math.sign(u)*74,p),28-3*Math.sin(pi*p),-38];
      k.beam(...coord(a),...coord(b),.14,iron);
      const [dx,y,dz]=coord((a+b)/2);
      k.cylinder(dx,y-1.74,dz,2.07,.02,3.43,[sea,clay,sun,ivory][i%4],3);
    }
  }
  // A faded piko grid, chalk circle and throwing line. Fallen leaves and
  // chipped pavement along the perimeter keep the play area readable.
  for(let i=0;i<45;i++){
    const u=Math.sin(i*21.45)*83, v=12+Math.sin(i*18.22)*7;
    k.model(form.detail,u,.09,v,.39,.079,.84,i%3?"#91603e":"#839448",i*1.81);
  }
  for(let i=0;i<7;i++){
    const u=-82+i*26.4;
    k.beam(u,.052,36.87,u+2,.052,40.21,.13,"#a78d71");
    k.beam(u+2,.052,40.21,u+1.4,.052,42.44,.11,"#a78d71");
    k.beam(u+2,.052,40.21,u+3,.052,40.9,.09,"#a78d71");
  }
  for(let i=0;i<5;i++) for(let j=0;j<(i%2?2:1);j++){
    const u=-58+(i%2?j*4-2:0),v=25+i*4;
    for(const s of sides){
      k.box(u+2*s,.05,v,.19,.05,4,ivory);
      k.box(u,.05,v+2*s,4,.05,.19,ivory);
    }
  }
  ring(k,41.7,33,5.4);
  k.box(24,.062,33,.26,.063,16,ivory);
  k.resetOrigin();
  // Signs use world coordinates because kit.sign lives outside the instance pool.
  if(typeof document !== "undefined"){
    k.sign(x,floor+23.48,z-23.82,44.26,3.83,"ALING LUZ  •  SARI-SARI",sea,ivory);
    cartSign(k,x+56,floor,z-18);
  }
}


const playShorts=[shade,blue].map((shorts,i)=>({shorts,shirt:i?sun:sea,second:ivory,name:"Purok "+i}));
// Keep feet planted and solve each two-link arm from its actual grip.
// Coordinates are in the performer's local floor space. Crouching translates
// the shoulders down and forward while knees follow the hip-to-ankle span.
function neighbor(k,id,t,close,opts){
  const {shirt,child,style=0,bend=0,tilt=0,yaw=0,nod=0,lean=0,hands=[],feet=[],chat=false,apron,hat}=opts;
  const {stride=0,twist=0,breath=2.6*t}=opts;
  const a={seed:id,hairstyle:style,hair:"#302524",role:"resident",shirt,shirtShade:wood,
    skin:id%2?"#c88456":"#d99f70",skinShade:id%2?"#98573d":"#ad6f47",trousers:id%3?blue:shade};
  const waist=9.23-bend, shoulder=6.1+.07*Math.sin(breath+id);
  k.shade(0,0,5.2,4.1,.33,.13);
  k.model(form.hips,lean,waist-.17,stride,.98,.85,.98,a.trousers,twist*.61);
  for(let j=0;j<2;j++){
    const s=sides[j],x=lean+s*.99;
    const [u,y,depth]=feet[j]||[s*1.41,0,.39*s],z=depth-stride;
    const dx=u-x, rise=waist-y-.79, span=Math.hypot(dx,rise),dist=Math.hypot(span,z);
    const f=Math.sqrt(Math.max(0,4.39**2-dist**2/4))/(dist||1);
    const knee=[x+dx/2-z*f*dx/span,waist-rise/2+z*f*rise/span,stride+z/2+span*f];
    const hip=[x,waist,stride],ankle=[u,y+.79,depth];
    k.limb(form.thigh,hip,knee,.96,child?a.skin:a.trousers);
    k.limb(form.calf,knee,ankle,child ? .83:.97,child?a.skin:a.trousers);
    if(child) {
      if(close)shortsLeg(k,playShorts[id%3?1:0],hip,between(hip,knee,.72));
      else k.limb(form.thigh,hip,between(hip,knee,.74),1.15,a.trousers);
      if(close){
        k.limb(form.calf,between(knee,ankle,.62),ankle,.95,ivory);
        k.limb(form.cuff,between(knee,ankle,.64),between(knee,ankle,.69),1.57,shirt);
        k.shade(u,depth+.53,1.69,2.51,.42/(1+y),.12);
      }
    }
    k.joint(u,y,depth,s*.08);
    k.model(form.shoe,0,0,0,1,1,1,child?ivory:iron);
    if(close) {
      k.model(form.shoe,0,0,0,1.04,.24,1.04,child?clay:coconut);
      if(child) for(let n=0;n<3;n++) k.beam(-.35,.93-.08*n,.42+.21*n,.35,.93-.08*n,.49+.21*n,.103,blue);
    }
    k.endJoint();
  }
  k.joint(lean,waist,stride,twist,tilt);
  k.model(form.torso,0,0,0,child?1.043:1,1,1.044,shirt);
  k.model(form.collar,0,6.47,0,1,1,1,ivory);
  if(child && close) {
    // Piped sport shirts, with a small embroidered chest stripe.
    for(const s of sides) k.beam(s*.67,6.26,1,s*2.22,5.77,.77,.19,ivory);
    k.beam(.59,4.58,1.58,1.44,4.67,1.39,.22,ivory);
    k.beam(.57,4.26,1.57,1.44,4.35,1.41,.15,a.trousers);
  }
  if(apron){
    k.model(form.apron,0,0,.27,1,1,1.015,apron);
    for(const s of sides){
      k.beam(s*.86,4.35,1.72,s*1.08,5.53,1.48,.266,apron);
      k.beam(s*1.08,5.53,1.48,s*.91,6.58,.61,.266,apron);
    }
    k.model(form.pocket,0,1.26,1.72,1,.91,.68,cane);
  }
  k.model(form.neck,0,shoulder,0,1,1,1,a.skinShade);
  const size=child?1.17:1;
  k.joint(0,shoulder+2.47,.12,yaw,nod,0,size,size,size);
  face(k,a,t,close,"happy",chat,false,false,{isChild:child,gender:style>1?"Female":"Male"});
  if(hat){
    k.model(form.peak,0,1.37,0,1.03,1.01,1.08,hat);
    k.model(form.brim,0,1.08,1.22,1.26,1,1.04,hat,0,.12);
  }
  k.endJoint();
  k.endJoint();
  for(let j=0;j<2;j++){
    const s=sides[j],reach=shoulder*Math.sin(tilt);
    const from=[lean+2.23*s*Math.cos(twist)+reach*Math.sin(twist),waist+shoulder*Math.cos(tilt)-.38,
      stride+reach*Math.cos(twist)-2.23*s*Math.sin(twist)];
    const to=hands[j]||[s*3.27,9.46+.27*Math.sin(t*2.2+s),1];
    const elbow=elbowPoint(from,to,s,false);
    k.limb(form.upperArm,between(from,elbow,.43),elbow,1,a.skin);
    k.limb(form.sleeve,from,between(from,elbow,.65),1,shirt);
    k.limb(form.wrist,elbow,between(elbow,to,.84),1,a.skin);
    k.limb(form.hand,between(elbow,to,.77),between(elbow,to,1.07),1.11,a.skin);
  }
}

// 0.3–1.4 dip, 1.7–3.65 pour, 3.7–4.5 offer, 4.5–5.3 take and lift.
// Both palms meet one cup. The buyer approaches from outside the pail's rim.
export function tahoMotion(t){
  const dip=beat(t,.32,1.13,1.37,2.15), pour=beat(t,1.73,2.82,3.72,4.85);
  const offer=ease(t,3.68,4.43), reach=ease(t,3.23,4.41), receive=ease(t,4.52,5.34);
  const scoop=[4.51-4.42*pour,14.55-2.68*dip+1.21*pour,4.43];
  const cup=between(between([-1.72+.62*pour,11.41+.63*pour,4.41],[-3.62,12.37,6.84],offer),
    [-7.07,13.92,8.77],receive);
  const give=between([cup[0]-.35+.64*offer,cup[1],cup[2]-.63],[-2.07,10.27,2.89],receive);
  const take=between([-7.27,9.83,11.96],[cup[0]-.45,cup[1]-.22,cup[2]+.48],reach);
  return {cup,give,take,scoop,dip,pour,reach,offer,receive};
}
const tumbler=new CylinderGeometry(.79,.56,1.97,24,1,true);
const cupLip=new TorusGeometry(.79,.052,5,24);
function tahoCup(k,cup,t,close){
  k.joint(...cup);
  // Arnibal and tofu are visible through a single clear PET wall. Ridges
  // and a thin reflection also read at a distance in the town view.
  k.film(tumbler,0,0,0,1,1,1,"#d2e2dc");
  k.model(cupLip,0,.96,0,1,1,1,"#f8efd7",0,pi/2);
  k.cylinder(0,-.92,0,.58,.56,.09,"#d8e1db",20);
  k.cylinder(0,-.77,0,.59,.54,.24,"#8f421e",20);
  k.cylinder(0,-.36,0,.65,.58,.61,"#f8e8c0",20);
  k.cylinder(0,.04,0,.68,.65,.2,"#97401d",20);
  const fill=ease(t,2.94,3.64), level=.47+.34*fill;
  k.cylinder(0,(level+.13)/2,0,.72,.67,level-.13,"#fff1d2",20);
  k.cylinder(0,level,0,.72,.72,.097,"#7e3615",20);
  if(close){
    for(let i=0;i<22;i++){
      const a=2.4*i,r=.59*Math.sqrt(i/22);
      k.ball(r*Math.cos(a),level+.08,r*Math.sin(a),.109,.086,.109,i%3?"#dfa863":"#b76129");
    }
    for(const s of sides) {
      k.beam(.43*s,-.78,.39,.58*s,.78,.47,.038,"#fff7df");
      k.beam(.34*s,-.31,.54,.22*s,.06,.63,.069,"#aa5223");
    }
  }
  k.endJoint();
}
function serveTaho(k,t,close){
  const {cup,give,take,scoop,dip,pour,reach,offer,receive}=tahoMotion(t);
  neighbor(k,31,t,close,{shirt:"#f7deb2",hat:clay,bend:1.13*dip,tilt:.09+.18*dip+.18*offer,
    nod:.23+.13*dip-.22*offer,yaw:.48*dip-.48*pour-.64*offer,lean:.67*dip-.73*offer,
    twist:-.21*offer,chat:t<.95||t>3.85&&t<4.45,hands:[give,scoop]});
  const angle=2.12,dx=take[0]+9.91,dz=take[2]-10.27;
  const grip=[dx*Math.cos(angle)-dz*Math.sin(angle),take[1],dx*Math.sin(angle)+dz*Math.cos(angle)];
  k.joint(-9.91,0,10.27,angle);
  neighbor(k,43,t,close,{shirt:"#477f8d",style:3,tilt:.09+.19*(reach-receive),yaw:.11-.14*reach,
    nod:.19+.17*reach-.22*receive,hands:[grip,null],chat:t>4.74&&t<5.25});
  k.endJoint();
  tahoCup(k,cup,t,close);
  const bowl=[5.4-6.45*pour,12.65-2.57*dip+1.94*pour,4.55];
  k.beam(...scoop,...bowl,.21,"#c0cfd0");
  k.cylinder(...bowl,.92,.57,.42,ash,14,0,0,-1.13*pour);
  const curds=beat(t,1.08,1.4,3.15,3.59);
  if(curds>.01) k.ball(bowl[0],bowl[1]+.18,bowl[2],.78,.36*curds,.68,ivory);
  if(t>2.93&&t<3.65) {
    const a=beat(t,2.93,3.13,3.45,3.65);
    k.beam(...bowl,cup[0],cup[1]+.71,cup[2],.41*a,"#fff0cc");
  }
  for(let i=0;i<3;i++){
    const q=(t/2+i/3)%1;
    k.puff(5.41+q*Math.cos(5*q),10+7*q,5.1,.35+3*Math.sin(pi*q),"#fff3e0");
  }
}

// Individual 7 cm sachets are heat-sealed together in strips, pinned at
// the top. A passing gust reaches each strip a fraction of a second later.
function packets(k,t,close){
  for(const s of sides) for(let i=0;i<12;i++){
    const x=s*(7.11+i*.94),phase=t*tau/6.8-i*.28+s;
    const tint=[sun,sea,clay,"#75914a","#e1926c","#518b99"][Math.floor(i/2)];
    k.joint(x,21.37,6.07,0,.095+.06*Math.sin(2*phase)+.044*Math.sin(3*phase),
      .021+.058*Math.cos(phase));
    if(close){
      for(let j=0;j<4+(i%3);j++){
        const y=-.54-j*1.04;
        k.model(casing,0,y,0,.81,1.05,.17,tint);
        k.box(0,y-.45,.073,.79,.074,.055,ivory);
        k.ball(0,y+.06,.085,.26,.17,.039,ivory);
        k.box(0,y+.29,.091,.39,.047,.023,sun);
      }
    }else k.box(0,-2.6,0,.81,5.2,.17,tint);
    k.endJoint();
  }
}
function pabili(k,t,close){
  packets(k,t,close);
  const offer=beat(t,.55,2.15,4.65,6.18), reach=beat(t,1.2,2.49,4.62,5.84), take=beat(t,2.8,3.35,3.88,4.58);
  const bx=2.4-.69*offer,bz=-.7+6.22*offer,by=11.62-.8*offer+.55*Math.sin(pi*offer);
  const uncap=beat(t,1.96,2.69,2.82,3.29);
  k.joint(0,0,-.78);
  neighbor(k,10,t,close,{shirt:"#e6a539",style:3,apron:sea,chat:t<1.42,
    hands:[between([-3.5,10.91,3.8],[bx-.6,by+3.46,bz+.67],uncap),[bx-.48-1.99*take,by+1.42,bz+.78-1.54*take]],lean:.53*offer,
    tilt:.08+.2*offer,yaw:.66+.12*Math.sin(3*t),nod:.15*offer});
  k.endJoint();
  k.joint(7.26,0,10,-2.18);
  // Inverse rotation of the grip point, relative to the customer.
  const a=-2.18,dx=bx+.5-7.26+1.21*take,dz=bz+.25-10+1.7*take;
  const palm=[dx*Math.cos(a)-dz*Math.sin(a),12.09+1.25*take,dx*Math.sin(a)+dz*Math.cos(a)];
  neighbor(k,37,t,close,{shirt:"#9a4833",style:1,chat:t>3.3&&t<4.5,
    hands:[between([-3.68,9.66,1.06],palm,reach),null],tilt:.1+.17*reach,nod:.12*Math.sin(pi*reach),yaw:.41});
  k.endJoint();
  soda(k,bx+1.21*take,by+1.25*take,bz+1.7*take,clay,t<2.79);
  if(t>=2.79){
    const u=clamp((t-2.79)/.59);
    k.cylinder(1.71-4.3*u,14.12-3.82*u+15*u*(1-u),5.52-.93*u,.29,.29,.14,sun,10,0,tau*u*2);
    if(close&&u<.72)for(let i=0;i<9;i++) {
      const q=clamp(u*1.4),r=.079*(1-q);
      k.ball(bx+.31+.74*q*Math.cos(i*2.4),14.41+q*1.4+5*q*(1-q),5.8+.61*q*Math.sin(i*2.4),r,r,r,ivory);
    }
  }
}
function fan(k,t,close){
  tendGrill(k,t,close,neighbor);
}

// Each instep meets the washer in a slightly different spot on each pass.
const contacts=[[2.83,4.05,5.61],[-3.24,4.56,5.4],[3.59,4.2,5.15],[-2.78,4.61,5.73]];
export function sipaMotion(time) {
  const cycle=time/1.4,n=Math.floor(cycle),u=cycle-n,side=n%2?-1:1;
  const start=contacts[n%4],end=contacts[(n+1)%4];
  const feet=sides.map(s=>{
    // Swing through the strike, land, then fold the other knee before extending.
    const outgoing=s===side, age=outgoing?u:u-1;
    const lift=beat(age,-.26,.042,.042,.51), drive=beat(age,-.18,.04,.04,.39);
    const contact=outgoing?start:end;
    const reach=drive/beat(0,-.18,.04,.04,.39);
    return [mix(s*1.56,contact[0],reach),contact[1]*lift/beat(0,-.26,.042,.042,.51),
      mix(.14*s,contact[2],reach)-.83*beat(age,-.26,-.21,-.19,-.09)];
  });
  const bird=between(start,end,u), arch=4*u*(1-u);
  bird[1]+=1.1+arch*(15.5+arch*(2.08+.6*side));
  bird[2]+=.82+.87*arch;
  const kick=Math.max(...feet.map(p=>p[1]))/4.85;
  const weight=-side*(1-2*ease(u,.41,.79));
  const bend=.34+.64*beat(u,.28,.46,.46,.63)+1.03*beat(u,.63,.81,.81,1);
  return {feet,bird,lean:1.29*weight,kick,bend,weight};
}

// A waiting player points or calls the count, then claps. The delay between
// neighbours keeps them from moving in unison when the tin topples.
function sideline(k,t,close,id,x,z,shirt,angle,applause,nod) {
  const height=id%2?.79:.83,pulse=applause*(.5+.5*Math.cos(19*t+id));
  k.joint(x,0,z,angle,0,0,height,height,height);
  neighbor(k,id,t,close,{child:true,shirt,style:id%4,chat:applause>.41,tilt:.12-.16*applause,
    nod:nod-.09*applause,twist:.11*Math.cos(4*t+id),bend:.19+.48*pulse,
    lean:.39*Math.sin(2*t+id),breath:2*t+id,
    hands:sides.map(s=>[s*(3.23-.62*applause-2.1*pulse),10.18+4.93*applause+.36*pulse,1.47+3.74*applause])});
  k.endJoint();
}
const washer=new TorusGeometry(.156,.054,6,20);
washer.name="Sipa washer";
function sipa(k,t,close){
  const {feet,bird,lean,kick,bend,weight}=sipaMotion(t);
  const rock=Math.sin(pi*t/1.4), tilt=.21-.43*kick;
  for(const s of sides){
    const reaction=(t+1.4-.15-.055*s)%1.4;
    sideline(k,t,close,s<0?64:67,s*12.71,-5.8,s<0?blue:sun,-s*.93,
      beat(reaction,0,.18,.41,.76),.18+(12-bird[1])*.044);
  }
  k.joint(0,0,0,.45,0,0,.89,.89,.89);
  neighbor(k,21,t,close,{shirt:"#cd5632",style:1,child:true,feet,lean,tilt,bend,breath:tau*t/2.8,
    twist:.34*weight+.16*rock,stride:.52*kick-.24*bend,
    yaw:bird[0]*.12-.28*weight,nod:.14+(14-bird[1])*.05-tilt,
    hands:sides.map(s=>[lean+s*(4.56+2.31*kick)-.57*weight,11.24-1.74*s*weight+1.23*kick,1.65-s*(1.08*weight+1.34*rock)])});
  k.shade(bird[0],bird[2],1.8,1.8,.3-.009*bird[1],.13);
  // A steel washer and folded strips of shopping bag tied with rubber bands.
  // Keep the washer over the instep as the light tails lag behind, then flare.
  const spin=tau*t/1.4, flutter=Math.sin(3*spin), rise=Math.sin(spin);
  k.joint(...bird,spin+.14*flutter,.17*rise,.23*rock);
  k.model(washer,0,0,0,1,1,1,ash,0,pi/2);
  for(let j=0;j<(close?9:5);j++){
    const h=1.71+.35*Math.sin(j*5), spread=.53+.19*Math.cos(j*3+spin)-.19*rise;
    const color=[clay,sun,ivory,sea,"#c4452e"][j%5];
    k.joint(0,.07,0,j*2.4);
    k.beam(0,0,0,.14,h*.52,0,.115,color);
    k.beam(.14,h*.52,0,spread,h,.21*Math.sin(j+spin*3),.103,color);
    k.endJoint();
  }
  k.cylinder(0,.18,0,.112,.135,.22,clay,10);
  k.endJoint();
  k.endJoint();
}

const release=[-7.9,8.39,1.65],hit=[5.78,2.41,.45],rest=[9.41,.22,3.14];
const lob=[7.72,10.1,2.61],catchAt=[-7.96,10.1,1.34],ready=[-10.8,8.18,2.6];
// The slipper glances off the lip, hits the pavement and skids. The tin
// pivots about its rim, bounces on its side and is righted before the toss.
export function tumbangMotion(t){
  const prep=beat(t,.1,.63,.68,1.04), pitch=beat(t,.66,1.05,1.4,2.31);
  const tuck=beat(t,2.2,3.14,3.64,4.45), send=beat(t,4.4,4.94,5.16,5.95);
  const receive=beat(t,5,5.68,5.85,6.72);
  const turn=clamp((t-1.53)/.31),reset=ease(t,3.19,3.88);
  const fall=turn*(.59+.41*turn)-reset;
  const bounce=beat(t,1.84,1.92,1.92,2.05);
  const roll=fall*pi/2-.113*bounce;
  const can=[8.7+1.02*fall,1.85*Math.cos(roll)+1.43*Math.sin(roll)+.33*Math.sin(pi*reset)+.12*bounce,-1.88*fall];
  let slipper;
  if(t<1.05) {
    const load=between(ready,[-14.47,10.78,3.36],ease(t,.1,.68));
    const cast=clamp((t-.68)/.37);
    slipper=between(load,release,cast*cast);
    slipper[1]-=1.28*Math.sin(pi*cast)**2;
  } else if(t<1.53) {
    const u=(t-1.05)/.48;
    slipper=between(release,hit,u);
    slipper[1]+=6.31*u*(1-u);
  } else if(t<2.15) {
    const u=clamp((t-1.53)/.28),slide=clamp((t-1.53)/.62);
    // Deflect toward the open side of the circle before skidding past the tin.
    slipper=between(hit,rest,ease(slide,0,1));
    slipper[2]=mix(hit[2],rest[2],slide*(2-slide));
    slipper[1]=mix(hit[1],rest[1],u*u)+.33*beat(t,1.81,1.89,1.89,1.99);
  } else if(t<4.94){
    slipper=between(rest,[11.59,7.59,2.72],ease(t,3.37,4.4));
    slipper=between(slipper,lob,send);
  } else if(t<5.68){
    const u=(t-4.94)/.74;
    slipper=between(lob,catchAt,u);
    slipper[1]+=22*u*(1-u);
  } else {
    slipper=between(ready,catchAt,receive);
    const absorb=beat(t,5.68,5.84,5.84,6.24);
    slipper[0]-=1.3*absorb;
    slipper[1]-=.87*absorb;
  }
  const yaw=pi/2+tau*(clamp((t-1.05)/.48)+clamp((t-4.94)/.74))-
    .44*beat(t,1.53,2.13,3.43,4.86)-.66*prep;
  return {slipper,can,roll,prep,pitch,tuck,send,receive,yaw};
}
// Retarget the original broad practice tin to a 10 x 13 cm milk can.
// Scale about the contact patch and lower the slipper's arc toward the lip.
export function milkCanMotion(t) {
  const pose=tumbangMotion(t),{can,slipper}=pose;
  can[0]=8.7+(can[0]-8.7)*.39;
  can[1]*=.39;
  can[2]*=.39;
  const impact=beat(t,1.05,1.53,1.53,1.81);
  slipper[0]+=.86*impact;
  slipper[1]-=1.42*impact;
  slipper[2]-=.27*impact;
  return pose;
}
function tumbang(k,t,close) {
  const {slipper,can,roll,prep,pitch,tuck,send,receive,yaw}=milkCanMotion(t);
  for(const [i,x] of [-18.81,-5.62,2.3].entries()){
    const dt=t-.11*i;
    sideline(k,t,close,71+i,x,-8.5-i*.73,[clay,blue,"#c15939"][i],1.09-i*.33,
      beat(dt,1.57,1.89,2.42,3.16),.31+.18*beat(t,1.14,1.62,3.16,4.01));
  }
  const child=.81,breath=tau*t/3.6;
  const left=p=>[p[2]/child,p[1]/child,(13-p[0])/child];
  const right=p=>[-p[2]/child,p[1]/child,(p[0]+13)/child];
  const step=beat(t,.4,.87,1.8,2.42),follow=beat(t,1.05,1.27,1.27,1.69);
  const cheer=beat(t,1.66,2.12,2.56,3.36),wait=beat(t,2.53,3.51,4.34,5.13);
  const grip=t<1.05 || t>=5.68 ? right(slipper) :
    between(between([-3.38,10.05,1.74],right(release),pitch),right(catchAt),receive);
  grip[1]+=.27+follow;
  grip[2]+=1.11*follow;
  const catchHand=beat(t,5.27,5.68,5.94,6.31);
  const free=between([4.05,10.51+2.53*prep+5.3*cheer,1.3+2.4*prep-3*pitch+wait],
    [1.06,12.3,6.05],catchHand);
  k.joint(-13,0,0,pi/2,0,0,child,child,child);
  neighbor(k,25,t,close,{child:true,shirt:sea,style:3,breath,lean:-.35*prep+.31*pitch,twist:-.42*prep+.41*pitch,
    stride:-.59*prep+1.37*pitch+.78*receive,nod:.35-.18*prep-.25*pitch-.37*receive-.18*cheer,
    tilt:.34*pitch-.16*prep+.17*receive+.1*wait,bend:.51*prep+.83*pitch+.34*receive+.25*wait,
    feet:[[-1.54,0,-1.31],[1.46,.82*Math.sin(pi*step),.12+2.19*step]],hands:[grip,free]});
  k.endJoint();
  k.joint(13,0,0,-pi/2,0,0,child,child,child);
  const flinch=beat(t,1.21,1.65,1.75,2.38), brace=beat(t,1.28,1.71,2.15,2.92);
  const pickup=beat(t,2.31,3.14,3.88,4.22),grasp=beat(t,2.2,3.15,5.09,6.26);
  const tinHand=left([can[0],can[1]+.31,can[2]-.51]);
  const throwBack=beat(t,4.94,5.1,5.1,5.56);
  const shoeHand=t<4.94 ? left([slipper[0],slipper[1]+.36,slipper[2]]) :
    left([7.72-1.34*throwBack,10.46+1.1*throwBack,2.61]);
  const tracking=beat(t,1.24,1.85,3.57,4.61),anticipate=beat(t,.3,.92,1.12,1.61);
  neighbor(k,38,t,close,{child:true,shirt:sun,style:0,breath,bend:5.46*tuck+.48*anticipate+.68*flinch+.37*send,
    stride:-1.18*flinch-.73*tuck+.93*send,twist:.23*flinch-.18*send,
    tilt:.12+.9*tuck+.19*send-.24*flinch,yaw:-.28*tracking,nod:.15-.31*send+.48*tracking-.49*tuck,
    feet:[[-1.89,.86*Math.sin(pi*brace),-.22-2.02*brace],[1.79,0,-.46]],
    hands:[between([-3.59-1.52*flinch,9.54+2.77*flinch,1.32],tinHand,pickup),
      between([3.52+1.45*flinch,10.17+2.36*flinch,1.12],shoeHand,grasp)]});
  k.endJoint();
  k.joint(...can,-.47*Math.sin(roll),0,-roll,.39,.39,.39);
  k.cylinder(0,0,0,1.36,1.36,3.44,ash,20);
  k.cylinder(0,0,0,1.39,1.39,2.56,clay,20);
  for (const s of sides) {
    k.cylinder(0,s*1.72,0,1.42,1.42,.18,ivory,20);
    if(close) {
      k.cylinder(0,s*1.44,0,1.39,1.39,.09,iron,20);
      k.cylinder(0,s*1.14,0,1.4,1.4,.12,sun,20);
    }
  }
  if(close) {
    k.ball(0,.04,1.3,.79,.72,.13,ivory);
    k.ball(0,0,1.42,.39,.45,.06,clay);
    k.beam(0,.36,1.46,.25,.64,1.41,.15,"#668045");
  }
  k.cylinder(0,1.83,0,1.26,1.26,.05,shade,20);
  k.endJoint();
  k.shade(can[0],can[2],1.11,1.05,.4,.09);
  if(close&&t>1.53&&t<2.56)for(let i=0;i<25;i++){
    const age=clamp((t-1.53-(i%3?.03:.3))/(.48+.195*Math.sin(1.48*i)));
    if(!age||age===1)continue;
    const a=2.4*i,r=.4+age*(2.4+.79*Math.sin(i));
    const x=8.69+r*Math.cos(a)+1.63*age,z=r*Math.sin(a)-.93*age;
    const y=.13+(3.81+2.63*Math.sin(.91*i))*age*(1-age);
    k.puff(x,y,z,1.8*Math.sin(pi*age),"#d8bc96");
    k.ball(x,y,z,.067,.051,.071,i%2?"#ab8662":"#eadab0");
  }
  const wobble=.23*prep+.17*beat(t,1.53,1.64,1.64,1.81)+.19*beat(t,4.94,5.31,5.31,5.68);
  k.joint(...slipper,yaw,wobble);
  k.model(casing,0,0,0,1.49,.4,3.14,clay);
  if(close) {
    k.model(casing,0,-.09,0,1.51,.088,3.15,"#d1b791");
    k.model(form.detail,0,.195,-.64,.49,.02,.72,"#904534");
    for(let i=0;i<7;i++) k.box(.37*Math.sin(2.4*i),.207,-.81+.26*i,.16,.012,.046,"#d28a61",.3*i);
    for(let i=0;i<9;i++) k.box(0,-.2,-1.21+.31*i,1.21,.02,.051,"#663a29",-.08);
  }
  for(const s of sides) {
    k.beam(0,.74,.8,.55*s,.57,.29,.23,ivory);
    k.beam(.55*s,.57,.29,.68*s,.19,-.29,.23,ivory);
  }
  k.beam(0,.19,.8,0,.74,.8,.18,ivory);
  k.endJoint();
  k.shade(slipper[0],slipper[2],2.2,1.29,.25,.12);
}

export function drawBarangay(k,x,z,seconds,scale=1) {
  k.at(x,floor,z);
  const actions=[serveTaho,pabili,fan,sipa,tumbang];
  for (let i=0;i<actions.length;i++) {
    const shot=barangayShots[i];
    k.joint(shot.x,0,[-19,-31,-18,33,33][i]);
    actions[i](k,seconds%shot.duration,scale>2.35);
    k.endJoint();
  }
  k.resetOrigin();
}
