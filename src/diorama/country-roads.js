import { WORLD } from "../spaces.js";
import { STREETS } from "../layout.js";

// Vehicles and the planning grid own the streets inside town. Keep the
// bridge approaches straight and wind the exits through the outer woodland.
export function limits(east) {
  return east ? [-192, WORLD.width] : [0, WORLD.height];
}
const tau = Math.PI * 2;
function sample(east, street, side, bend, run, t) {
  const taper = Math.min(1,t*3);
  const width = taper*taper*(3-2*taper);
  const across = bend * (.5 - .5 * Math.cos(tau*t));
  const slope = bend * .5 * tau * Math.sin(tau*t) / run;
  const length = Math.hypot(1,slope);
  const along = limits(east)[side===1 ? 1 : 0] + side * run*t;
  const x = east ? along : street + across, z = east ? street + across : along;
  const nx = (east ? -slope : -side) / length, nz = (east ? side : slope) / length;
  return {x,z,nx,nz, edge:STREETS.asphalt/2-8*width, walk:STREETS.pavement/2-27*width};
}

function exits() {
  const roads=[];
  for (const east of [true,false]) {
    const lines = east ? STREETS.horizontal : STREETS.vertical;
    for (const [i,street] of lines.entries()) for (const side of [-1,1]) {
      // Each S-bend returns to its original clearing before the fields start.
      const run = east && side<0 ? 554 : 740;
      const bend = (east ? [[-86,148],[129,178]] : [[-154,-158],[-114,178]])[i][side>0?1:0];
      const line=[];
      const steps=Math.round(run/11);
      for(let n=0;n<=steps;n++) line.push(sample(east,street,side,bend,run,n/steps));
      const end = line.at(-1);
      for(let j=1;j<=35;j++)
        line.push({...end,x:end.x+(east?1:0)*side*j*35,z:end.z+(east?0:1)*side*j*35});
      roads.push(line);
    }
  }
  return roads;
}

const roads = exits();
export function clearings() {
  const bounds=[];
  for (const line of roads) {
    for (let i=0;i<line.length-1;i+=4) {
      const a=line[i], b=line[Math.min(i+4,line.length-1)];
      if (Math.min(a.x,b.x)>WORLD.width+780 || Math.max(a.x,b.x)<-780 ||
          Math.min(a.z,b.z)>WORLD.height+780 || Math.max(a.z,b.z)<-780) break;
      const pad=a.walk+7;
      bounds.push({
        left:Math.min(a.x,b.x)-pad, right:Math.max(a.x,b.x)+pad,
        top:Math.min(a.z,b.z)-pad, bottom:Math.max(a.z,b.z)+pad,
      });
    }
  }
  return bounds;
}

// Two vertices per cross section. Follow the arc length for texture repeats
// and the local normal for the shoulders, with no overlapping road planes.
function ribbon(batch, line, limitsAt, height, repeat, dashed=false) {
  let distance=0;
  for (let i=0;i<line.length;i++) {
    const p=line[i];
    if (i) distance+=Math.hypot(p.x-line[i-1].x,p.z-line[i-1].z);
    const start=batch.points.length/3;
    const edges=limitsAt(p);
    for (const [side,d] of edges.entries()) {
      batch.points.push(p.x+p.nx*d,height,p.z+p.nz*d);
      batch.uv.push(distance/repeat,1-side);
    }
    if (i && (!dashed || i%3===1)) batch.indices.push(start-2,start-1,start,start,start-1,start+1);
  }
}

export function buildCountryRoads(k, batchFor) {
  for (const line of roads) {
    ribbon(batchFor("road"),line,p=>[-p.edge,p.edge],.44,120);
    ribbon(batchFor("brick"),line,()=>[-.46,.46],.58,24,true);
    for (const sign of [-1,1]) {
      ribbon(batchFor("stone"),line,p=>sign>0 ? [p.edge,p.walk] : [-p.walk,-p.edge],.76,96);
      ribbon(batchFor("brick"),line,p=>[sign*(p.edge-3.4)-.38,sign*(p.edge-3.4)+.38],.57,24);
      // The split rail follows the shoulder as the last sidewalk narrows.
      if (sign<0) continue;
      let last;
      for (let i=6;i<line.length-36;i+=2) {
        const p=line[i], d=p.walk+2;
        const x=p.x+p.nx*d, z=p.z+p.nz*d;
        k.box(x,5,z,2.2,10,2.2,"#755541",Math.atan2(p.nx,p.nz));
        if (last) for (const h of [4,8]) k.beam(last.x,h,last.z,x,h,z,1.35,"#a37750");
        last={x,z};
      }
    }
  }
}
