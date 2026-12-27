// A porch and its cutaway tell the same story. These are house fixtures,
// independent of the current occupants, the selected finishes and the clock.
// The front door, dining seats, beds and sofa keep their original footprints.
const cane = "#d9a65e", wood = "#70442d", ink = "#283e48", cream = "#f7e5b9";
const red = "#c74934", teal = "#247c79", yellow = "#ffbc38", leaf = "#528855";
const sides = [-1,1], quarter = Math.PI/2;
const stripes = [red, yellow, teal, cream];

function bench(k,x,z) {
  for (const s of sides) k.box(x+s*8,5.1,z,1.74,7.6,6.5,wood);
  k.box(x,8.82,z,20,1.2,7.8,cane);
  k.box(x,7.56,z+2.8,17,1.4,.77,wood);
}

function basketball(k,x,y,z) {
  k.ball(x,y,z,2.89,2.89,2.89,"#df672e");
  k.cylinder(x,y,z,2.92,2.92,.23,wood,12,.33,0,quarter);
  k.cylinder(x,y,z,2.92,2.92,.23,wood,12,0,.25);
}

function hoops(k,x,z,inside) {
  if (inside) {
    basketball(k,x-4,4.39,z);
    // A fresh jersey hanging on the bedroom wall.
    k.box(-9,25.9,-43,9,.68,2.11,wood);
    k.box(-9,20,-42,8,10,.5,teal);
    for (const s of sides) {
      k.box(-9+s*2.96,25.6,-42,2.06,2,.53,teal);
      k.box(-9+s*1.13,20,-41.62,.73,4.05,.31,cream);
      k.box(-9,20+s*1.87,-41.62,2.6,.71,.31,cream);
    }
    k.box(-9,15.84,-41.6,8,.75,.3,yellow);
    return;
  }
  k.box(x,12,z,1.46,23.8,1.4,ink);
  k.box(x,24,z,17.5,10,1.24,red);
  k.box(x,24,z+.73,16.1,8.62,.52,cream);
  k.box(x,22.94,z+1.08,7.31,5.56,.31,red);
  k.box(x,22.94,z+1.29,6.04,4.27,.19,cream);
  for (let i=0; i<10; i++) {
    const a=i*Math.PI/5, b=a+Math.PI/5;
    const u=x+3.64*Math.cos(a), v=z+5.13+3.64*Math.sin(a);
    k.beam(u,20.6,v,x+3.64*Math.cos(b),20.6,z+5.13+3.64*Math.sin(b),.62,red);
    if (i%2===0) k.beam(u,20.6,v,x+2.32*Math.cos(b),16.59,z+5.13+2.32*Math.sin(b),.37,cream);
  }
  basketball(k,x+8,4.29,z+1);
}

function fishing(k,x,z,inside) {
  if (inside) {
    // An outrigger model on a shelf, with two bamboo floats.
    bench(k,x,z);
    k.box(x,9.74,z,9,.81,3.22,wood);
    k.box(x,11.06,z,13.6,2.4,3.54,teal);
    k.box(x,12.29,z,14.5,.57,3.84,yellow);
    k.box(x,17.42,z,.54,10.02,.52,wood);
    for (const s of sides) {
      k.beam(x+4*s,11.89,z-5,x+4*s,11.89,z+5,.4,cane);
      k.box(x,11.52,z+5*s,11,.77,.84,wood);
    }
    for (let i=0;i<5;i++) k.box(x+2.52-i*.46,13.65+i*1.63,z,5.04-.92*i,1.62,.35,i===2?red:cream);
    return;
  }
  k.box(x-4,5.16,z,14,7.51,7.15,teal);
  k.box(x-4,9.41,z,14.6,1.29,7.75,cream);
  k.box(x-4,8,z+3.68,5.86,1.64,.52,ink);
  k.cylinder(x+7,4.9,z,3.97,3.13,7,"#7797aa",12);
  k.cylinder(x+7,8.44,z,3.49,3.49,.29,ink,12);
  for (const s of sides) {
    k.beam(x+7,4,z,x+7+s*5.3,28,z,.56,wood);
    k.beam(x+7+s*5.3,28,z,x+7+s*5.3,16,z,.13,cream);
    k.ball(x+7+s*5.3,16,z,.56,1.06,.56,red);
  }
}

function weaving(k,x,z,inside) {
  // A banig airing over the porch rail. Inside, the new mats are still rolled.
  if (inside) {
    for (let i=0;i<3;i++) {
      const u=x+3.85*i-3.85;
      k.cylinder(u,9+i,z,2.01,2.01,15+2*i,cane,12);
      for (const y of [4,14+2*i]) k.cylinder(u,y,z,2.13,2.13,1.43,stripes[i],12);
      k.cylinder(u,16.62+2*i,z,1.06,1.06,.29,wood,12);
    }
  }
  const u=inside ? -9 : x, v=inside ? -43.8 : z+6.24, y=inside ? 21 : 7.1;
  k.box(u,y,v,17,inside?11.4:8.8,.49,cane);
  for (const s of sides) k.box(u,y+s*(inside?4.52:3.34),v+.27,17,1.24,.31,teal);
  for (let i=-2;i<=2;i++) {
    k.box(u+i*3.18,y,v+.39,3.18,3.18,.41,i%2?cream:red,0,0,quarter/2);
    k.box(u+i*3.18,y,v+.65,1.49,1.49,.27,i%2?teal:yellow,0,0,quarter/2);
  }
  if (!inside) {
    // The drying rack also fits added houses with no porch balustrade.
    for (const s of sides) k.beam(x+s*7,7,z-6,x+s*7,11.2,z+5,.88,wood);
    k.box(x,11.39,z+4.96,17,.64,3.04,cane);
    k.box(x,8.57,z+3.7,17,5.9,.54,cane);
    for (let i=-4;i<=4;i++) k.box(x+i*1.91,2.1,v,.64,1.36,.31,cream);
  }
}

function music(k,x,z,inside) {
  if (inside) {
    bench(k,x,z);
    k.box(x,12.87,z,14.52,6.9,5.37,wood);
    k.box(x,12.9,z+2.79,13.33,5.81,.4,ink);
    k.box(x+2.35,14,z+3,6.7,1.9,.28,cream);
    for (const dx of [1,4]) k.cylinder(x+dx,11.32,z+3.19,.86,.86,.65,cane,8,0,quarter);
    k.cylinder(x-3.41,12.95,z+3,2.39,2.39,.52,teal,12,0,quarter);
    k.beam(x+5,16.13,z,x+9,24,z,.23,ink);
    x=-9; z=-42.6;
    k.box(x,25,z,3,.67,3.66,wood);
  }
  const y=inside ? 12.1 : 5.7;
  if (!inside) {
    for (const s of sides) k.beam(x,9,z-2,x+3.6*s,1.4,z+2,.72,ink);
    k.box(x,9.7,z-2,.91,15.6,.91,ink);
  }
  for (const dy of [0,4]) {
    k.ball(x,y+dy,z,dy?3.18:4.2,dy?2.67:3.57,1.43,wood);
    k.ball(x,y+dy,z+.45,dy?3:3.99,dy?2.56:3.39,1.33,"#eda343");
  }
  k.cylinder(x,y+2.91,z+1.74,1.39,1.39,.29,ink,12,0,quarter);
  k.box(x,y+9.2,z+.97,1.59,8.92,1.28,wood);
  k.box(x,y+14.68,z+.96,2.11,3.71,1.51,wood);
  k.box(x,y-.51,z+1.84,3.58,.77,.43,ink);
  for (const s of sides) k.beam(x+s*.37,y-.41,z+2.02,x+s*.29,y+14.57,z+1.75,.124,cream);
}

function orchids(k,x,z,inside) {
  const n=inside ? 2 : 3;
  for (let i=0;i<n;i++) {
    const u=x+(i-(n-1)/2)*8.45, h=i===1 ? 13 : 9.2;
    k.cylinder(u,4.35,z,3.85,2.66,5.92,i===0?teal:red,8);
    k.cylinder(u,7.17,z,4,4,1,cane,8);
    for (const s of sides) {
      k.beam(u,7,z,u+s*2.1,5.91+h+s,z,.44,leaf);
      k.ball(u+s*2.21,9.78,z,1.61,3.38,1.64,s<0 ? leaf : "#82a641");
      k.ball(u+s*2.1,5.91+h+s,z,2,1.75,1.99,i%2?"#e67479":cream);
      k.ball(u+s*2.1,5.91+h+s,z+1.61,.72,.81,.68,yellow);
    }
  }
  if (inside) {
    k.box(x-5,2.51,z+6,5.1,2,3.91,teal);
    k.beam(x-7,2,z+6,x-11,4.97,z+6,.81,teal);
  }
}

function tindahan(k,x,z,inside) {
  if (!inside) {
    for (const s of sides) k.box(x+12*s,11.77,z,1,21.7,1,wood);
    for (let i=-3;i<=3;i++) k.box(x+i*4,23,z,4,1.11,11.39,i%2?cream:red,0,.21);
  }
  k.box(x,5.25,z,22,7.63,7.33,inside ? wood : teal);
  k.box(x,9.21,z,23,1.15,7.87,cane);
  for (let i=0;i<5;i++) {
    const u=x-8.6+i*2.15;
    k.cylinder(u,11.74,z,1,1,4,leaf,8);
    k.cylinder(u,14,z,.47,.47,1.6,teal,8);
    k.cylinder(u,11.39,z,1.02,1.02,1.62,i%2?red:cream,8);
  }
  if (inside) {
    for (let i=0;i<3;i++) k.box(x+5.6,10.6+i*1.73,z,6.61,1.66,4.89,stripes[i],.13*i);
  } else {
    k.box(x+4,21.65,z+3.51,12,1.6,.81,wood);
    for (let i=0;i<4;i++) for(let j=0;j<3;j++)
      k.box(x+.5+i*2.4,19.47-j*2.63,z+3.52,2.2,2.49,.61,stripes[i]);
  }
}

function cycling(k,x,z,inside) {
  if (inside) {
    // Workshop with an upside-down pump handle, a spare wheel, and a helmet.
    k.box(x+6,7,z,1.29,11,1.29,red);
    k.box(x+6,12.47,z,6.73,1.11,1.22,wood);
    k.ball(x-7,3.54,z+3.61,3.96,2.4,3.36,yellow);
    k.box(x-7,5.85,z+3.61,.97,.4,4.47,ink);
  }
  for(const dx of inside?[0]:[-7,7]) {
    for(let j=0;j<12;j++) {
      const a=j*Math.PI/6,b=a+Math.PI/6;
      k.beam(x+dx+4.73*Math.sin(a),6.5+4.73*Math.cos(a),z,
        x+dx+4.73*Math.sin(b),6.5+4.73*Math.cos(b),z,.94,ink);
    }
    for (const s of sides) k.beam(x+dx-3.41,6.5-3.41*s,z,x+dx+3.41,6.5+3.41*s,z,.29,cream);
  }
  if(inside) return;
  for(const [u,y,v,h] of [[-7,6.5,0,6.5],[-7,6.5,-2,12],[-2,12,0,6.5],[0,6.5,5,12],[-2,12,5,12],[7,6.5,4.1,15]])
    k.beam(x+u,y,z,x+v,h,z,.91,red);
  k.box(x-2.2,12.59,z,4.01,1.11,2.29,ink);
  k.box(x+4,15,z,.88,.86,6.27,ink);
}

function sewing(k,x,z,inside) {
  if (inside) {
    bench(k,x,z);
    k.box(x,9.64,z,12,.53,4.18,ink);
    k.box(x+4.21,12.65,z,2.73,5.69,3.2,ink);
    k.box(x,15.21,z,10.23,1.74,2.67,ink);
    k.box(x-4.66,14.17,z,2,3,2.68,ink);
    k.box(x-4.66,11.57,z,.27,3.46,.27,cane);
    k.box(x-4,10.07,z+1.82,7,.57,4,red);
    for(const s of sides) k.cylinder(x+s*7.91,10.92,z,1.24,1.24,3,s>0?yellow:teal,8);
    return;
  }
  for (const s of sides) k.beam(x+s*16,24,z-6,x+s*16,24,z,.86,wood);
  k.beam(x-16,24,z,x+16,24,z,.37,wood);
  for (let i=-1;i<=1;i++) {
    const u=x+10*i;
    k.box(u,19.37,z,6.8,9.29,.61,stripes[i+1]);
    for(const s of sides) {
      k.box(u+s*3.71,21.79,z,2.23,3.24,.72,stripes[i+1],0,0,.32*s);
      k.box(u+s*2.26,24,z+.31,.64,2.1,.74,cane);
    }
    k.box(u,23.43,z+.39,2.9,.94,.49,cream);
  }
}

function painting(k,x,z,inside) {
  const y=inside ? 16.4 : 14;
  for (const s of sides) k.beam(x,24,z,x+8.2*s,1.4,z,.94,wood);
  k.beam(x,19,z,x,1.4,z-4.2,.94,wood);
  k.box(x,y-6.55,z,19,.86,3.29,cane);
  k.box(x,y,z,16,12.5,1.53,cream);
  k.box(x,y,z+.84,14.5,11,.27,inside ? "#e78d5f" : "#95cbd2");
  k.cylinder(x+3.17,y+2.89,z+1.08,1.68,1.68,.41,yellow,12,0,quarter);
  k.box(x,y-3,z+1.14,14.5,4.97,.29,teal);
  k.ball(x-2,y-1.3,z+1.32,4.85,1.89,.31,leaf);
  k.box(x+4,y-2.72,z+1.41,3.06,.39,.27,cream);
  if (inside) {
    k.cylinder(x+9,3.27,z+2,1.8,1.8,3.57,red,8);
    for(const s of sides) k.beam(x+9,4,z+2,x+9+1.1*s,9,z+2,.51,wood);
  }
}

function parol(k,x,z,inside) {
  if (inside) {
    // Cut tissue and bamboo ribs for the next lantern.
    bench(k,x,z);
    for (let i=0;i<3;i++) {
      k.box(x-4,9.55+.24*i,z,8,.25,5,stripes[i],i*.21);
      k.box(x+3+i*1.44,9.58,z,.38,.36,8.6,cane,-.56+i*.09);
    }
    x=-9; z=-43.1;
  }
  const y=inside?21:19, r=inside?6.31:7.9;
  const point=(i,length)=>[x+length*Math.sin(i*Math.PI/5),y+length*Math.cos(i*Math.PI/5),z];
  k.beam(x,29,inside?-44:34,x,29,z,.72,wood);
  k.beam(x,y+r,z,x,29,z,.34,wood);
  for (let i=0;i<10;i++) {
    const a=point(i,i%2?r*.45:r), b=point(i+1,i%2?r:r*.45);
    k.beam(...a,...b,1.01,i%2?red:yellow);
    if (!(i%2)) k.beam(x,y,z,...a,1.12,teal);
  }
  k.box(x,y,z+.48,4,4,.61,yellow,0,0,quarter/2);
  k.glass(x,y,z+.81,2.1,2.1,.42,cream);
  for(const s of sides) k.beam(x+3.5*s,y-r*.73,z,x+4.16*s,y-r*1.51,z,1,red);
}

// In the ten founding homes these match the house number, including after
// reload or changes to the furniture palette. Additional lots reuse the set.
const households=[hoops,fishing,weaving,music,orchids,tindahan,cycling,sewing,painting,parol];
export function houseNumber(b) {
  // Player-built homes have a UUID in place of the decimal house number.
  const suffix = String(b.id).split("-").pop();
  return Number.parseInt(suffix.slice(-8), suffix.length === 12 ? 16 : 10) || 1;
}
function household(b) {
  return households[(houseNumber(b)-1)%households.length];
}
export function porchDetails(k,b,x) {
  household(b)(k,x,40,false);
}
export function roomDetails(k,b) {
  household(b)(k,44,3,true);
}
