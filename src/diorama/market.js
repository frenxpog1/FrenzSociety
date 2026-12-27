// The market is part of Town Square. Each bay can give way independently
// to a new lot or the access path of an existing one.
import { buildingBounds, intersects } from "../layout.js";
import { clearMarketSites, shopNames } from "../market-plan.js";
import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";
import { spray } from "./foliage.js";

const ivory = "#ede1c3", stone = "#b7a28a", ink = "#253635", oak = "#684632";
const gold = "#c29755", iron = "#424344", cedar = "#876148", shade = "#332822";
const sides = [-1,1];
const row = [
  // Height to the eaves, masonry and shop paint. One block, four generations.
  [53, "#ccb294", "#335953"],
  [58, "#dbceb1", "#35515b"],
  [46, "#bc826c", "#844941"],
  [52, "#b8bca5", "#336258"],
];

// Four faces with separate vertices at the hips. Scale one shared roof to
// each house and use the same ridge endpoints for the raised clay caps.
function hipRoof() {
  const points = [], faces = [];
  const corner = (s,t) => [s*.5,0,t*.5], top = s => [s*.24,1,0];
  for (const s of sides) {
    const i = points.length / 3;
    points.push(...corner(-s,s), ...corner(s,s), ...top(s), ...top(-s),
      ...corner(s,s), ...corner(s,-s), ...top(s));
    faces.push(i,i+1,i+2, i,i+2,i+3, i+4,i+5,i+6);
  }
  return surface("Hipped market roof", points, faces);
}
function surface(name,points,faces,flat=false) {
  let mesh = new BufferGeometry();
  mesh.setAttribute("position", new Float32BufferAttribute(points,3));
  mesh.setIndex(faces);
  if (flat) mesh=mesh.toNonIndexed();
  mesh.name=name;
  mesh.computeVertexNormals();
  return mesh;
}
const hip = hipRoof();
function fourSlopes(k,x,h,z,w,clay) {
  const rise=clay?14:11, tile=clay?"#9b503d":"#46575c", lip=clay?"#ba6d50":"#778385";
  const center=z+2.5, ridge=h+rise;
  k.box(x,h-1.1,center,w-.2,2.2,44,shade);
  k.model(hip,x,h,center,w-.2,rise,44,tile);
  k.box(x,ridge+.2,center,w*.48+1.4,1.1,1.9,lip);
  for (const s of sides) {
    for (const t of sides) k.beam(x+s*(w/2-.92),h,center+t*21.2,x+s*w*.24,ridge,center,1.14,lip);
    k.box(x,h-1.4,center+s*21.7,w-.3,1.35,.58,clay?cedar:iron);
  }
  if (clay) {
    // The oven flue has a zinc rain cap and soot under the lip.
    const u=x-19;
    k.box(u,h+10,z-5,5.4,14,5,"#754635");
    k.box(u,h+17,z-5,6.8,.9,6.2,stone);
    k.box(u,h+18.8,z-5,4.2,2.8,4,ink);
    k.box(u,h+20.4,z-5,7.3,.7,6.8,iron,0,.12);
  }
}

// Sliding capiz panels sit on two tracks. Open leaves slide behind their
// neighbours, exposing the unlit room and the railing below the sill.
function gallery(k,x,h,z,w) {
  const span=w-6, bay=span/6;
  k.box(x,h-13,z+1.6,w-.8,25,3.3,oak);
  k.box(x,h-13,z+3.4,span,18,.5,shade);
  for (const y of [h-22,h-16.5,h-4]) k.box(x,y,z+3.9,w-.9,1,1.65,cedar);
  for (let j=0;j<6;j++) {
    const u=x+(j-2.5)*bay;
    k.box(u-bay/2,h-13,z+4,.85,18,1.1,oak);
    for (let i=-2;i<=2;i++) k.box(u+i*bay/5,h-19,z+3.94,.48,5,.54,cedar);
    if (j===1 || j===4) {
      for (let i=0;i<4;i++) k.box(u,h-6.5+i*.76,z+3.86,bay-.46,.46,.84,cedar,0,.19);
      continue;
    }
    const light=j===2 || j===5, v=z+3.89+(j%2)*.26;
    if (light) k.glass(u,h-10.3,v,bay-.55,11.5,.38,"#b5b49c");
    else k.box(u,h-10.3,v,bay-.55,11.5,.38,j?"#787e73":"#949788");
    for (const i of [-1,0,1]) {
      k.box(u+i*bay/4,h-10.3,v+.28,.3,11.6,.3,oak);
      k.box(u,h-10.3+i*2.95,v+.29,bay-.54,.3,.3,oak);
    }
  }
  for (const s of sides) k.box(x+s*span/2,h-13,z+4,1.5,19,1.48,oak);
  for (let j=-2;j<=2;j++) k.beam(x+j*14,h-29,z+1,x+j*14,h-25,z+4,.97,cedar);
}

function sashWindow(k,x,y,z,width,height,trim,lit) {
  k.box(x,y,z+.44,width+1.6,height+1.6,1.1,trim);
  k.box(x,y,z+1,width,height,.62,ink);
  if (lit) k.glass(x,y,z+1.4,width-.9,height-1,.36,"#536362");
  else k.box(x,y,z+1.4,width-.9,height-1,.36,"#354545");
  k.box(x,y-height/2-.45,z+1.18,width+2.3,.95,2.5,stone);
  k.box(x,y,z+1.82,.6,height,.45,trim);
  k.box(x,y+height*.23,z+1.82,width,.65,.48,trim);
}

// Steel grille, rails and condensate drain on the air conditioner.
function aircon(k,x,y,z) {
  k.box(x,y,z,9,5.7,4.9,"#b4ab93");
  k.cylinder(x-1.1,y,z+2.58,2.23,2.23,.4,ink,12,0,Math.PI/2);
  for (let i=-2;i<=2;i++) k.box(x-1.1,y+i*.85,z+2.84,4.87,.36,.28,stone);
  for (const s of sides) {
    k.box(x+s*3.5,y-3,z,.55,.7,5.7,iron);
    k.beam(x+s*3.5,y-3,z+1.6,x+s*3.5,y-5,z-2.55,.53,iron);
  }
  k.box(x+4.8,y-3.2,z-1,.46,6.7,.52,ivory);
  k.box(x+4.8,y-6.5,z-2.1,.46,.46,2.58,ivory);
}

// Stepped parapet, projecting sun shades, paired steel sash windows
// and a high water tank on a reinforced stand.
function bookseller(k,x,h,z,w) {
  const front=z+19;
  k.box(x,h+.12,z,w,1.32,38,"#8e8777");
  k.box(x,h+1.3,front-1,w,5.6,2.7,ivory);
  k.box(x,h+3.8,front-.7,w,1,3.7,stone);
  k.box(x,h+4.8,front-1,32,3.9,2.7,ivory);
  for (const s of sides) {
    const center=x+17.4*s;
    k.box(x+s*(w/2-1.2),h+1.6,z,2.4,4.8,38,stone);
    k.box(center,53.7,front+.3,28,1.35,.92,"#798886");
    k.box(center,50,front+2,29,1.3,5.3,stone);
    k.box(center,49.2,front+3.7,29,.54,1.6,ivory);
    for (const i of sides) sashWindow(k,center+i*6.5,40,front,11.7,15,iron,s!==i);
  }
  for (const s of [-1,0,1]) {
    const height=38-Math.abs(s)*5;
    k.box(x+s*2.3,31+height/2,front+1.16,1.7,height,2.8,ivory);
  }
  aircon(k,x+24,34.8,front+4.24);
  for (let i=0;i<5;i++) k.box(x-24,47.1-i*.88,front+2.16,11.2,.76,.48,"#9e8768",0,.41);
  const u=x+22, v=z-7;
  for (const s of sides) {
    for (const end of sides) k.box(u+s*5,61,v+end*4,1,5,1,iron);
    k.beam(u+s*5,59,v+4,u-s*5,63,v+4,.57,iron);
  }
  k.box(u,63.5,v,13,1,12,iron);
  k.cylinder(u,70,v,6,6,12,"#687676",12);
  for (const y of [64.8,68.2,71.7,75.6]) k.cylinder(u,y,v,6.23,6.23,.56,"#acb1a8",12);
  k.cylinder(u,76.6,v,3.28,3.28,1.1,iron,12);
  k.box(u+7,67,v,.67,15,.67,"#888e85");
  k.box(u+6.4,74,v,2,.72,.72,iron);
  k.box(u-29,h+1.5,v+7,16,1.8,9,stone);
  k.box(u-29,h+2.5,v+7,15,.55,8,"#5e6661");
  for (const s of sides) k.box(u-29+4*s,h+2.84,v+9,.67,.47,2.2,iron);
}

// Creased bracts around a common stem. They catch the sun at different
// angles even where the vine bends down over the edge of the balcony.
function bloom() {
  const points=[], faces=[];
  for (let i=0;i<7;i++) {
    const a=i*2.4, c=Math.cos(a), s=Math.sin(a), j=points.length/3;
    const vertex=(u,v,y)=>points.push(u*c+v*s,y,v*c-u*s);
    const r=i<4?1.16:.66;
    vertex(0,0,-.69);
    vertex(-.5,r*.53,.43);
    vertex(.03,r,1.12-r*.59);
    vertex(.56,r*.54,.36);
    vertex(0,r*.42,.16);
    for (let t=0;t<4;t++) {
      const b=j+(t+1)%4;
      faces.push(j+t,b,j+4, b,j+t,j+4);
    }
  }
  // Front faces and undersides need independent normals on thin petals.
  return surface("Market blooms",points,faces,true);
}
const flowers=bloom();

function balcony(k,x,front,w) {
  for (const s of sides) {
    const u=x+s*12;
    sashWindow(k,u,36.2,front,13.8,15,oak,s<0);
    for (const j of sides) {
      k.box(u+j*9.4,36.2,front+1.5,3.5,15.8,1.2,"#486459",j*.19);
      for (let i=-3;i<=3;i++) k.box(u+j*9.4,36.2+i*1.93,front+2,3.35,.76,.57,"#344b45",j*.19,.26);
    }
  }
  k.box(x,27.85,front+4,w-8,1.6,9.2,stone);
  k.box(x,36,front+8.05,w-8,.85,.92,iron);
  k.box(x,30,front+8.05,w-8,.55,.55,iron);
  for (let i=-12;i<=12;i++) k.box(x+2.18*i,32.1,front+8.05,i%4 ? .34 : .72,8,.42,iron);
  for (const s of sides) {
    k.box(x+s*26.2,36,front+4,.7,.85,8.4,iron);
    k.beam(x+s*20,22.5,front+1.6,x+s*20,27.6,front+7,.94,oak);
  }
  // Bougainvillea has grown through one end of the rail.
  k.box(x+16,30.4,front+5.7,16,3.8,3.7,"#985639");
  for (let i=0;i<10;i++) {
    const u=x+4.2+i*2.31,y=34+Math.sin(i*.79)*1.35-(i===8?3.1:0);
    k.beam(x+10+i,31,front+6,u,y+1,front+9,.45,"#49502c");
    k.model(spray,u,y,front+7.4,3.42,4.68,3.48,i%2?"#64824e":"#436a41",i*1.86,.56);
    for (let j=0;j<(i%4===0?1:3);j++) k.model(flowers,u+Math.sin(j*3+i),y+1.25*j,front+9.2,1.34,1.33,1.54,
      ["#ba5770","#d66977","#993e59"][(j+i)%3],i*.63,.86+j*.18);
  }
}

// Galvanised sheets on the low roof of the florist. A paler sheet
// replaces an old one on the sunward slope, the seams run with the fall.
function shedRoof(k,x,h,z,w) {
  const run=21.5, rise=8, pitch=Math.atan2(rise,run);
  k.gable(x,h,z+2,w-.9,rise,39,"#98654f");
  for (const s of sides) {
    for (let i=0;i<10;i++) {
      const u=x+(i-4.5)*(w-.5)/10;
      k.box(u,h+4,z+2+s*run/2,(w-.5)/10,1,Math.hypot(rise,run),i===6?"#aa9280":["#8a5f50","#976958","#996558"][i%3],0,s*pitch);
      k.box(u-2.9,h+4.5,z+2+s*run/2,.47,.65,Math.hypot(rise,run),"#70483d",0,s*pitch);
    }
  }
  k.box(x,h+8.55,z+2,w-.25,1,2.2,"#935e4a");
  k.box(x,h-.5,z+23.5,w,1.4,1.1,iron);
}

function cornerBay(k,x,z,color) {
  // An octagonal oriel projects toward both the square and the east walk.
  const drum = (y,r,h,paint) => k.cylinder(x,y,z,r,r,h,paint,8,Math.PI/8);
  drum(28.5,13,57,color);
  drum(3,13.8,6,stone);
  for (const y of [26,33,51,57]) drum(y,14,1.5,ivory);
  for (let i=-1;i<=3;i++) {
    const a=i*Math.PI/4;
    const panel = (dist,y,w,h,d,c) => k.box(x+dist*Math.sin(a),y,z+dist*Math.cos(a),w,h,d,c,a);
    for (const y of [15,42]) {
      panel(12.1,y,8.4,16.5,.8,oak);
      panel(12.7,y,6.8,14,.65,ink);
      panel(13.1,y,5.5,12,.35,"#527172");
      panel(13.4,y+2,6,.65,.55,ivory);
      panel(13.4,y,.47,13,.38,ivory);
    }
    panel(12.3,54.5,7,1.55,1,"#42615a");
  }
  drum(58,15,1.7,iron);
  k.cylinder(x,64,z,2.7,15.6,11,"#486a66",8,Math.PI/8);
  drum(70,3,1.7,iron);
  k.ball(x,72,z,1.6,1.6,1.6,gold);
}
// Raised shop lettering. The strokes share the same mesh batch as the
// surrounding woodwork, so they catch the low sun and cast little shadows.
const bakeryLetters = {
  P: [[0,0, 0,6, 3,6, 4,5, 4,4, 3,3, 0,3]],
  A: [[0,0, 1.65,6, 2.35,6, 4,0], [.55,2, 3.45,2]],
  N: [[0,0, 0,6, 4,0, 4,6]],
  D: [[0,0, 0,6, 2.5,6, 4,4.5, 4,1.5, 2.5,0, 0,0]],
  E: [[4,6, 0,6, 0,0, 4,0], [0,3, 3.4,3]],
  S: [[4,6, 1,6, 0,5, 0,4, 1,3, 3,3, 4,2, 4,1, 3,0, 0,0]],
  L: [[0,6, 0,0, 4,0]],
};

function breadSign(k, x, z) {
  const enamel = "#872d24", butter = "#eed69a";
  k.box(x,25,z,67,10,1.8,oak);
  k.box(x,25,z+1,66,9.2,.48,enamel);
  for (const s of sides) {
    k.box(x,25+s*4.45,z+1.31,65,.47,.42,gold);
    k.box(x+s*27,23.1,z-3.3,1.1,1.1,6,oak);
    k.beam(x+s*27,27,z-.6,x+s*27,25,z-6.8,1,oak);
    // Golden rolls with three scored lines, like the ones on the counter.
    k.ball(x+s*29.4,25,z+1.34,2.73,2.06,.81,"#f7ac46");
    for (let i=-1;i<=1;i++) {
      const u = x+s*29.4+i*1.18;
      k.beam(u-.28,24.35,z+2.02,u+.29,25.82,z+2.02,.37,butter);
    }
  }
  let u = x-25.5;
  for (const letter of "PAN DE SAL") {
    if (letter===" ") { u+=2.5; continue; }
    for (const path of bakeryLetters[letter]) {
      for (let i=2;i<path.length;i+=2) {
        // Slight forward lean, with enough overlap for the mitred corners.
        const a=u+path[i-2]+path[i-1]*.088, b=22+path[i-1];
        const c=u+path[i]+path[i+1]*.088, d=22+path[i+1];
        const angle=Math.atan2(d-b,c-a);
        k.box((a+c)/2,(b+d)/2,z+1.56,Math.hypot(c-a,d-b)+.61,1.11,.72,butter,0,0,angle);
      }
    }
    u+=6;
  }
}

function breadWindow(k, x, front) {
  // Two takeaway hatches share one bakery bay. Keep all stock behind the
  // curb line so the walk from the school and the queue stay clear.
  k.at(x,2,front);
  breadSign(k,0,10.5);
  k.resetOrigin();
  for (const s of sides) {
    const u=x+s*21, z=front+8;
    k.shade(u,z,14,6,.37,.47);
    k.box(u,11.6,front+3.7,21,14,.65,"#432820");
    k.box(u,15.9,front+4.2,20,.75,.9,"#ffaa50");
    k.glass(u,15.4,front+4.25,18,.32,.45,"#ffe2a0");
    k.halo(u,13.45,z,11,"#edb46f");
    k.box(u,4.5,z,21,8.1,7.1,"#bd6240");
    for (let i=-3;i<=3;i++) k.box(u+i*2.9,4.5,z+3.62,2.7,6,.42,i%2?oak:"#78472b");
    k.box(u,8.5,z,22,1.1,8.3,"#e1ac69");
    k.box(u,9.47,z,20,.81,6.84,oak);
    k.box(u,9.77,z+3.32,20,.97,.66,gold);
    // Some of the morning batch has already gone.
    for (let i=0;i<(s<0 ? 5 : 8);i++) {
      const p=u+(s<0 ? -2.3 : -5.6)+i%4*3.2, q=z+(i<4 ? -1.41 : 1.46);
      k.ball(p,10.68,q,1.59,1.14,1.4,i%3?"#e59539":"#ffc667");
      k.ball(p-.28,11.5,q+.29,.42,.31,.87,"#ffdfa0");
    }
    for (const j of sides) {
      k.box(u+j*10.1,13.1,z+2.66,.55,8.2,.55,oak);
      k.box(u+j*9.82,13.2,z-.28,.45,.48,5.9,gold);
    }
    k.pane(u,11.55,z+2.84,19.8,3.5,"#b2e2df");
    k.box(u,13.25,z+2.7,20.7,.54,.52,gold);
  }
  // Returnable green bottles, and a paper bag folded down at the top.
  for (let i=0;i<4;i++) {
    const u=x-29.8+i*1.5, z=front+6.7;
    k.cylinder(u,11.24,z,.63,.63,2.8,"#28785c",8);
    k.cylinder(u,11.38,z,.66,.66,1.18,"#f25036",8);
    k.cylinder(u,12.93,z,.28,.28,1.41,"#246049",8);
    k.cylinder(u,13.65,z,.34,.34,.24,ivory,8);
  }
  k.box(x+29,12.36,front+7.25,3.4,5.1,3.2,"#b8824d",-.19);
  k.box(x+29,14.9,front+7.25,3.6,.91,3.32,"#e2ad6b",-.19);
  k.box(x+29,12.5,front+8.93,1.9,1.5,.17,"#995137",-.19);
  k.glass(x,17.6,front+6.1,2,1.3,2,"#ffe2a0");
}

// Sewn strips with a slight sag between seams and a scalloped valance.
// One open mesh is shared by the florist's entire canvas canopy.
function canvasStrip() {
  const points=[], faces=[];
  for (let i=0;i<=8;i++) {
    const t=i/8, u=t-.5, sag=Math.sin(t*Math.PI);
    const j=points.length/3;
    points.push(u,3.15,0, u,1.7-sag*.23,.49, u,.14-sag*.11,1,
      u,-.55-sag*.1,1.01, u,-1.28-sag*.82,1+sag*.025);
    if (i) for (let a=j;a<j+4;a++) faces.push(a-5,a-4,a, a,a-4,a+1);
  }
  return surface("Sewn canvas",points,faces);
}
const canvas=canvasStrip();
function shelter(k,x,front,w,index,paint,name) {
  const span=w-3;
  if (index===2) {
    for (let i=-5;i<=5;i++) k.model(canvas,x+i*span/11,21.3,front+2.3,span/11,1,9.9,
      i%2?"#984a3f":"#b35c4e");
    k.box(x,21.3,front+12.1,span,.6,.55,iron);
  } else if (index===1) {
    k.box(x,21.8,front+6.3,span,1.3,12.2,stone);
    k.box(x,22.3,front+12.23,span,1.65,.85,ivory);
    // A woven bamboo sun shade lowered over just one display.
    const u=x-22;
    for (let i=0;i<8;i++) k.box(u,20.8-i*.69,front+11.8,20,.61,.57,i%2?"#a37b49":"#b48c55");
    for (const s of sides) k.box(u+7.6*s,18.5,front+12.16,.39,5.62,.35,oak);
    k.cylinder(u,15.42,front+11.76,.91,.91,21,cedar,8,0,0,Math.PI/2);
  } else {
    // Rain falls away from the wall and into a metal channel.
    const finish=index?"#49716a":"#9e4b38";
    k.box(x,21.6,front+7.2,span,.84,10.8,finish,0,.21);
    for (let i=-5;i<=5;i++) k.box(x+i*span/11,22,front+7.2,.47,.48,10.8,index?"#688982":"#b97b5c",0,.21);
    k.box(x,20.25,front+12.48,span,1.21,.75,iron);
  }
  for (const s of sides) {
    const u=x+s*(span/2-1.6);
    k.beam(u,15.4,front+2,u,20.5,front+11.6,.65,iron);
    k.box(u,20.66,front+7.3,.75,.8,9.9,iron);
  }
  if (index) {
    // The enamel bookshop panel is offset away from the street lantern.
    const u=x-(index===1?12:0);
    const width=[0,31,34,29][index], y=index===2?25.6:26.2, v=front+(index===2?9:4);
    for (const s of sides) k.box(u+s*width*.37,y,v-1.92,.82,4,3,iron);
    k.box(u,y,v,width+2,6.6,1.5,oak);
    k.sign(u,y,v+.81,width,5.65,name,paint,ivory,0,true);
  }
}

function display(k,x,front,side,index) {
  const z=front+6;
  k.shade(x,z,11,6,.37,.47);
  if (index===1) {
    // Books behind the glass, partly sold through along the top shelf.
    const bindings=["#714840","#476869","#c1a378","#825f44","#e0cea6","#435364"];
    for (let j=0;j<3;j++) {
      const y=4.3+j*4.5;
      k.box(x,y,front+4.1,18,.56,3.1,cedar);
      const count=j===2?10+side*2:18;
      for (let i=0;i<count;i++) {
        const u=x+(i-8.5)*.94, h=2.45+Math.sin(i*7.5+j*4+side)*.73;
        const lean=j===2&&i===count-1;
        k.box(u+(lean ? .38 : 0),y+.29+h/2,front+4.36,.88,h,1.84,bindings[(i*5+j+side+6)%6],0,0,lean?-.32:0);
        if (i%4===0) k.box(u,y+.87,front+5.3,.86,.28,.07,ivory);
      }
      if (j===2 && side<0) for (let i=0;i<3;i++) k.box(x+5,y+.7+i*.72,front+4.26,3.6,.71,1.76,bindings[5-i],i*.21-.15);
    }
    k.pane(x,10,front+5.5,18,14,"#8da9a9");
    k.box(x,3.25,front+4,18,1.9,3.1,oak);
  } else if (index===2) {
    // Tin buckets of cut flowers beside the door.
    for (let i=0;i<3;i++) {
      const u=x+(i-1)*5, v=z+(i===1?2.6:0);
      k.cylinder(u,3.35,v,2.34,1.73,5.85,i===2?"#6a786f":"#879a9a",8);
      k.cylinder(u,6.2,v,2.44,2.44,.38,iron,8);
      k.model(spray,u,6,v,2.95,5.4,3.45,"#53754d",i*2);
      for (let j=0;j<6;j++) {
        const a=i+j*2.4, p=u+2.08*Math.sin(a),q=v+2.16*Math.cos(a), y=9.6+Math.sin(j+i)*1.33;
        k.beam(u,5.8,v,p,y,q,.19,"#516844");
        k.model(flowers,p,y,q,1.13,1.26,1.14,[ivory,"#ca6960","#d7a04e"][(i+side+3)%3],a,.51);
      }
    }
  } else {
    // Slatted produce bins, lowered at the front for the customer.
    k.box(x,3.4,z,16,5.9,6.8,"#795334");
    for (const s of sides) {
      k.box(x+s*8,6,z,.7,3.3,7.3,cedar);
      k.box(x,6+s*1.25,z-s*3.3,16,.86,1,cedar);
      k.box(x,4,z+s*3.3,16,.94,1,"#b78850");
    }
    for (let j=0;j<(side===1?13:9);j++) {
      const u=x+(j%5-2)*2.8+Math.sin(j*.71)*.72;
      k.ball(u,7.4+Math.sin(j)*.31,z+Math.floor(j/5)*2.12-2,1.29,1.24,1.28,
        side===1?(j%4?"#a59f56":"#bec162"):(j%3?"#b96b3a":"#d39142"));
    }
    for (let j=0;j<3;j++) k.model(spray,x+Math.sin(j*2.27)*5,8,z+j-1,1.65,1.4,1.4,"#5c7946",j*1.32);
    // Hanging strips of single-serve packets.
    if (side<0) {
      k.box(x,20,z-1.8,14.5,.58,.77,oak);
      for (let i=-2;i<=2;i++) for (let j=0;j<(i===1?2:4);j++) {
        const u=x+i*2.84,y=18.9-j*2.33;
        k.box(u,y,z-1.8,2.62,2.4,.55,["#b76839","#ddd1a7","#566c75","#9e4030","#b4893f"][i+2],i*.11,.06);
        k.box(u,y+.41,z-1.41,1.94,.45,.11,i%2?oak:ivory,i*.11,0,.12);
      }
    }
  }
}

function shop(k,x,z,w,[h,render,paint],index) {
  const front=z+19, name=shopNames[index];
  // The oriel occupies the last 17 units of the grocer's frontage.
  const span=index===3?w-17:w, center=x-(w-span)/2;
  const body=index===0?w-5:w-.4;
  k.box(x,h/2,z,body,h,38,render);
  k.box(x,2.5,z,body+.18,5,39.4,stone);
  k.box(x,26.7,z,body+.2,1.6,39.8,stone);
  k.box(center,13,front+.8,span-1.5,24,2.3,paint);
  k.shade(center,front+3,span*.63,9,.32,.46);

  // Recessed shop door, pull handle and shallow worn threshold.
  k.box(center,11.25,front+2.08,13,21.4,1.1,oak);
  k.glass(center,13.3,front+2.8,11,14.75,.5,"#38555c");
  k.box(center,17.3,front+3.2,11,.78,.6,cedar);
  k.box(center,13.3,front+3.2,.68,15,.6,cedar);
  k.box(center,3.96,front+2.72,11,4.5,.61,paint);
  k.box(center-4.2,10,front+3.6,.48,3.3,.54,gold);
  k.box(center,.79,front+4.18,14,.7,5,stone);
  k.box(center,1.19,front+4.44,10,.14,3.7,"#765738",.04);
  for (const s of sides) {
    const u=center+s*span*.302, post=center+s*(span/2-1.6);
    k.box(post,13,front+2.43,2.9,24,2.6,paint);
    k.box(post,2.6,front+2.6,3.14,5.2,3.4,stone);
    if (index) {
      k.box(u,11.9,front+2.1,span*.28,17.5,1.1,oak);
      k.box(u,11.9,front+2.78,span*.28-1,16,.64,ink);
      k.box(u,16,front+3.2,span*.28,.7,.6,cedar);
      k.box(u,11.9,front+3.2,.65,16,.6,cedar);
      display(k,u,front,s,index);
    }
  }
  const drain=x+(w/2-1.14)*(index===1?1:-1);
  k.box(drain,h/2,front+4.27,.86,h,.86,iron);
  for (const y of [4,17,31,h-5]) k.box(drain,y,front+4.13,1.19,.74,1.36,stone);
  k.beam(drain,2,front+4.25,drain,.95,front+6.6,.85,iron);
  if (index===0) {
    gallery(k,x,h,front,w);
    fourSlopes(k,x,h,z,w,true);
    for (const s of sides) {
      k.at(x+s*body/2,0,z,s*Math.PI/2);
      for (const i of sides) sashWindow(k,i*8.8,40,0,11,13,oak,s===i);
      if (s>0) {
        k.box(0,24,.73,29,5.9,1.6,paint);
        k.box(0,14,.42,18,6,.85,shade);
        for (let i=-2;i<=2;i++) k.box(0,14+i*1.13,1.04,18,.69,1.24,cedar,0,.31);
      }
      k.resetOrigin();
    }
    k.sign(x+body/2+1.62,24,z,28,5.52,name,paint,ivory,Math.PI/2,true);
    breadWindow(k,x,front);
  } else if (index===1) bookseller(k,x,h,z,w);
  else if (index===2) {
    shedRoof(k,x,h,z,w);
    balcony(k,x,front,w);
  } else {
    fourSlopes(k,x,h,z,w,false);
    cornerBay(k,x+w/2-9,front-5,render);
    for (const s of sides) sashWindow(k,center+s*11,39,front,15,15,ivory,s<0);
    k.at(x+w/2-.18,0,z-9,Math.PI/2);
    for (const y of [14,39]) sashWindow(k,0,y,0,11,15,ivory,y>20);
    k.resetOrigin();
  }
  shelter(k,center,front,span,index,paint,name);
  // A lamp under the shelf gives the bakery and grocer a pool of light
  // on their own paving after dusk. No extra scene lights.
  if (index===0 || index===3) {
    k.box(center,20.4,front+8,3.3,.7,2.4,iron);
    k.glass(center,19.7,front+8,2.3,.91,1.55,"#fff0ba");
  }
}

export function shopfronts(k, x, z, parcel, buildings) {
  const built = [];
  for (const {index,x:u,y:v,width:w,bounds} of clearMarketSites(x,z,buildings)) {
    const {left,right,top,bottom} = bounds;
    parcel((left+right)/2,(top+bottom)/2,right-left,bottom-top,()=>{
      // Lay each frontage separately. A new house can take out the corner shop
      // without removing the paving and awnings of its surviving neighbours.
      k.box(u,.18,v+6,w,.36,52,stone);
      shop(k,u,v,w,row[index],index);
      built.push(bounds);
    });
  }
  return built;
}

export function replacesMarket(preview, bays) {
  if (!preview || preview.issue) return false;
  const bounds = buildingBounds(preview, 3);
  return bays.some(bay => intersects(bounds,bay));
}
