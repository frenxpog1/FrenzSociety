// The two pickup kits have individual cuts and colour blocking. All lettering
// is baked once into the fabric, so the reverse of the 7 reads correctly.
import { Color, BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";
import * as form from "./anatomy.js";
import { clip, printTorso } from "./jersey-print.js";
import { leather } from "./court.js";

export const kiko={name:"Kiko",gender:"Male",seed:243,hairstyle:1,hair:"#251a1a",skin:"#b97145",skinShade:"#85462c",shirt:"#f8b33a",trim:"#712537",second:"#fff1c9",shorts:"#802838",shoes:"#ba3d24"};
export const jun={name:"Jun",gender:"Male",seed:519,hairstyle:0,hair:"#211c1d",skin:"#d79463",skinShade:"#a76645",shirt:"#1d497d",trim:"#f4e9d8",second:"#58afbb",shorts:"#172e4b",shoes:"#1a354e"};
const chalk="#fff0d9";
const shirts=new Map();
const seven=[
  [[-.96,1.6],[.96,1.6],[.96,1.1],[-.96,1.1]],
  [[.95,1.11],[.35,1.11],[-.72,-1.61],[-.08,-1.61]]
];
const eleven=[-.54,.54].flatMap(x=>[
  [[x-.17,1.6],[x+.31,1.6],[x+.31,-1.61],[x-.17,-1.61]],
  [[x-.17,1.6],[x-.52,1.3],[x-.52,.87],[x-.17,1.06]]
]);
function singlet(p) {
  const [main,ink,piping,skin]=[p.shirt,p.trim,p.second,p.skin].map(hex=>new Color(hex));
  const fronts=[],backs=[];
  for(const shape of p===kiko?seven:eleven){
    fronts.push([shape.map(([x,y])=>[x*.74,3.05+y*.74]),ink]);
    backs.push([shape.map(([x,y])=>[-x,3.12+y]),ink]);
  }
  for (const side of [-1,1]) {
    // Raglan binding, a double welt around the neckline and a split side panel.
    const flip=shape=>shape.map(([x,y])=>[x*side,y]);
    fronts.push([flip([[0,5.35],[1,6.56],[1.15,6.56],[0,5.08]]),ink],
      [flip([[0,5.35],[1,6.56],[0,6.68]]),skin]);
    backs.push([flip([[0,5.85],[1.04,6.61],[1.2,6.61],[0,5.64]]),ink]);
    for (const set of [fronts,backs]) {
      // Carry the binding across the side seam. Clipping all the way to
      // the outside of the mesh avoids exposed triangles down the ribs.
      set.push([flip([[1.49,-.6],[3,-.6],[3,4.22],[1.7,3.57]]),ink],
        [flip([[1.38,-.6],[1.49,-.6],[1.7,3.57],[1.58,3.51]]),piping],
        [flip([[1.44,6.62],[1.66,6.62],[2.17,4.45],[1.99,4.33]]),ink],
        [flip([[1.66,6.62],[3,6.62],[3,4.45],[2.17,4.45]]),skin]);
    }
  }
  // Sewn diamond patch and two shoulder bars.
  fronts.push([[[.8,4.86],[1.1,5.16],[1.4,4.86],[1.1,4.56]],ink],
    [[[-1.38,5.02],[-.81,4.94],[-.81,4.81],[-1.38,4.89]],ink]);
  return printTorso("Banwa singlet · "+p.name,(tri,add,x,y,z)=>{
    // Dark moisture at the nape, sternum and armpits stays on the cloth
    // as it folds. The print keeps its original colour.
    const wet=tri.map(([u,v,w,a,b,c,l])=>{
      const neck=Math.exp(-.84*u*u-.65*(v-5.75)**2);
      const back=w<0?.18*Math.exp(-2*u*u-.36*(v-3.79)**2):0;
      return [u,v,w,a,b,c,l*(1-.29*neck-back)];
    });
    add(wet,main);
    if(y<.05)add(clip(tri,[[-3,-.6],[3,-.6],[3,-.27],[-3,-.27]]),ink,.006);
    for(const [panel,dye] of z>0?fronts:backs) {
      if (panel.every(([u])=>u<x-.84)||panel.every(([u])=>u>x+.84))continue;
      add(clip(tri,panel),dye,.026);
    }
  });
}

// A single folded hem travels with the thigh. Its woven stripes share
// vertices with the shorts instead of intersecting a second cuff mesh.
const hems=new Map();
export function shortsLeg(k,p,from,to) {
  if(!hems.has(p)) {
    const pos=[],normal=[],tint=[],indices=[];
    const sections=[[.11,.81],[-.09,1.11],[-.52,1.17],[-.81,1.12],[-.84,1.12],
      [-.86,1.13],[-.95,1.13],[-.975,1.12],[-1,1.09],[-1,.82]];
    const bands=[p.shorts,p.shorts,p.shorts,p.second,p.shorts,p.shirt,p.shorts,p.shorts,p.shorts];
    for(let i=0;i<bands.length;i++) {
      const dye=new Color(bands[i]), start=pos.length/3;
      for(let j=0;j<=20;j++) {
        const a=Math.PI*j/10, x=Math.sin(a), z=Math.cos(a);
        for(const [y,r] of sections.slice(i,i+2)) {
          const fold=.024*Math.cos(7*a+1.2*y)+.019*Math.sin(5*a-y);
          const shade=(1+.96*fold-.17*Math.max(0,1+3*y))*(i===8?.48:1);
          pos.push(x*(r+fold),y+.017*x,z*(r+fold)*1.08);
          normal.push(x,-.14,z);
          tint.push(dye.r*shade,dye.g*shade,dye.b*shade);
        }
        const q=start+2*j;
        if(j)indices.push(q-2,q-1,q,q-1,q+1,q);
      }
    }
    const mesh=new BufferGeometry();
    mesh.name="Court shorts · "+p.name;
    for(const [attr,values] of [["position",pos],["normal",normal],["color",tint]])
      mesh.setAttribute(attr,new Float32BufferAttribute(values,3));
    mesh.setIndex(indices);
    hems.set(p,mesh);
  }
  k.limb(hems.get(p),from,to,1,"#ffffff");
}

export function basketballJersey(k,p,close) {
  if(close&&!shirts.has(p))shirts.set(p,singlet(p));
  k.model(close?shirts.get(p):form.torso,0,0,0,1.02,1,1,close?"#ffffff":p.shirt);
  k.model(form.neck,0,6.03,0,1,1,1,p.skinShade);
  k.model(form.collar,0,6.54,-.09,1.12,.63,1.15,p.trim);
  for(const s of [-1,1]) k.model(form.detail,s*2.33,5.45,.02,.76,.81,.82,p.skin);
}

export function sneaker(k,p,s,close){
  k.model(form.shoe,0,-.79,0,1.03,1,1,p.shoes);
  k.model(form.shoe,0,-.79,0,1.07,.27,1.04,chalk);
  if(!close)return;
  k.model(form.shoe,0,-.79,0,1.08,.096,1.045,"#573933");
  k.cylinder(0,.11,-.09,.64,.69,.72,p.shoes,14);
  k.cylinder(0,.48,-.09,.635,.643,.14,p.second,14);
  k.model(form.detail,0,.18,.5,.415,.44,.18,p.trim,0,-.3);
  for(let i=0;i<4;i++){
    const y=.18-.125*i,z=.56+.207*i;
    k.beam(-.36,y,z,.36,y+.023,z+.09,.073,chalk);
  }
  for(const d of [-1,1]){
    k.beam(d*.69,-.41,.2,d*.65,-.26,1.17,.129,p.second);
    k.beam(d*.69,-.41,.2,d*.61,-.07,-.19,.15,p.second);
  }
}

// Four inset channels. The two returning curves bow apart as they approach
// the valve. Build ribbons on the sphere so they don't stand proud like wire.
function channels(){
  const pos=[],normal=[],tri=[];
  function strip(path){
    const start=pos.length/3;
    for(let i=0;i<=64;i++) {
      const t=2*Math.PI*i/64;
      for(const d of [-.033,.033]){
        const direction=path(t,d);
        pos.push(...direction.map(c=>c*1.004));
        normal.push(...direction);
      }
      if(i) {
        const j=start+2*i;
        tri.push(j-2,j-1,j,j-1,j+1,j);
      }
    }
  }
  const band=(t,a)=>[Math.cos(t)*Math.cos(a),Math.sin(t)*Math.cos(a),Math.sin(a)];
  strip((t,d)=>band(t,-d));
  strip((t,d)=>[0,2,1].map(i=>band(t,d)[i]));
  for(const s of [-1,1])strip((t,d)=>band(t,s*(.77+.36*Math.cos(2*t))-d));
  const mesh=new BufferGeometry();
  mesh.setAttribute("position",new Float32BufferAttribute(pos,3));
  mesh.setAttribute("normal",new Float32BufferAttribute(normal,3));
  mesh.setIndex(tri);
  return mesh;
}
const grooves=channels();
export function gameBall(k,r,close) {
  k.model(leather,0,0,0,r,r,r,"#d76727");
  if(close)k.model(grooves,0,0,0,r,r,r,"#311e1b");
}
