import { buildings } from './constants.js';
import { toPercent, toPixels } from './layout.js';
import { policeRoute } from './police-route.js';
import { SPEED } from './transit.js';

// The car belongs to the case. Its two occupants are still the same residents.
// Only progress and the arrest position are saved, never a supplied road path.
const plans = new WeakMap();
const boardingTime = 4.8;
const rearPost = -13;
const directions = {north:Math.PI, south:0, east:Math.PI/2, west:-Math.PI/2};
const clamp = n => Math.max(0,Math.min(n,1));
const mix = (a,b,t) => a+(b-a)*clamp(t);
const ease = t => clamp(t)**2*(3-2*clamp(t));
const heading = (dx,dy) => Math.abs(dx)>Math.abs(dy) ? dx>0?'east':'west' : dy>0?'south':'north';

export function newTransport({x,y}) {
  return {origin:{x,y}, stage:'pickup', elapsed:0, distance:0};
}

function plan(t, town=buildings) {
  if (plans.has(t)) return plans.get(t);
  const jail=town.find(b=>b.id==='jail-1');
  const {pickup,drop,route}=policeRoute(t.origin,jail);
  let length=0;
  const path=[pickup,...route].map((p,i,points)=>{
    const pos=toPixels(p);
    if(i) {
      const prev=toPixels(points[i-1]);
      length+=Math.hypot(pos.x-prev.x,pos.y-prev.y);
    }
    return {...pos,distance:length};
  });
  const result={pickup,drop,path,route,length};
  plans.set(t,result);
  return result;
}

export function restoreTransport(raw,town) {
  const bad=()=>{throw new Error('Invalid police transport in save.');};
  if(!raw || !['pickup','boarding','driving','unloading','handoff'].includes(raw.stage) ||
     ![raw.origin?.x,raw.origin?.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100) ||
     !Number.isFinite(raw.distance) || raw.distance<0 ||
     !Number.isFinite(raw.elapsed) || raw.elapsed<0 || raw.elapsed>boardingTime)bad();
  const t={...newTransport(raw.origin),stage:raw.stage,distance:raw.distance,elapsed:raw.elapsed};
  const {length}=plan(t,town);
  if(t.distance>length || (!['boarding','unloading'].includes(t.stage) && t.elapsed!==0) ||
     (['pickup','boarding'].includes(t.stage) && t.distance!==0) ||
     (['unloading','handoff'].includes(t.stage) && t.distance!==length))bad();
  return t;
}

function position(path, distance) {
  let i=1;
  while(i<path.length-1 && path[i].distance<=distance)i++;
  const a=path[i-1], b=path[i];
  const f=(distance-a.distance)/(b.distance-a.distance || 1);
  return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),index:i-1};
}
function carPosition(t) {
  const {path,pickup,drop,length}=plan(t);
  if(t.distance===0 || t.distance===length) {
    const stop=t.distance===0?pickup:drop;
    return {x:stop.x,y:stop.y,angle:directions[stop.facing],facing:stop.facing,index:0};
  }
  const {x,y,index}=position(path,t.distance);
  const a=position(path,t.distance-5), b=position(path,t.distance+5);
  const dx=b.x-a.x,dy=b.y-a.y;
  return {...toPercent(x,y),angle:Math.atan2(dx,dy),facing:heading(dx,dy),index};
}

// The rear door faces the sidewalk. The officer goes around the trunk to
// the driver's side only after securing the rear door. Reverse at the jail.
function doorClock(t) {
  if(t.stage==='boarding')return t.elapsed;
  if(t.stage==='unloading')return boardingTime-t.elapsed;
  return t.stage==='driving'?boardingTime:0;
}
export function patrolView(state,c) {
  const t=c?.transport;
  if(!t)return null;
  const time=doorClock(t);
  return {...carPosition(t),vehicle:'police',time:state.activitySeconds||0,distance:t.distance,
    stopped:t.stage!=='driving',door:ease(time/.5)-ease((time-1.4)/.5),
    driverDoor:ease((time-3.55)/.36)-ease((time-4.37)/.4),
    driverDuck:ease((time-3.9)/.34),prisonerDuck:ease((time-.79)/.42),
    driverSeated:time>=4.32,prisonerSeated:time>=1.35};
}

// Local +Z points forward, +X is the driver's side.
function local(car,x,z) {
  const p=toPixels(car), sin=Math.sin(car.angle), cos=Math.cos(car.angle);
  return toPercent(p.x+x*cos+z*sin,p.y-x*sin+z*cos);
}
export function pickupMarks(t) {
  const car=carPosition(t);
  return {suspect:plan(t).pickup.curb,officer:local(car,-14,rearPost)};
}
function setPosition(m,car,x,z,seated) {
  const old=toPixels(m), point=local(car,x,z), now=toPixels(point);
  const dx=now.x-old.x,dy=now.y-old.y,distance=Math.hypot(dx,dy);
  m.moved=!seated && distance>.01;
  if(m.moved)m.gaitPhase=((m.gaitPhase||0)+distance*Math.PI/16)%(2*Math.PI);
  m.facing=seated?car.facing:m.moved?heading(dx,dy):m.facing;
  m.stationFacing=seated||m.moved?m.facing:heading(Math.cos(car.angle),-Math.sin(car.angle));
  Object.assign(m,point,{targetX:point.x,targetY:point.y});
}

export function placeOccupants(state,c) {
  const t=c.transport, car=patrolView(state,c), time=doorClock(t);
  const passenger=state.motion[c.robberId], driver=state.motion[c.officerId];
  const boarding=ease((time-.5)/.85);
  setPosition(passenger,car,mix(-22,-4.4,boarding),mix(-6.5,-5.2,boarding),car.prisonerSeated);
  const entering=ease((time-3.88)/.44);
  const x=-14+35*clamp((time-2.2)/.96)-16.6*entering;
  const z=mix(rearPost,-24,(time-1.9)/.3)+2*car.door+26.7*clamp((time-3.16)/.72)+2.1*entering;
  setPosition(driver,car,x,z,car.driverSeated);
}

// Integrate with the same crosswalk reservations as all other traffic.
export function advanceCar(state,c,seconds,drive) {
  const t=c.transport;
  if(t.stage==='driving') {
    const {length,route}=plan(t), car=carPosition(t);
    car.route=route.slice(car.index);
    // Ease off the curb and brake for the last few meters.
    const speed=Math.min(SPEED.car,Math.sqrt(2*180*(3+Math.min(t.distance,length-t.distance))));
    const travelled=drive(car,seconds*speed/SPEED.car);
    t.distance=car.route.length?Math.min(length,t.distance+travelled):length;
    if(t.distance>=length) {
      t.stage='unloading';
      t.elapsed=0;
    }
  } else {
    t.elapsed=Math.min(boardingTime,t.elapsed+seconds);
    if(t.elapsed>=boardingTime) {
      t.stage=t.stage==='boarding'?'driving':'handoff';
      t.elapsed=0;
    }
  }
  placeOccupants(state,c);
}

export function transportActivity(state,person,c) {
  const prisoner=person.id===c.robberId;
  const other=state.people.find(p=>p.id===(prisoner?c.officerId:c.robberId));
  const name=other.name;
  switch(c.transport?.stage) {
    case 'pickup': return prisoner?'Going to the patrol car with Officer '+name:'Escorting '+name+' to the patrol car';
    case 'boarding':
      if(prisoner)return doorClock(c.transport)<1.35 ? 'Getting into the back seat' : 'In the back seat of the patrol car';
      return 'Securing '+name+' in the patrol car';
    case 'driving': return prisoner?'In the back seat · Officer '+name+' is driving to Town Jail':'Driving '+name+' to Town Jail';
    case 'unloading':
      if(prisoner)return doorClock(c.transport)>1.9 ? 'Waiting for Officer '+name+' at Town Jail' : 'Getting out at Town Jail';
      return 'Letting '+name+' out at Town Jail';
    default: return prisoner?'Entering Town Jail with Officer '+name:'Escorting '+name+' inside Town Jail';
  }
}
