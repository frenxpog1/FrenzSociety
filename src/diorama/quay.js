import { STREETS } from "../layout.js";
import { rowboat } from "./boats.js";
import { riverBank, riverLevel } from "./waterfront.js";
import { bough, spray } from "./foliage.js";

const iron = "#304449", brass = "#d9a458", stone = "#cdbca3", cream = "#f0e0bf";
const wall = "#746c61", timber = "#654637", oak = "#ae7149";
const paving = ["#baa991","#c6b298","#cebaa0","#bca98e","#c9b99e"];
const boards = ["#a36945","#b27851","#aa7451","#b88058","#ad7149"];
const top = .62;

function light(k, x, z) {
  k.box(x, top+2, z, 5, 4, 5, wall);
  k.box(x, top+4, z, 5.5, 1, 5.5, stone);
  k.cylinder(x, top+13.2, z, .7, 1, 19.8, iron, 8);
  k.cylinder(x, top+22.1, z, 3.3, 1.4, 1.9, brass, 8);
  k.glass(x, top+25.3, z, 4.6, 5, 4.6, "#fff0ba");
  k.cylinder(x, top+29.4, z, .82, 4.8, 3.4, iron, 4, Math.PI/4);
  k.poolOfLight(x+6, z, 35, 44, top+.12);
}

function treeBox(k,z,i) {
  const x=96;
  k.shade(x-3,z,16,14,.34,top+.1);
  k.box(x,top+2,z,12.4,4,17,"#8d6047");
  k.box(x,top+4.1,z,13,1.1,18,stone);
  k.box(x,top+4.72,z,11,.26,16,"#513f33");
  k.cylinder(x,17,z,1.08,1.85,23,timber,8);
  const palette = i%3===0 ? ["#82412d","#af5431","#d6813a"] : ["#37583b","#4b7142","#7c9241"];
  for (let j=0;j<5;j++) {
    const a=j*2.4+i;
    const u=x+4*Math.cos(a), v=z+5*Math.sin(a);
    k.model(bough,u,24+j*2.9,v,7.5,8.3,8,palette[j>>1],a);
    k.model(spray,x+3*Math.cos(a),top+4.7,z+5*Math.sin(a),4,5,5,"#577338",a);
  }
}

function seat(k,z) {
  for (const d of [-9,9]) {
    k.box(95,top+2.7,z+d,7,5.4,1.8,iron);
    k.box(98,top+8,z+d,1.2,7,1.2,iron);
  }
  for (const x of [92,94.5,97]) k.box(x,top+5.6,z,2.28,.9,25,oak);
  for (const y of [8,10.55]) k.box(97.45,top+y,z,1,2.25,25,oak);
  k.shade(95,z,9,16,.3,top+.09);
}

// Open shade sail over the viewing bench, with valance and tension braces.
function canopy(k,z,tint) {
  seat(k,z);
  for (const x of [69,100]) for (const dz of [-21,21]) {
    k.box(x,top+13,z+dz,1.6,26,1.6,timber);
    k.box(x,top+2.8,z+dz,2.8,5.6,2.8,iron);
    k.beam(x,top+18,z+dz,x,top+25,z+dz*.65,1.2,oak);
  }
  k.box(84.5,top+31,z,1.7,2,49,timber);
  for (const side of [-1,1]) {
    k.box(84.5+side*15.5,top+25,z,2,1.8,47,timber);
    for (let row=0;row<9;row++) {
      const v=z+(row-4)*5.4;
      const color=row%2 ? cream : tint;
      k.box(84.5+side*9.15,top+28.6,v,19.4,.8,5.38,color,0,0,-side*.34);
      k.box(84.5+side*18.2,top+24.1,v,.64,2.8,5.33,color);
    }
  }
  for (const dz of [-21,21]) {
    k.box(84.5,top+25,z+dz,33,1.6,1.9,oak);
    k.box(84.5,top+28,z+dz,1.45,7,1.45,oak);
    for (const side of [-1,1])
      k.beam(84.5+side*15.5,top+25,z+dz,84.5,top+30.7,z+dz,1.3,timber);
  }
}

// The hull itself is modeled in boats.js.
// Keep a clear channel down the middle of the creek, including the oars.
function skiff(k,x,z,color) {
  rowboat(k,x,z,Math.PI,color,{mooring:[25,6,z-24]});
}

// The rescue ring faces downriver. The rope, hoop and stand are part of the
// same static batches as the ironwork and the mooring posts.
function lifeRing(k,x,z) {
  k.box(x,9,z,1.1,11,1.1,iron);
  k.box(x,11,z,6,1.1,1.3,iron);
  const point = i => [x+3.1*Math.cos(i*Math.PI/8),11+3.1*Math.sin(i*Math.PI/8),z+1.2];
  for (let i=0;i<16;i++)
    k.beam(...point(i),...point(i+1),1.45,i%4 ? "#bb452f" : cream);
}

// The base textured stone walk and bridge abutments are in waterfront.js.
// Follow its exact river profile, fitting shorter coping stones around bends.
function parapet(k, from, to) {
  const bays = Math.ceil((to-from)/27), span=(to-from)/bays;
  for (let i=0;i<=bays;i++) {
    const z=from+span*i, x=riverBank(z);
    k.box(x-1,riverLevel/2,z,6,1-riverLevel,6,wall);
    k.box(x-1,riverLevel+1.6,z,7,4,7,"#54564e");
    k.box(x,5,z,4.8,10,4.8,"#9f8e78");
    k.box(x,10.5,z,5.8,1.25,5.8,stone);
    if (!i) continue;
    const previous=riverBank(z-span), mid=(x+previous)/2;
    const length=Math.hypot(x-previous,span), angle=Math.atan2(x-previous,span);
    for (const h of [4.6,8.6])
      k.box(mid,h,z-span/2,1,1.2,length,iron,angle);
    for (let j=0;j<3;j++) {
      const a=z-span+j*span/3,b=a+span/3;
      const u=riverBank(a),v=riverBank(b);
      k.box((u+v)/2-.58,.44,(a+b)/2,4.6,1.6,Math.hypot(v-u,b-a)-.16,
        paving[(i+j)%5],Math.atan2(v-u,b-a));
    }
  }
}

// All dimensions for a landing are relative to the water line. A flight
// of nine treads reaches street level from the low, timber-edged quay.
function landing(k,z,color) {
  let edge=riverBank(z);
  for (let d=-39;d<=39;d+=3) edge=Math.min(edge,riverBank(z+d));
  k.at(edge-64,riverLevel,z);
  const high=top-riverLevel;
  k.box(39.5,1.6,0,13,3,76,wall);
  for (let i=-4;i<=4;i++) {
    k.box(39.5,3.1,i*8.4,13.1,.65,8.1,paving[(i+4)%5]);
    const width=riverBank(z+i*8.4)-edge+6;
    k.box(63.8+width/2,high/2,i*8.4,width+.4,high-.02,8.42,wall);
    k.box(63.8+width/2,high-.18,i*8.4,width+.5,.36,8.18,stone);
  }
  for (let i=0;i<9;i++) {
    const h=3.43+(i+1)*(high-3.43)/10;
    k.box(47+i*2,h/2,0,2,h,75.6,"#8c7967");
    k.box(47+i*2,h-.24,0,2.08,.52,75.56,paving[(i+2)%5]);
  }
  for (const side of [-1,1]) {
    const v=side*36.8;
    k.box(46,7.6,v,1.36,9,1.36,iron);
    k.box(64,high+4.1,v,1.36,8.8,1.36,iron);
    k.beam(46,12,v,64,high+8.3,v,1.1,brass);
    k.cylinder(36,4.6,side*34,1.26,1.26,4.5,iron,8);
    k.cylinder(36,6.8,side*34,2,2,1.2,brass,8);
  }
  lifeRing(k,38,-27);
  k.box(32.9,1.7,0,1,1.45,75.6,timber);
  const pier=-9;
  for (const d of [-7,7]) k.box(22.5,1.8,pier+d,24.5,2.3,1.7,timber);
  for (let i=0;i<9;i++) k.box(12+i*2.45,3,pier,2.31,.96,17,boards[i%5]);
  for (const x of [12,25]) for (const d of [-8,8]) {
    k.cylinder(x,3.2,pier+d,1.24,1.5,7.8,timber,8);
    k.cylinder(x,6.9,pier+d,1.45,1.45,.95,cream,8);
  }
  skiff(k,21,22,color);
  k.resetOrigin();
}

// A low terrace behind the public walk. The canvas roof has a clear central
// aisle so the footpath runs past both benches and shade structures.
function terrace(k,parcel,z,tint) {
  let x=riverBank(z);
  for (let i=-28;i<=28;i+=4) x=Math.max(x,riverBank(z+i));
  parcel(x+19,z,46,60,()=>{
    k.at(x-63,0,z);
    k.box(84,.19,0,40,.37,56,wall);
    for(let i=-3;i<=3;i++) k.box(84,top-.15,i*8,40,.3,7.75,paving[(i+3)%5]);
    for (const u of [69,89,102]) k.box(u,top+.02,0,.65,.09,56,"#886452");
    if (tint) canopy(k,0,tint);
    else {seat(k,0); treeBox(k,-19,1); treeBox(k,19,0);}
    k.resetOrigin();
  });
}

function link(k, parcel, z) {
  // End the footprint at the start of the lane's reserved approach. Let
  // the last tile slip under its round cap, whose paving sits higher.
  const left=riverBank(z)+11, span=94.5-left;
  parcel(left+span/2,z,span,19,()=>{
    k.box(left+span/2+4.75,.16,z,span+9.5,.32,19,wall);
    for (let i=-1;i<=1;i++)
      k.box(left+span/2+4.75,.4,z+i*6.22,span+9.5,.19,6,stone);
  });
}

function reedBed(k,z,seed) {
  const x=riverBank(z,-1)+7;
  k.at(x,riverLevel,z);
  for (let j=0;j<5;j++) {
    const u=Math.sin(seed+j*4)*3;
    k.cylinder(u,4.5,j*2,0,1.4,10+(seed+j)%7,j%2?"#768841":"#a1a548",5,j,.27);
  }
  for (let j=0;j<3;j++) {
    const u=13+4*Math.cos(j+seed),v=6*Math.sin(j*2.4);
    k.cylinder(u,.51,v,2.4,2.4,.31,"#709154",8);
    if(!j) k.ball(u,1.15,v,1.45,1.15,1.45,"#f6c4af");
  }
  k.resetOrigin();
}

export function quay(k,parcel) {
  const [north,south]=STREETS.horizontal;
  const edge=STREETS.pavement/2;
  // Keep the abutments clear. Each bridge has two paved aprons with room
  // to pass around the end pillars and turn onto the riverside promenade.
  for (const road of [north,south]) for (const side of [-1,1]) {
    const z=road+side*edge;
    parcel(70,z+side*11,28,22,()=>{
      k.box(72,.23,z+side*11,24,.46,22,wall);
      for(let i=0;i<3;i++)
        k.box(72,.5,z+side*(3.65+i*7.33),24,.39,7.17,stone);
    });
  }
  for (const [lo,hi,z,color] of [
    [55,north-edge-9,162,"#bb5642"],
    [north+edge+9,south-edge-9,676,"#28766e"],
    [south+edge+9,1390,1220,"#cb9140"],
  ]) {
    const r=riverBank(z);
    const available=parcel(r-25,z,76,79,()=>landing(k,z,color));
    if (available) {
      parapet(k,lo,z-39);
      parapet(k,z+39,hi);
      for(const u of [z-48,z+48]) light(k,riverBank(u)+3,u);
    } else parapet(k,lo,hi);
  }
  for(const z of [219,1240]) link(k,parcel,z);
  terrace(k,parcel,288,"#337976");
  terrace(k,parcel,357);
  terrace(k,parcel,586);
  terrace(k,parcel,782,"#b45743");
  terrace(k,parcel,1074,"#39726c");
  terrace(k,parcel,1312);
  for(let i=0;i<46;i++) {
    const z=i*40-176;
    // Leave the far-bank boat shed and its timber approaches clear.
    if (Math.abs(z-684)>36 && STREETS.horizontal.every(t=>Math.abs(t-z)>77)) reedBed(k,z,i);
  }
}
