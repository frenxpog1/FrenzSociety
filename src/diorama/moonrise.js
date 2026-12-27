// The promenade looks north across an outdoor dance floor. The booth, stage
// lights and bass cabinets stand behind the last row of dance positions.
import * as T from "../vendor/three.module.min.js";
import { BPM, clubOpen, doorGuard, lineSpots } from "../nightlife.js";
import { makeKit } from "./kit.js";
import { spray } from "./foliage.js";

const ink = "#132134", petrol = "#165158", teal = "#267b78", brass = "#e2a557";
const cedar = "#895335", shell = "#fae3b5", black = "#101425";
const sides = [-1, 1], pi = Math.PI;

function speaker(k, x) {
  k.box(x, 16, -43, 16, 30, 14, ink);
  k.box(x, 16, -35.9, 15, 29, .6, black);
  for (const [y,r] of [[9,6.3],[22,4.6]]) {
    for (const [dz, size, paint] of [[0,1,brass],[.35,.93,"#3a3349"],[.75,.8,black],[1,.43,"#48405b"]])
      k.cylinder(x,y,-35.3+dz,r*size,r*size,.62,paint,24,0,pi/2);
    k.ball(x, y, -34, r*.28, r*.28, .8, "#202138");
  }
  for (const s of sides) {
    k.box(x+s*7.5,16,-35.36,.63,30,.84,"#517675");
    for (const y of [2.2,29.8]) k.box(x+s*6.9,y,-35.1,2,2,.9,brass);
  }
  k.box(x,28,-35.25,7,1.8,.63,"#384151");
}

function palms(k,x,z,h) {
  k.cylinder(x,4,z,6,4.7,8,petrol,12);
  k.cylinder(x,8,z,6.3,6.3,1,brass,12);
  k.cylinder(x,4+h/2,z,.9,1.45,h-6,cedar,9);
  for (let i=0;i<13;i++) {
    const a=i*2.4, r=h*(.29+.12*Math.sin(3*i));
    const u=x+Math.sin(a)*r*.57, v=z+Math.cos(a)*r*.57;
    const y=h+Math.sin(i*2)*h*.1;
    k.model(spray,u,y,v,r*.49,r*.52,r,["#368174","#579348","#237265"][i%3],a,i%2?.43:-.18);
    k.beam(x,h,z,u,y+r*.18,v,.56,"#739252");
  }
}

function booth(k) {
  // A curved brass grille in front of the decks. Leave an aisle at x=21.
  k.box(0,6,-41,34,11,10,ink);
  k.box(0,11.5,-41,35,.9,11,brass);
  for (let i=-9;i<=9;i++) {
    const z=-35.5+.88*Math.cos(i*.17);
    k.box(i*1.74,6,z,1.35,9.8,1.79,i%2 ? petrol : teal);
    k.box(i*1.74,6,z+1,.28,9.7,.32,brass);
  }
  for (const s of sides) {
    k.cylinder(10*s,12.1,-42,4.16,4.16,.32,black,24);
    k.cylinder(10*s,12.32,-42,1.15,1.15,.12,s>0 ? "#ef7866" : "#55cec6",16);
    k.beam(14*s,12.55,-44,12*s,12.55,-41,.35,shell);
  }
  k.box(0,12.07,-42,9,.26,7,black);
  for (let i=-2;i<=2;i++) {
    k.box(1.7*i,12.29,-43, .23,.19,3.7,"#778996");
    k.box(1.7*i,12.5,-43+Math.sin(i*4),1.1,.42,.48,shell);
    for (const z of [-41,-39.9]) k.cylinder(1.7*i,12.35,z,.39,.39,.55,brass,8);
  }
}

function terrace(k,s) {
  // Walnut banquettes, two bistro tables, lime sodas, and a string of bulbs.
  k.box(80*s,7,7,5,14,99,petrol);
  k.box(80*s,14,7,5.1,1,99,brass);
  for (const z of [-10,28]) {
    k.box(76*s,3.6,z,9,6,29,cedar);
    for (let i=-1;i<=1;i++) {
      k.box(76*s,7,z+i*9.4,9.4,2.6,9.21,"#bc5555");
      k.box(79*s,11.5,z+i*9.4,3.7,7,9.25,"#953b4d");
    }
    k.cylinder(66*s,5,z,.91,1.32,10,brass);
    k.cylinder(66*s,9.6,z,6,6,1.15,cedar,24);
    k.cylinder(66*s,10.22,z,5.5,5.5,.32,shell,24);
    for (const i of sides) {
      k.cylinder(66*s,11.9,z+2.24*i,1.1,.83,3, i>0?"#ff9363":"#76c2b5",9);
      k.box(66*s,13.5,z+2.24*i,.25,3,.25,shell,0,i*.25);
    }
  }
  for (const [z,h] of [[-48,42],[9,27],[54,19]]) palms(k,s*74,z,h);
  for (const z of [-43,53]) {
    k.cylinder(82*s,18,z,.61,.91,35,brass);
    k.ball(82*s,36,z,1.35,1.4,1.35,shell);
  }
  for (let i=0;i<10;i++) {
    const p = j => [82*s, 35-7*Math.sin(pi*j/10), -43+9.6*j];
    k.beam(...p(i),...p(i+1),.38,ink);
    const [x,y,z]=p(i);
    k.box(x,y-1,z,.65,2.1,.65,ink);
    k.glass(x,y-2.48,z,1.32,1.72,1.32,"#ffe4b6");
    k.halo(x,y-2.5,z,8,"#ffba58");
  }
}

// A carpet and gently sagging velvet ropes frame the guest list. Both
// ends are open so the next arrival can walk in from the promenade.
const ropeZ = lineSpots[0][1] + 6;
const posts = [2, 33, 64];
function entrance(k) {
  const z = doorGuard.y;
  k.box(27,1.04,z,79,.12,12,"#62293d");
  for (const edge of [-1,1]) k.box(27,1.13,z+edge*5.36,78,.08,.28,brass);
  for (const x of posts) {
    k.cylinder(x,1.34,ropeZ,1.68,2,.52,brass,16);
    k.cylinder(x,1.98,ropeZ,.55,1.39,.87,petrol,12);
    k.cylinder(x,5.75,ropeZ,.32,.43,7.6,brass,10);
    k.cylinder(x,9.34,ropeZ,.74,.74,.9,brass,12);
    k.ball(x,10.56,ropeZ,.94,.94,.94,brass);
  }
  for (let i=1;i<posts.length;i++) {
    const start = posts[i-1], length = posts[i]-start;
    const point = t => [start+length*t, 9.32-12*t*(1-t), ropeZ];
    for (let j=0;j<12;j++)
      k.beam(...point(j/12), ...point((j+1)/12), .88, j===0 || j===11 ? brass : "#d5224b");
  }
  // A brass-capped welcome stand with a frosted lamp on the guard's left.
  const x = doorGuard.x-8;
  k.box(x,5.6,z,5.5,9,6,petrol);
  for (const dx of [-2,0,2]) k.box(x+dx,5.6,z+3,.32,8,.38,brass);
  for (const y of [1.42,10.22]) k.box(x,y,z,6.3,.71,6.6,brass);
  k.cylinder(x,12.1,z,1.1,1.1,3,ink,12);
  k.glass(x,14.16,z,3,3.6,3,shell);
  k.cylinder(x,16,z,1.22,2.52,1.21,brass,8);
}

// A stepped bandstand with a backlit rising moon and fan-shaped brass ribs.
// All of the solid pieces enter the existing instanced town geometry pools.
export function buildMoonrise(k) {
  k.box(0,.35,0,172,.7,124,ink);
  for(let i=-14;i<=14;i++) k.box(5.83*i,.8,0,5.66,.34,123,i%2?"#915946":"#a56546");
  for (const z of [-26,46]) k.box(0,1,z,119,.25,1.36,brass);
  for (const s of sides) k.box(s*59.5,1,10,1.36,.25,73,brass);
  k.box(0,.93,10,118,.09,71,ink);
  for(const s of sides) {
    for(let i=0;i<3;i++) {
      const x=s*(70-8*i),h=29+7*i;
      k.box(x,h/2,-55,10,h,9,petrol);
      k.box(x,h,-55,10.7,1.3,10,brass);
      for(const dx of [-3,0,3]) k.box(x+dx,h/2,-50.4,1.1,h-1,.8,teal);
    }
    for (const i of [0,1]) {
      const h=41+i*5;
      k.box(s*(43-i*5),h/2,-55,6,h,11,teal);
      k.box(s*(43-i*5),h,-55,6.3,1.05,12,brass);
      k.box(s*(43-i*5),h/2,-49.1,.83,h,.92,brass);
    }
    speaker(k,54*s);
    terrace(k,s);
    for(let i=0;i<4;i++) {
      const x=s*(24+2.7*i);
      k.box(x,8,-51,2.3,14,5,cedar);
      k.box(x,15,-51,2.3,1,5.3,brass);
    }
  }
  k.box(0,20,-57,82,40,7,ink);
  k.cylinder(0,35,-56,24,24,5,petrol,48,0,pi/2);
  k.cylinder(0,35,-53.2,22.7,22.7,.8,brass,48,0,pi/2);
  k.cylinder(0,35,-52.6,22,22,.64,ink,48,0,pi/2);
  for(let i=1;i<22;i++){
    const a=i*pi/22;
    k.beam(0,35,-51.93,21*Math.cos(a),35+21*Math.sin(a),-51.93,.48,brass);
  }
  k.cylinder(0,36,-51.45,14.5,14.5,.64,"#ca6759",48,0,pi/2);
  for (const i of [-1,1]) for(let j=0;j<8;j++)
    k.beam(i*(8+j*3.8),2,-53,i*35.7,14+j*3.35,-53,1.08,j%2?teal:brass);
  k.box(0,33.5,-49.2,79,12.6,5.6,petrol);
  k.box(0,33.5,-46.2,76.5,11.6,1,brass);
  k.sign(0,33.5,-45.53,75.5,10.42,"M O O N R I S E","#122335","#ffefca");
  for (const s of sides) {
    k.box(s*44,32.5,-43,6,6,7,ink,0,-.53);
    k.cylinder(s*44,31.25,-40.3,2.8,2.8,3,black,16,0,2.12);
  }
  booth(k);
  entrance(k);
}

// Light cues are local to one lot. No meshes, shader programs or textures
// are created during playback. A shared tint batch carries the moving accents.
export function clubLights(group, materials) {
  const neon = new T.MeshBasicMaterial();
  const glow = new T.MeshBasicMaterial({
    map:materials.light.map, transparent:true, opacity:.45, depthWrite:false, blending:T.AdditiveBlending,
  });
  const rig = makeKit({...materials,paint:neon,light:glow},true);
  group.add(rig.group);
  const columns = 10, rows = 6;
  const tiles = new T.InstancedMesh(new T.BoxGeometry(11.45,.07,11.35), new T.MeshBasicMaterial(), columns*rows);
  tiles.userData.surface = true;
  group.add(tiles);
  const matrix = new T.Matrix4();
  for(let j=0;j<rows;j++) for(let i=0;i<columns;i++) {
    tiles.setMatrixAt(j*columns+i,matrix.makeTranslation((i-4.5)*11.72,.999,(j-2.5)*11.64+10));
  }
  const colors = ["#136b81","#2ca9ac","#504590","#a35287","#db716e","#524481"].map(c=>new T.Color(c));
  const off = new T.Color("#335157"), tint = new T.Color();
  // Soft translucent shafts fade into projected pools. Two real, short-range
  // point lights put the same colours on faces and clothes as they pass.
  const heads = sides.map(s=>{
    const hue = s===-1 ? "#fc72a1" : "#5ae8ff";
    const geometry = new T.CylinderGeometry(.84,12,1,24,1,true);
    const rgb = [], paint = new T.Color(hue);
    const pos = geometry.getAttribute("position");
    for(let i=0;i<pos.count;i++) paint.toArray(rgb,i*3);
    for(let i=0;i<pos.count;i++) if(pos.getY(i)<0) rgb.fill(0,i*3,i*3+3);
    geometry.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
    const beam = new T.Mesh(geometry,new T.MeshBasicMaterial({
      transparent:true, blending:T.AdditiveBlending, opacity:.38,
      vertexColors:true, depthWrite:false, side:T.FrontSide,
    }));
    beam.userData.surface = true;
    const light = new T.PointLight(hue, 0, 81, 2);
    group.add(beam,light);
    return {s,hue,beam,light,origin:new T.Vector3(s*44,30.3,-38.6)};
  });
  const boothLamp = new T.PointLight("#ffce88",0,58,2);
  boothLamp.position.set(0,29,-31);
  group.add(boothLamp);
  const target = new T.Vector3(), aim = new T.Vector3(), up = new T.Vector3(0,1,0);
  group.addEventListener("removed",()=>{neon.dispose();glow.dispose()});
  let lastActive;
  return function cue(state, visible, reduce = false, bass = null) {
    const open = clubOpen(state.hour);
    const live = open && visible;
    rig.group.visible=live;
    if(!live && lastActive===open) return;
    lastActive=open;
    const beat = !open || reduce ? 0 : (state.activitySeconds || 0) * BPM/60;
    const phase = beat*pi/4;
    const pulse = reduce ? .5 : bass ?? (.5+.5*Math.cos(beat*2*pi));
    for(let j=0;j<rows;j++) for(let i=0;i<columns;i++) {
      // Diagonal waves travel over the grid, leaving space between highlights.
      const t = i*.49+j*.65+phase*.61, n = Math.floor(t);
      const shine = .5+.5*Math.cos(i*1.36+j*.76-phase*2);
      if(open) tint.copy(colors[n%6]).lerp(colors[(n+1)%6],t-n)
        .multiplyScalar(.48+.43*shine+.12*pulse);
      else tint.copy(off).multiplyScalar((i+j)%2 ? .77 : 1);
      tiles.setColorAt(j*columns+i,tint);
    }
    tiles.instanceColor.needsUpdate=true;
    boothLamp.intensity = open ? 2050 : 0;
    rig.start();
    for (const {s,hue,beam,light,origin} of heads) {
      beam.visible=open;
      light.intensity=open ? 2910+270*pulse : 0;
      if(!open) continue;
      target.set(s*(12+25*Math.sin(.73*phase+s)),1.1,11+18*Math.cos(.64*phase+s*2));
      aim.subVectors(origin,target);
      beam.position.lerpVectors(origin,target,.5);
      beam.scale.y=aim.length();
      beam.quaternion.setFromUnitVectors(up,aim.normalize());
      light.position.set(target.x,33,target.z+9);
      rig.poolOfLight(target.x,target.z,46,39,1.09,hue);
      rig.ball(origin.x,origin.y,origin.z,2.35,2.1,1.72,hue);
      rig.halo(origin.x,origin.y,origin.z,24,hue);
      rig.box(s*59.5,1.18,10,.55,.24,72,hue);
      for (let i=0;i<7;i++) {
        const h=2+7*(.5+.5*Math.sin(phase*3+i*.91+s)) + 4*pulse;
        rig.box(s*(23.3+i*1.93),1+h/2,-47.75,1.4,h,.7,i<4 ? "#6be6cc" : "#ffa56e");
      }
      for(const y of [27.56,39.5]) {
        rig.box(19.65*s,y,-45.56,39.3,.43,.54,"#ffb471");
        rig.halo(23*s,y+2,-40.1,12,"#e47f35");
      }
      for(let i=0;i<5;i++) {
        const x=s*(39.8+i*1.64);
        rig.box(x,16,-48.38,.72,22-i*2,.63,i%2 ? "#f59870":"#ffc774");
      }
      for (let i=0;i<6;i++) {
        const a=phase*.9+i*2*pi/6;
        rig.poolOfLight(s*(32+18*Math.cos(a)),14+27*Math.sin(a),5,4,1.12,"#fed697");
      }
      rig.box(s*29.5,1.19,46,59,.22,.6,hue);
    }
    if(open) {
      const x = doorGuard.x-8, z = doorGuard.y;
      rig.ball(x,14.2,z,1.52,1.8,1.52,"#ffdc8a");
      rig.halo(x,14.2,z,17,"#ffad4b");
      rig.poolOfLight(doorGuard.x,z,30,21,1.19,"#ffa655");
      for (const post of posts) {
        rig.ball(post,10.95,ropeZ+.34,.55,.49,.53,"#ffe99c");
        rig.halo(post,10.95,ropeZ+.8,6,"#ffb14d");
      }
      for(const side of sides) {
        const angle = beat*pi/2 + side;
        // Cue stickers of turning records.
        rig.cylinder(10*side+2.7*Math.cos(angle),12.32,-42+2.7*Math.sin(angle),.36,.36,.13,shell,8);
      }
      rig.cylinder(0,36,-50.97,14.5,14.5,.42,"#ff8868",48,0,pi/2);
      rig.halo(0,47,-45,17,"#ff754b");
      // Tiny glints of light moving over the back wall and the terrace.
      // Their small arcs follow the prism wheel, well above the dancers.
      for (const s of sides) {
        for (let i=0;i<6;i++) {
          const a=phase*.59 + i*2.4;
          const x=s*(27+6*Math.cos(a)), y=21+5*Math.sin(a);
          const size=.42+.35*Math.cos(a*2);
          rig.ball(x,y,-52.1,size,size,.51,i%2 ? "#fff092" : "#87ffff");
        }
        for (const z of [-10,28]) {
          rig.poolOfLight(66*s,z,30,27,10.57,"#fb984b");
          rig.ball(66*s,12.12,z,.68,1.57,.68,"#ffcb62");
          rig.halo(66*s,12.5,z,13,"#ff9e45");
        }
        for(const i of [-1,1]) {
          const x=s*54, y=i===1?22:9;
          const r=i===1?4.49:6.14;
          rig.cylinder(x,y,-35.38,r+.15,r+.15,.21,s===1?"#5bd5ea":"#ff7993",24,0,pi/2);
        }
      }
      for (let i=0;i<4;i++) rig.box(0,40.38+1.85*i,-50.58,28-2*i,.58,.43,ink);
      rig.box(0,10.7,-34.29,33,.43,.43,"#efb474");
    }
    rig.finish();
  };
}
