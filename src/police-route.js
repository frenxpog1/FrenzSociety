import { STREETS, buildingDoor, streetDistance, toPercent, toPixels } from "./layout.js";
import { buildings } from "./constants.js";
import { pedestrianPath } from "./navigation.js";
import { WORLD } from "./spaces.js";
import { BUS_STOPS } from "./transit.js";

// Map Y increases southward. A car facing east has its right doors to the south.
const directions = [
  {x:1,y:0,facing:"east"}, {x:0,y:1,facing:"south"},
  {x:-1,y:0,facing:"west"}, {x:0,y:-1,facing:"north"},
];
const lane = 14, parked = STREETS.asphalt/2 - 11;
// The passenger waits on the sidewalk, just beyond the rear door's swing.
const rear = 6.5, sidewalk = 22;
const point = (p,d,forward=0,right=0) => ({
  x:p.x + d.x*forward - d.y*right,
  y:p.y + d.y*forward + d.x*right,
});
const percent = p => toPercent(p.x,p.y);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const ahead = (a,b,d) => (b.x-a.x)*d.x+(b.y-a.y)*d.y;
const crossings = d => d.x ? STREETS.vertical : STREETS.horizontal;
const onStreet = (p,d,along) => d.x ? {x:along,y:p.y} : {x:p.x,y:along};
const length = d => d.x ? WORLD.width : WORLD.height;

// Project the rear door onto each curb. Leave the full vehicle clear of
// the painted stop lines, the jeepney bays and the approaches at map edges.
function curbs(p,drop) {
  const candidates=[];
  for(const d of directions) {
    const along = q => d.x ? q.x : q.y;
    for(const at of d.x ? STREETS.horizontal : STREETS.vertical) {
      const road={x:at,y:at};
      const blocked=crossings(d).map(t=>[t,STREETS.crosswalkOffset+STREETS.stopGap+24]);
      for(const stop of BUS_STOPS)
        if(stop.facing===d.facing && Math.abs((d.x ? stop.y : stop.x)-at)<STREETS.asphalt/2)
          blocked.push([along(stop),58]);
      if(drop && drop.d===d && (d.x ? drop.p.y : drop.p.x)===at)
        blocked.push([along(drop.p),84]);
      const projected=along(p)+rear*(d.x+d.y);
      const options=[Math.max(100,Math.min(length(d)-100,projected)),
        ...blocked.flatMap(([mid,r])=>[mid-r,mid+r])];
      const valid=options.filter(t=>t>=100 && t<=length(d)-100 &&
        blocked.every(([mid,r])=>Math.abs(t-mid)>=r-1e-6));
      if(!valid.length)continue;
      const t=valid.sort((a,b)=>Math.abs(a-projected)-Math.abs(b-projected))[0];
      const center=onStreet(road,d,t);
      const car=point(center,d,0,parked), curb=point(car,d,-rear,sidewalk);
      // Prefer the current sidewalk to a long detour to a zebra crossing.
      const across=(p.y-center.y)*d.x-(p.x-center.x)*d.y;
      const walk=distance(curb,p)+(across<0 ? Math.min(...crossings(d).map(x=>
        2*Math.abs(Math.abs(along(p)-x)-STREETS.crosswalkOffset))) : 0);
      candidates.push({p:center,d,walk,stop:{...percent(car),facing:d.facing,curb:percent(curb)}});
    }
  }
  return candidates.sort((a,b)=>a.walk-b.walk);
}

// Use the original blocks only to choose a reproducible parking spot. The
// actual walk to that spot still routes around the player's current buildings.
const blocks = structuredClone(buildings);
const pavement = p => streetDistance(p.x,p.y) <= STREETS.pavement/2;
function pickupCurbs(origin,drop) {
  const projected=curbs(origin,drop);
  if(pavement(origin) && projected[0].walk<100)return projected;
  // A house can force a long walk to a curb directly behind it. Check the
  // two closest approaches and the first pavement reached on each detour.
  const measured=new Map();
  function measure(candidate) {
    const {curb}=candidate.stop, key=curb.x+","+curb.y;
    if(measured.has(key))return;
    const path=pedestrianPath(origin,toPixels(curb),blocks);
    if(!path.length)return;
    const walk=path.reduce((sum,p,i)=>i ? sum+distance(p,path[i-1]) : 0,0);
    measured.set(key,{...candidate,walk});
    return path;
  }
  for(const candidate of projected.slice(0,2)) {
    const path=measure(candidate);
    const access=path?.slice(1,-1).find(pavement);
    if(access)measure(curbs(access,drop)[0]);
  }
  return measured.size ? [...measured.values()].sort((a,b)=>a.walk-b.walk) : projected;
}

// Search the four junctions by incoming direction. The outer approaches
// have room for a turnaround before they leave the playable map.
function roadPath(start,end) {
  const open=[{...start,cost:0,path:[]}], visited=new Set();
  while(open.length) {
    open.sort((a,b)=>a.cost-b.cost);
    const {p,d,cost,path}=open.shift();
    const key=p.x+","+p.y+d.facing;
    if(visited.has(key))continue;
    visited.add(key);
    const edge=(d.x+d.y)>0 ? length(d)-50 : 50;
    const next=[...crossings(d),edge].map(t=>onStreet(p,d,t))
      .filter(q=>ahead(p,q,d)>0).sort((a,b)=>distance(p,a)-distance(p,b))[0];
    if(!next)continue;
    if(end.d===d && (d.x ? end.p.y===p.y : end.p.x===p.x) &&
        ahead(p,end.p,d)>0 && ahead(next,end.p,d)<=0)
      return {path,cost:cost+distance(p,end.p)};
    const outer=(d.x ? next.x : next.y)===edge;
    for(const out of directions) {
      const reverse=out.x===-d.x && out.y===-d.y;
      if(outer && !reverse)continue;
      open.push({p:next,d:out,cost:cost+distance(p,next)+(reverse ? 60 : 0),
        path:out===d ? path : [...path,{at:next,incoming:d,out,reverse}]});
    }
  }
}

// Join the right-hand lane centerlines with tangent arcs. A U-turn uses
// a semicircle between opposing lanes. No turn cuts across a building lot.
function turnPoints({at,incoming:d,out,reverse}) {
  const sign=reverse ? -1 : d.x*out.y-d.y*out.x;
  const r=reverse ? lane : sign>0 ? 17 : 31;
  const corner=point(point(at,d,0,lane),out,0,lane);
  const start=reverse ? point(at,d,0,lane) : point(corner,d,-r);
  return Array.from({length:reverse ? 13 : 7},(_,i)=>{
    const angle=i*Math.PI/12;
    return point(start,d,r*Math.sin(angle),sign*r*(1-Math.cos(angle)));
  });
}

// All inputs and returned points are in town percentages. Rebuilding from
// the arrest position and jail is deterministic even after new construction.
export function policeRoute(from,jail) {
  const [drop]=curbs(buildingDoor(jail));
  let best, score=Infinity;
  for(const pickup of pickupCurbs(toPixels(from),drop)) {
    if(pickup.walk>=score)break;
    const {path,cost}=roadPath(pickup,drop);
    // Keep the foot escort short, even if driving around a block is faster.
    const total=pickup.walk+cost/9;
    if(total>=score)continue;
    score=total;
    const merge=({p,d},sign)=>[point(p,d,6*sign,parked),point(p,d,34*sign,lane)];
    const points=[...merge(pickup,1),...path.flatMap(turnPoints),...merge(drop,-1).reverse(),
      point(drop.p,drop.d,0,parked)];
    best={pickup:pickup.stop,drop:drop.stop,route:points.map(p=>({...percent(p),vehicle:"car"}))};
  }
  return best;
}
