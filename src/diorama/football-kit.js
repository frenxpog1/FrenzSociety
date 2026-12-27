// The five players are regulars at the pitch, separate from the town census.
import { clip, printTorso } from "./jersey-print.js";
import { Color } from "../vendor/three.module.min.js";
import * as form from "./anatomy.js";
import { face } from "./wardrobe.js";

const away = {
  shirt:"#b73e2d", shirtShade:"#792b2c", trim:"#f5dfb7", shorts:"#382735",
};
export const squad = [
  { name:"Anka", number:10, gender:"Male", seed:327, hairstyle:4, hair:"#271e1b",
    skin:"#c4865c", skinShade:"#955436", shirt:"#132956", shirtShade:"#0b1937",
    trim:"#ffe09a", shorts:"#10244a", socks:"#173a77", stripe:"#b6e2ff", boots:"#ece9db" },
  { name:"Lito", number:1, gender:"Male", seed:108, hairstyle:0, hair:"#211b20",
    skin:"#aa6b48", skinShade:"#77412f", shirt:"#e9ad2e", shirtShade:"#b0631d",
    trim:"#24334c", shorts:"#1e283a", boots:"#252832" },
  { ...away, name:"Ian", number:2, gender:"Male", seed:227, hairstyle:1,
    hair:"#302721", skin:"#a36340", skinShade:"#683929", boots:"#e2c7a3" },
  { ...away, name:"Nico", number:4, gender:"Male", seed:2150, hairstyle:0,
    hair:"#201d22", skin:"#d39b76", skinShade:"#995a42", boots:"#233445" },
  { ...away, name:"Jojo", number:5, gender:"Male", seed:393, hairstyle:4,
    hair:"#392822", skin:"#b9784d", skinShade:"#7f462b", boots:"#bfa042" },
];

// Heat-pressed numerals, in shirt coordinates.
const cap = [[-.88,.61],[-.56,.92],[.56,.92],[.88,.61],[.45,.51],[-.45,.51]];
const web = [[-.70,-.72],[-.88,-.55],[-.88,.61],[-.45,.51],[-.45,-.51]];
const mirrorX = panel => panel.map(([x,y])=>[-x,y]);
const mirrorY = panel => panel.map(([x,y])=>[x,-y]);
const raise = panel => panel.map(([x,y])=>[x,y+.72]);
const top = raise(cap), left = raise(web), right = mirrorX(left);
const middle = [[-.70,0],[-.45,.21],[.45,.21],[.70,0],[.45,-.21],[-.45,-.21]];
const bottom = mirrorY(top), lowLeft = mirrorY(left), lowRight = mirrorY(right);
const numbers = {
  1:[[[.23,1.64],[-.22,1.64],[-.22,-1.64],[.23,-1.64]],
    [[-.22,1.64],[-.7,1.33],[-.7,.82],[-.22,1.13]]],
  2:[top,right,middle,lowLeft,bottom],
  4:[left,right,middle,lowRight],
  5:[top,left,middle,lowRight,bottom],
};

// The zero has a continuous rounded counter and a little room for the 1.
function ten() {
  const one=numbers[1].map(panel=>panel.map(([x,y])=>[x-.83,y]));
  const edge=(i,inset)=>{
    const angle=i*Math.PI/10;
    const curve=v=>Math.sign(v)*Math.abs(v)**.55;
    return [.62+(.76-inset)*curve(Math.cos(angle)),(1.64-inset)*curve(Math.sin(angle))];
  };
  const zero=Array.from({length:20},(_,i)=>[
    edge(i,0),edge(i+1,0),edge(i+1,.39),edge(i,.39)
  ]);
  return [...one,...zero];
}
numbers[10]=ten();

// A compact stitched name over the back number. Render the strokes into
// the mesh once, so no texture or font needs to load at replay time.
function nameplate(back) {
  const A=[[0,0,.19,.55],[.19,.55,.38,0],[.07,.2,.31,.2]];
  const N=[[0,0,0,.55],[0,.55,.38,0],[.38,0,.38,.55]];
  const K=[[0,0,0,.55],[0,.23,.36,.55],[.11,.32,.38,0]];
  [A,N,K,A].forEach((letter,i)=>{
    const x=1.06-.58*i, y=5.17-.032*(i-1.5)**2;
    for(const [u,v,r,s] of letter) {
      const f=.046/Math.hypot(u-r,v-s), dx=(s-v)*f, dy=(r-u)*f;
      back.push([[x-u+dx,y+v+dy],[x-u-dx,y+v-dy],[x-r-dx,y+s-dy],[x-r+dx,y+s+dy]]);
    }
  });
}

// Navy yoke, shaded blue hoops and a sky-blue and white shield. Two
// small gold stars sit above the badge on this 2014-style away strip.
function argentinaKit(p,front,back) {
  nameplate(back);
  const [navy,blue,royal,sky,white,gold]=[p.shirt,"#153970","#17498f",p.stripe,"#fcfbef",p.trim].map(hex=>new Color(hex));
  const rect=(l,b,r,t)=>[[l,b],[r,b],[r,t],[l,t]];
  const shield=[[.67,5.51],[1.45,5.51],[1.39,4.87],[1.06,4.66],[.73,4.87]];
  const badge=[[shield,gold,.031],[rect(.8,4.97,1.32,5.4),sky,.05],
    [rect(.99,4.97,1.13,5.4),white,.066]];
  for(const x of [.87,1.25]) {
    for(let i=0;i<5;i++) {
      const point=j=>[x+.134*Math.sin(j*Math.PI*.4),5.72+.134*Math.cos(j*Math.PI*.4)];
      badge.push([[[x,5.72],point(i),point(i+2)],gold,.04]);
    }
  }
  const piping=[];
  for(const s of [-1,1])for(const offset of [0,.17,.34]) {
    piping.push([[s*.85,6.57-offset],[s*2.19,6.06-offset],
      [s*2.19,5.96-offset],[s*.85,6.47-offset]]);
  }
  // Clip borders on the actual shirt folds so stripes stay horizontal
  // even where the material gathers above the shorts.
  const hoops=[[rect(-3,4.72,3,5.64),blue],[rect(-3,2.82,3,3.73),royal],
    [rect(-3,.85,3,1.84),blue],[rect(-3,-.56,3,.07),blue]];
  return printTorso("Football jersey "+p.number,(tri,add,x,y,z)=>{
    add(tri,z<0&&y<5.55?blue:navy);
    if(z>0)for(const [shape,dye] of hoops) add(clip(tri,shape),dye,.011);
    if(Math.abs(z)<.39)return;
    for(const print of z<0?back:front) add(clip(tri,print),gold,.032);
    if(y>5.15)for(const shape of piping) add(clip(tri,shape),white,.023);
    if(z>0&&x>0&&y>4)for(const [shape,dye,lift] of badge) add(clip(tri,shape),dye,lift);
  });
}

// Bake each shirt only on its first close-up. Shared anatomy remains untouched.
const shirts = new Map();
function printShirt(p) {
  const base=new Color(p.shirt), seam=new Color(p.shirtShade), ink=new Color(p.trim);
  const front=[], back=[];
  // The camera sees the reverse of the local x-axis from the back.
  for (const panel of numbers[p.number]) {
    back.push(panel.map(([x,y])=>[-x,y+(p.number===10?3.12:3.58)]));
    front.push(panel.map(([x,y])=>[x*.54,y*.54+(p.number===10?3.96:3.34)]));
  }
  if (p.number===10) return argentinaKit(p,front,back);
  const shield=[[.68,5.45],[1.34,5.45],[1.3,4.97],[1.01,4.71],[.72,4.97]];
  const crest=[[.82,5.17],[1.01,5.36],[1.2,5.17],[1.01,4.98]];
  front.push(shield);
  for (const s of [-1,1]) {
    front.push([[0,5.62],[s*.88,6.49],[s*.68,6.49],[0,5.91]]);
    back.push([[s*.79,6.35],[s*2.27,5.82],[s*2.22,5.64],[s*.85,6.18]]);
  }
  return printTorso("Football jersey "+p.number,(tri,add,x,y,z)=>{
    // A dark stretch insert under each arm and the narrow bound hem.
    const panel=tri.every(v=>Math.abs(v[5])<.45) && y<5.36;
    add(tri,y<-.46?ink:panel?seam:base);
    if(y<1.1 || Math.abs(z)<.48) return;
    const lo=Math.min(tri[0][1],tri[1][1],tri[2][1]);
    const hi=Math.max(tri[0][1],tri[1][1],tri[2][1]);
    for (const print of z<0?back:front) {
      if (print.every(v=>v[1]<lo) || print.every(v=>v[1]>hi)) continue;
      add(clip(tri,print),ink,.027);
    }
    if(z>0 && x>0 && y>4) add(clip(tri,crest),seam,.05);
  });
}

export function jersey(k,p,close) {
  if (close && !shirts.has(p.number)) shirts.set(p.number,printShirt(p));
  k.model(close?shirts.get(p.number):form.torso,0,0,0,1,1,1,close?"#ffffff":p.shirt);
  k.model(form.neck,0,6.1,0,1,1,1,p.skinShade);
  k.model(form.collar,0,6.6,-.06,1.12,.72,1.10,p.stripe||p.trim);
  if (close) k.model(form.collar,0,6.75,-.06,1.01,.31,1.06,p.shirtShade);
}

// Apply a close shave as a shadow on the existing cheek and chin topology.
// Feather it under the lower lip and up towards the sideburns.
function stubble() {
  const mesh=form.faceMesh.clone();
  const {position,normal,color}=mesh.attributes;
  const clamp=v=>Math.min(1,Math.max(0,v));
  for(let i=0;i<position.count;i++) {
    const x=Math.abs(position.getX(i)), y=position.getY(i), z=position.getZ(i);
    const lip=clamp((.84+y)*8)*clamp((.52-x)*8);
    const density=clamp((x*x*.68-.77-y)*4)*(1-lip);
    const fade=1-density*(.78+.038*Math.sin(77*x+29*y+42*z));
    color.setXYZ(i,color.getX(i)*fade,color.getY(i)*fade,color.getZ(i)*fade);
    const offset=density*.016-.002;
    position.setXYZ(i,position.getX(i)+normal.getX(i)*offset,
      y+normal.getY(i)*offset,z+normal.getZ(i)*offset);
  }
  const src=mesh.index.array, indices=[];
  for (let j=0;j<src.length;j+=3) {
    const tri=[src[j],src[j+1],src[j+2]];
    if (tri.every(i=>position.getY(i)<.12)) indices.push(...tri);
  }
  mesh.setIndex(indices);
  mesh.name="Five o'clock shadow";
  return mesh;
}
const jaw=stubble();

export function footballFace(k,p,t,close,mood,speaking=false) {
  // Desynchronise glances and blinks. The short curls sit over the hairline,
  // clear of his eyebrows even when he tucks his chin to check the ball.
  const hero=p===squad[0];
  const width=hero ? .95 : p===squad[2] ? .9 : 1;
  k.joint(0,0,0,0,0,0,width,1,.99);
  face(k,p,t+p.number*.367,close,mood,speaking,false,false,p);
  if (hero && close) {
    k.model(jaw,0,-.046,0,1.04,.971,1.01,p.skin);
    for (const s of [-1,1])
      k.model(form.detail,.164*s,-.728,1.161,.207,.039,.056,"#794c36",s*.26,0,-s*.25);
    k.model(form.lock,-.46,1.17,.99,.38,.71,.51,"#302219",.23,.35,-.96);
    k.model(form.lock,.19,1.31,.69,.42,.83,.61,p.hair,.39,.29,-1.05);
    k.model(form.lock,.69,1.1,.55,.34,.64,.56,"#34251e",.62,.18,-.77);
    k.model(form.lock,.46,.91,1.14,.15,.46,.18,p.hair,.12,.06,-.6);
  }
  k.endJoint();
}
