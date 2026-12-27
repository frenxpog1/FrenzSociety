// A mobile ihawan. Origin is the cook's stance. The handles clear the brazier
// at the customer side, where the last bar supports the bare bamboo.
import { CatmullRomCurve3, TubeGeometry, Vector3, TorusGeometry } from "../vendor/three.module.min.js";
import { skin, mold, cast } from "./bake.js";
import { detail } from "./anatomy.js";
import { casing } from "./furnishings.js";

const pi=Math.PI, tau=2*pi, sides=[-1,1];
const soot="#282523", steel="#656863", zinc="#afaca0", brass="#dcaf65", cream="#f3dfaf",
  rattan="#bf8845", timber="#623b22", awning="#235855", red="#962f1c", ochre="#e7a536";
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const ease=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
const wheel=new TorusGeometry(2,.32,7,30), rim=new TorusGeometry(1.77,.13,6,30);

// Profile from the cut edge of the thigh to the narrow joint and exposed bone.
// A little irregularity keeps the basted skin from looking machine-turned.
const legProfile=[
  [-2.71,.04,.03,-.38],[-2.6,.8,.38,-.37],[-2.26,1.36,.64,-.32],
  [-1.66,1.57,.79,-.21],[-.96,1.48,.76,-.11],[-.59,1.42,.71,.06],
  [-.31,1.13,.67,.32],[-.06,.64,.53,.76],[.27,.88,.71,1.17],
  [.74,1.02,.75,1.48],[1.1,.84,.62,1.67],[1.47,.58,.46,1.93],
  [1.76,.33,.3,2.19],[2,.22,.19,2.36],[2.04,.03,.02,2.4]
];
const rings=legProfile.map(([z,w,h,x],i)=>Array.from({length:20},(_,j)=>{
  const a=tau*j/20,t=1+.05*Math.sin(5*a+1.6*i)+.03*Math.sin(3*a-i);
  return [x+w*t*Math.cos(a),h-.02+h*Math.sin(a)*t,z];
}));
const quarter=skin(rings,{closed:true});
quarter.name="Inasal leg quarter";

// Broken edges of caramelised glaze and darker grate marks hug the same
// faceted surface as the meat. Each strip tapers and follows the skin folds.
function blister(ring,first,last,width,seed){
  const rows=[];
  for(let j=first;j<=last;j++){
    const q=(j-first)/(last-first),n=Math.sin(11*j+seed);
    const center=ring+.05*n+.29*q;
    const span=width*(.11+.89*Math.sin(pi*q))*(1+.24*Math.cos(7*j+seed));
    rows.push([center-span,center,center+span].map(i=>{
      const a=Math.floor(i),p=lerp(rings[a][j],rings[a+1][j],i-a);
      p[1]+=.026;
      return p;
    }));
  }
  return skin(rows,{flip:true});
}
const charMarks=[ [2.59,2,8,.43], [3.2,6,10,.47], [4.76,1,5,.65],
  [5.23,6,9,.45], [6.2,3,6,.44], [8.8,1,7,.47], [9.3,6,10,.49], [10.7,3,8,.33],
  [3.83,2,5,.22], [4.34,6,8,.38], [5.79,2,5,.19], [9.71,2,5,.22] ]
  .map(([i,start,end,w],j)=>blister(i,start,end,w,j*2.45));

// One continuous length doubled back on itself. Each loop crosses the stick
// and bends around the crown of the last fold, leaving a sliver of daylight.
const thread=[];
for(let j=0;j<9;j++){
  const z=-2.25+.55*j,s=j%2?-1:1;
  thread.push(new Vector3(0,.027*Math.sin(j*3.6),z),new Vector3(s*(.51+.052*Math.sin(j)),0,z+.1));
  if(j<8) thread.push(new Vector3(s*.54,.05,z+.43));
}
const isaw=new TubeGeometry(new CatmullRomCurve3(thread),96,.207,7,false);
isaw.name="Threaded isaw";

function inasal(k,x,z,yaw,glaze){
  k.joint(x,9.45,z,yaw,0,0,x>0?.92:1,1,1);
  k.model(quarter,0,0,0,1,1,1,glaze);
  k.beam(-.85,.44,-3.16,2.46,.27,4.87,.15,brass);
  k.beam(2.29,.19,1.92,2.76,.17,2.36,.28,"#dfbc7a");
  for(const s of sides) k.model(detail,2.76+s*.1,.18,2.36-s*.09,.19,.17,.23,"#eed598");
  const crust=["#7f2810","#993810","#4b200f","#712811","#993810","#4b200f","#993810","#64230f","#441d12","#a54117","#65220d","#7c3512"];
  charMarks.forEach((mark,i)=>k.model(mark,0,0,0,1,1,1,crust[(i+Math.round(-x+2))%crust.length]));
  // Irregular scorched ridges with exposed amber edges. Pick each fleck on
  // the same skin as the brush so it cannot float over the chicken.
  for(let i=0;i<29;i++){
    const row=2+(i*7+Math.floor(9-x))%10,side=1+(13*i+Math.round(11-x))%9;
    const [u,h,v]=rings[row][side],wet=(i+row)%5===1;
    k.model(detail,u,h+.016,v,.052+.05*(i%3),.036,.06+.02*(i%4),
      wet?"#f5ac4b":i%2?"#431f17":"#763119",2.4*i);
  }
  k.endJoint();
}
function skewer(k,x,z,i){
  k.joint(x,9.69,z,.04*Math.sin(i*3.8));
  k.beam(0,0,-2.83,0,0,4.83+.36*Math.cos(i*2),.123,brass);
  k.model(isaw,0,0,0,1,1,1,["#c25722","#a33e19","#dd7131","#b64f22"][i]);
  for(let j=0;j<9;j++){
    const u=.33*Math.sin(5*i+3*j),v=-2.25+.55*j;
    k.model(detail,u,.17,v,.24,.06,.106,(j+i)%3?"#682419":"#9f3915",.18*Math.sin(j));
  }
  k.endJoint();
}

function brazier(k){
  k.shade(0,5.6,20,8,.37,.07);
  // Ash drawer, grating, air vents and heat-blued angle iron.
  k.box(0,7.87,5.6,18.5,2.29,6.6,soot);
  for(const s of sides){
    k.box(9.22*s,8.16,5.6,.29,2.6,6.8,steel);
    k.box(0,9.26,5.6+s*3.32,18.88,.29,.26,steel);
    k.box(0,6.86,5.6+s*3.32,18.87,.19,.24,"#76432d");
  }
  for(let i=-8;i<=8;i++){
    k.box(i,7.99,8.92,.58,.4,.08,"#131311");
    k.box(i,7.88,8.98,.43,.08,.035,i%3?"#ab4523":"#ea7834");
  }
  for(let i=0;i<14;i++)for(let j=0;j<5;j++){
    const a=i*4.3+j*2.31,r=.67+.12*Math.cos(a);
    k.ball(-8.45+i*1.29+.1*Math.sin(a),9.02,3.01+j*1.29,r,.24,r,
      [soot,"#753520","#bb4823","#392d27","#de6a26","#736459","#302924"][(i*4+j*3)%7],a);
  }
  for(let i=0;i<10;i++) k.box(0,9.35,2.45+.7*i,18.4,.13,.14,i%3?soot:steel);
  for(const x of [-8.92,-4.6,0,4.6,8.92]) k.box(x,9.28,5.6,.17,.17,6.52,soot);
  inasal(k,-6.95,5.5,-.05,"#b85e1b");
  inasal(k,-2.96,5.67,-.07,"#d16b1e");
  inasal(k,.68,5.48,-.28,"#be5515");
  for(let i=0;i<4;i++) skewer(k,3.32+1.55*i,5.44+.29*Math.sin(4.31*i),i);
}

function cart(k){
  for(const s of sides){
    for(const z of [2.64,8.57]){
      k.box(8.43*s,4.16,z,.48,5.97,.55,steel);
      k.box(s*15.37,5.76,z,.46,6.07,.46,steel);
      k.beam(s*15.37,3.02,z,s*8.43,1.52,z,.41,steel);
    }
    k.box(0,1.36,5.6+s*3.04,17.24,.48,.46,steel);
    k.box(12.66*s,8.98,5.6,6.51,.46,7.11,zinc);
    k.box(12.66*s,8.61,9.05,6.6,.58,.21,"#77796e");
    k.box(12.53*s,5.81,5.61,6.05,5.04,5.63,awning);
    // Pushcart wheel and spokes on either side of the fascia.
    const cx=11.68*s;
    k.model(wheel,cx,2.3,9.09,1,1,1,soot);
    k.model(rim,cx,2.3,9.09,1,1,1,zinc);
    for(let i=0;i<6;i++){
      const x=Math.cos(i*pi/6)*1.78,y=Math.sin(i*pi/6)*1.78;
      k.beam(cx-x,2.3-y,9.09,cx+x,2.3+y,9.09,.086,zinc);
    }
    k.cylinder(cx,2.3,9.09,.41,.41,.82,steel,12,0,pi/2);
    k.shade(cx,9.1,3.34,1.69,.36,.07);
    k.box(11.69*s,2.31,2.73,1.02,4.62,.8,soot);
  }
  k.box(0,4.1,8.54,17.11,4.62,.52,timber);
  k.box(0,4.13,8.89,16.65,4.19,.25,red);
  for(const s of sides)for(const d of sides) k.ball(7.98*s,4.11+d*1.77,9.03,.14,.14,.09,brass);
  // Left counter has a steel caddy of dipping vinegar, soy and chilli oil.
  for(let i=0;i<3;i++){
    const x=-14.82+i*1.96,z=4.31+.33*Math.cos(i*3.4),h=[2.91,3.32,2.51][i];
    k.cylinder(x,9.23+h*.5,z,.76,.79,h,["#ad361c","#452616","#b77c36"][i],14);
    k.cylinder(x,9.39+h,z,.42,.76,.42,["#c96137","#65513a","#dac081"][i],14);
    k.cylinder(x,9.91+h,z,.38,.39,.64,cream,12);
    k.cylinder(x,10.23+h,z,.47,.47,.29,i?red:ochre,12);
    k.cylinder(x,10.69+h,z,.093,.22,.67,cream,10);
    k.cylinder(x,10.63,z,.794,.8,1.08,i===1?red:cream,14);
    k.cylinder(x,10.63,z,.808,.808,.3,i===1?cream:red,14);
  }
  k.box(-12.86,9.47,5.67,6.03,.48,.16,steel);
  // Enamel bowl with annatto oil and a tea towel over the drip edge.
  k.cylinder(-11.6,9.81,7.24,1.55,.93,1.22,cream,20);
  k.cylinder(-11.6,10.42,7.24,1.59,1.59,.14,awning,20);
  k.cylinder(-11.6,10.5,7.24,1.42,1.42,.072,"#a64212",20);
  k.model(casing,-14.45,9.39,8.12,2.37,.31,2.45,cream);
  k.model(casing,-14.45,7.95,9.28,2.35,2.97,.27,cream);
  for(const y of [6.76,7.12]) k.box(-14.45,y,9.43,2.35,.12,.038,red);
  // A stack of merienda plates, the top one lined with a banana leaf.
  for(let i=0;i<4;i++) k.cylinder(12.57,9.51+i*.29,5.44,2.95,2.41,.53,i===2?awning:cream,24);
  k.model(detail,12.57,10.66,5.44,2.37,.1,2.92,"#47652c",.63);
  k.beam(10.91,10.77,3.28,14.21,10.77,7.62,.079,"#b4b051");
  for(let i=0;i<6;i++){
    const x=12.52+1.42*Math.sin(2.4*i),z=5.6+1.44*Math.cos(2.4*i);
    k.ball(x,11.22,z,.49,i%2?.29:.48,.49,i%2?"#849138":"#62762e");
    if(i%2) k.cylinder(x,11.49,z,.426,.42,.17,"#f7b334",14,0,.22);
  }
  for(let i=0;i<3;i++)k.model(detail,12.45+.42*i,11.14,5.12,.18,.17,.83,"#bf2a17",.63-.55*i);
  // Sawsawan saucer at the serving edge with sliced siling labuyo, chopped
  // onion and garlic in dark vinegar, separate from the annatto basting oil.
  const x=14.59,z=8.04;
  k.cylinder(x,9.57,z,1.17,.78,.7,cream,20);
  k.cylinder(x,9.91,z,1.21,1.21,.09,awning,20);
  k.cylinder(x,9.97,z,1.08,1.08,.07,"#592f1a",20);
  for(let i=0;i<19;i++){
    const a=2.4*i,r=.89*Math.sqrt(i/19);
    const u=x+r*Math.cos(a),v=z+r*Math.sin(a);
    if(i%3)k.model(detail,u,10.014,v,.093,.037,.14,i%2?"#ebd8b2":"#c88d96",a);
    else{
      k.cylinder(u,10.027,v,.122,.119,.086,"#ce3618",9);
      k.cylinder(u,10.075,v,.072,.072,.014,"#ffb23c",9);
    }
  }
}

export function grill(k){
  // Split bamboo screen, corrugated roof, timber posts and two pendant lights.
  for(const s of sides) for(const z of [-13,1]){
    k.box(s*17.4,12.78,z,.84,25.56,.87,timber);
    k.beam(17.4*s,19.4,z,12.63*s,24.3,z,.57,timber);
    k.box(17.4*s,1.73,z,1.29,3.46,1.3,steel);
    k.box(17.4*s,21.62,z,1.09,.77,1.1,rattan);
  }
  for(let i=0;i<37;i++){
    k.box(i*.945-17,7.9,-12.89,.9,15.77,.66,["#8c5b32","#b17c42","#a67242","#b88151"][i%4]);
    k.box(i*.988-17.78,25.54,-5.78,1.03,.28,19.82,i%4?awning:"#2f655c",0,.14);
    k.box(i*.988-17.78,25.72,-5.78,.17,.16,19.91,"#466d61",0,.14);
  }
  for(const y of [4,14.81])k.box(0,y,-12.44,35,.82,.53,timber);
  k.box(0,23.84,3.99,36.7,1.12,.59,awning);
  k.box(0,23.23,4.02,36.7,.23,.61,ochre);
  k.box(0,23.97,1.21,35.11,.92,1.14,timber);
  for(const s of sides){
    const x=s*12.5;
    k.beam(x,24,1,x,20.24,1,.127,soot);
    k.cylinder(x,20.21,1,.43,.46,1,steel,10);
    k.cylinder(x,19.61,1,.59,2.17,1.04,awning,18);
    k.cylinder(x,19.04,1,2.19,2.19,.21,ochre,18);
    k.glass(x,18.68,1,.8,.79,.79,"#fff0ba");
    k.halo(x,18.82,1.33,8,"#ffe6a1");
  }
  cart(k);
  brazier(k);
}
export function cartSign(k,x,y,z){
  k.sign(x,y+4.11,z+9.04,15.28,3.64,"INASAL   •   ISAW",red,cream,0,true);
}

// The woven palm fan turns about the grip, with crossed alternating reeds,
// a bound cane rim and a handle tied to the first three rows.
const fan=mold(m=>{
  m.rod([0,-.61,0],[0,3.6,0],.158,timber);
  for(let i=0;i<3;i++)m.cylinder(0,.73+i*.29,0,.19,.19,.13,brass);
  for(let i=-8;i<=8;i++){
    const width=2.27*Math.sqrt(1-(i/8.62)**2);
    m.box(0,3.74+i*.29,0,width*2,.312,.13,i%2?rattan:brass);
    for(let j=-8;j<=8;j++){
      if(Math.abs(j*.27)>width-.13)continue;
      m.box(j*.27,3.74+i*.29,((i+j)%2?.076:-.076),.232,.31,.066,(i+j)%3?"#d39a4e":"#efc275");
    }
  }
  const path=Array.from({length:33},(_,i)=>[2.28*Math.cos(tau*i/32),3.74+2.5*Math.sin(tau*i/32),0]);
  m.tube(path,.124,"#98602e");
},true);

// 0–2.3 three fan strokes. 2.3–3.2 follow the brush down to the chicken.
// 3.2–4.4 brush out and back. 4.4–5.5 pull away from the smoke and reset.
export function grillMotion(seconds){
  const t=seconds%5.5, phase=t*tau/5.5;
  const air=ease(t,.03,.35)-ease(t,2.03,2.54);
  const swing=air*Math.sin(phase*7), down=air*(1-Math.cos(phase*7))*.5;
  const leanIn=ease(t,2.29,3.26)-ease(t,4.39,5.13);
  const swipe=ease(t,3.24,4.01)-.66*ease(t,4.05,4.4)-.34*ease(t,4.58,5.28);
  const recoil=ease(t,4.44,4.74)-ease(t,4.8,5.43);
  const watch=ease(t,2.13,2.93)-ease(t,4.42,5.04);
  const breath=Math.sin(phase*2);
  const fanGrip=[4.61+.59*down-.38*leanIn,13.08+1.01*swing-.57*leanIn,3.52+.8*down+.24*breath];
  const fanPitch=.26+.94*down+.24*air-.07*leanIn;
  // Use the contact point as the constraint. Derive the grip by following
  // the same rigid handle back from the wet bristles.
  const tip=[-5.26+1.67*leanIn+.86*swipe,
    11.85-(.9+.29*ease(swipe,.45,1))*leanIn+.11*breath*(1-leanIn)+.51*recoil,4.38-.4*leanIn+1.35*swipe];
  const bend=.46+.11*leanIn+.18*swipe;
  const dx=.99-1.12*leanIn, reach=Math.sqrt(10.38-dx*dx);
  const brushGrip=[tip[0]+dx,tip[1]+reach*Math.cos(bend),tip[2]-reach*Math.sin(bend)];
  return {tip,brushGrip,fanGrip,fanPitch,down,leanIn,pose:{
    shirt:"#ebd6a5",apron:"#295854",style:3,breath:2*phase,
    tilt:.11+.116*leanIn+.044*down-.14*recoil,
    nod:.23+.05*down+.18*watch-.28*recoil,
    yaw:.37-.8*watch+.11*breath+.34*recoil,
    lean:.29*down-.56*leanIn+.45*recoil,
    bend:.47*leanIn+.13*down,twist:.13*down-.11*leanIn,
    hands:[brushGrip,fanGrip]
  }};
}

export function tendGrill(k,t,close,neighbor){
  const {tip,brushGrip,fanGrip,fanPitch,down,leanIn,pose}=grillMotion(t);
  neighbor(k,61,t,close,pose);
  k.joint(...fanGrip,-.32,fanPitch,-.61+.36*down);
  if(close) cast(k,fan);
  else {
    k.box(0,1.18,0,.27,3.54,.21,timber);
    k.model(detail,0,3.75,0,2.28,2.52,.18,rattan);
  }
  k.endJoint();
  k.beam(...lerp(brushGrip,tip,-.26),...lerp(brushGrip,tip,.71),.262,timber);
  k.beam(...lerp(brushGrip,tip,.68),...lerp(brushGrip,tip,.81),.47,zinc);
  for(const i of [-1,0,1]){
    const base=lerp(brushGrip,tip,.81);
    k.beam(base[0]+.147*i,base[1],base[2],tip[0]+.23*i,tip[1],tip[2],.217,i?"#c36d1d":"#a84913");
  }
  const heat=down+.53*leanIn;
  for(let i=0;i<(close?27:6);i++){
    const strand=i%3,phase=strand*2.19+t*tau/5.5;
    const q=(Math.floor(i/3)/(close?9:2)+strand*.36+t*3/5.5)%1;
    const x=[-5.51,1.87,6.2][strand],z=4.89+.74*Math.cos(phase*2+q*5);
    // Billows travel along three curling columns with the fan's backdraft,
    // spreading laterally and fading as the first fresh air mixes in.
    k.puff(x+q*(1.82*Math.sin(7*q+phase)-2.46-1.66*down),10.21+8.51*q,z+q*2.21,
      (2.21+2.76*q+1.21*heat)*Math.sin(pi*q),"#ded1bc");
    if(close){
      const r=(t*11/5.5+i*.17)%1;
      const ember=x+1.88*Math.cos(4.35*i);
      k.halo(ember,9.37,z,1.44+2.43*heat,"#ffa141");
      k.ball(ember,9.24,z,.38,.061,.23,heat>.4?"#ff8d1a":"#ba3515");
      if(heat>.02)k.glass(ember-1.63*r,9.41+6*r,z,.13*(1-r)*heat,.36*(1-r)*heat,.13,"#ff9911");
    }
  }
}
