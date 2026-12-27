import { bank, landing } from "./fishing.js";
import { viewSpeed } from "./observation.js";
import { crimeDirective } from "./crime.js";
import { advanceCar, pickupMarks } from "./police-transport.js";
import { isPatrolling, patrolPoint, travelMode } from "./resident-behavior.js";
import { commuteRoute } from "./navigation.js";
import { STREETS, buildingDoor, toPercent, toPixels } from "./layout.js";
import { lineEntry } from "./nightlife.js";
import { WORLD, roomSize } from "./spaces.js";
import { buildings } from "./constants.js";
import { BUS_STOPS, SPEED, busDriverOnDuty, driveBus, nearestStop, planCommute, rideBus } from "./transit.js";

// One turn of gaitPhase spans two complete left/right strides in the 3D rig.
// Shorter legs take more steps to cross the same street at the same speed.
export const strideRatio = person => person.isChild ? .72 : 1;
export const gaitCycle = running => running ? 42 : 32;

export function worldDistance(a, b) {
  return Math.hypot((a.x - b.x) * WORLD.width / 100, (a.y - b.y) * WORLD.height / 100);
}
export function hasArrived(state, person) {
  const m=state.motion?.[person.id];
  return !!m && !m.vehicle && m.mode!=="driver" && m.locationId===person.locationId && !m.route?.length &&
    worldDistance(m,{x:m.finalX ?? m.x,y:m.finalY ?? m.y})<1.5;
}

const percent = ({x,y}) => toPercent(x,y);
const offsetX = n => n / WORLD.width * 100;
const offsetY = n => n / WORLD.height * 100;

function inside(m,b) {
  const [w,h]=roomSize(b);
  return Math.abs(m.x-b.x)<=offsetX(w/2) && Math.abs(m.y-b.y)<=offsetY(h/2);
}

// The landing projects into the pond. Approach its landward end from the
// north or south sidewalk, never from a vehicle drop-off across the water.
function bankAccess(point) {
  if (point.x >= bank.x && point.x < 1170 && point.y > 550 && point.y < 850)
    return {x:bank.x, y:734}; // plaza path between the fountain and cottages
  const [north,south] = STREETS.horizontal;
  return {x:bank.x,y:point.y < (north+south)/2 ? north+44 : south-44};
}
// A new assignment can arrive mid-journey. Exit a room only if inside it.
function departure(m,toward) {
  if (m.pose === "fishing" && toward) {
    const here = toPixels(m);
    if (here.x >= landing.x-1 && here.x <= bank.x+1 && Math.abs(here.y-bank.y) < 2) {
      const from = bankAccess(toward);
      return {from,leave:[percent(bank),percent(from)]};
    }
  }
  const old=buildings.find(b=>inside(m,b));
  if(!old) return {from:toPixels(m), leave:[]};
  if (old.type === "square" && m.y < old.y) {
    // Leave the north terrace beside the bakery without cutting through water.
    const from = { x:toPixels(m).x, y:toPixels(old).y - 74 };
    return {from, leave:[percent(from)]};
  }
  const from=buildingDoor(old), exit=percent(from);
  let leave=[exit];
  if (old.type === "club" && m.y < old.y - offsetY(43)) {
    // Exit around the console instead of walking through the turntables.
    const aisle = old.x + offsetX(21);
    leave = [{x:aisle, y:m.y}, {x:aisle, y:old.y - offsetY(31)}, {x:old.x,y:old.y+offsetY(44)}, exit];
  } else if (old.type === "club") {
    // Return through the gap beside the guard, clear of the velvet rope.
    const y = old.y + offsetY(44);
    leave = [{x:m.x,y}, {x:old.x,y}, exit];
  } else if(old.type==="church" || old.type==="graveyard") {
    leave = [...ceremonyAisle(old,m).reverse(),exit];
  } else if(old.type==="restaurant") {
    const aisle=old.x+offsetX(100);
    leave=m.y<old.y+1 ? [{x:aisle,y:m.y},{x:aisle,y:exit.y},exit]
      : [{x:m.x,y:old.y+offsetY(62)},exit];
  } else if(old.type==="office") {
    const aisle=old.x+offsetX(m.x<old.x ? -31 : 31);
    leave=[{x:aisle,y:m.y},{x:aisle,y:exit.y},exit];
  }
  return {from,leave};
}
function ceremonyAisle(b,target) {
  if (b.type === "church") {
    const x=b.x+offsetX(target.x < b.x ? -10 : 10);
    const y=target.y-(target.pose==="sitting" || Math.abs(target.x-b.x)>offsetX(18) ? offsetY(10) : 0);
    return [{x,y:b.y+offsetY(49)}, {x,y}, {x:target.x,y}];
  }
  // Approach the far side of a headstone from the path between the rows.
  const y=target.x < b.x-offsetX(16) ? b.y+offsetY(12) : target.y;
  return [{x:b.x,y}, {x:target.x,y}];
}
function enterRoom(b,door,target) {
  if (b?.type === "church" || b?.type === "graveyard")
    return [...ceremonyAisle(b,target),target];
  if (!b) return [target];
  if (b.type === "club") {
    if (target.pose === "queue") {
      // Walk around the right-hand stanchion to the tail of the line.
      return [{x:b.x + offsetX(lineEntry.x + 3), y:b.y + offsetY(69)}, target];
    }
    // Follow the front border before turning toward either terrace. The
    // same aisle keeps late dancers clear of those already in the front row.
    if (Math.abs(target.x-b.x) > offsetX(30)) {
      const side = Math.sign(target.x-b.x);
      const y = b.y + offsetY(44);
      return [{x:b.x+offsetX(6),y}, {x:b.x+side*offsetX(40),y}, target];
    }
    if (target.pose === "dance" && target.y < b.y)
      return [{x:b.x-offsetX(5),y:b.y+offsetY(22)}, target];
    if (target.pose !== "dj") return [target];
    const x = b.x + offsetX(21);
    return [{x,y:b.y - offsetY(31)}, {x,y:target.y}, target];
  }
  if(b.type==="restaurant" || b.type==="office") {
    const x=b.x+offsetX(b.type==="restaurant" ? 100 : target.x<b.x ? -31 : 31);
    return [{x,y:door.y},{x,y:target.y},target];
  }
  return [{x:b.x,y:target.y},target];
}
function dismount(m) {
  delete m.vehicle;
  delete m.waitingBus;
  delete m.busNext;
  delete m.busStop;
  delete m.dwell;
  delete m.patrolIndex;
  m.mode="walk";
}
function journey(m,person,b,target,service) {
  dismount(m);
  m.locationId=person.locationId;
  // The bakery is across the north edge of the open plaza. Its customers
  // use the market alley, not the square's south entrance through the fountain.
  if(b && inside(m,b) && !target.bakery && !target.pier) {m.route=[target];return;}
  const {from,leave}=departure(m,toPixels(target));
  const to=target.pier ? bankAccess(from) : target.bakery ? {x:toPixels(target).x, y:toPixels(b).y-74} :
    b ? buildingDoor(b) : toPixels(target);
  const path=service ? planCommute(person,from,to,buildings,service) : commuteRoute(from,to,buildings);
  const approach=target.pier ? [percent(bank),target] : target.bakery ? [target] : enterRoom(b,percent(to),target);
  m.route=[...leave,...path,...approach];
}

// Reserve only crossings a walker is about to use. Look far enough ahead
// for the whole bus to clear the stripes, including the current time step.
// Take one snapshot before moving anyone, so list order cannot change priority.
const halfLength = {bus:32, car:20, bike:10};
const clearanceTime = 2 * (halfLength.bus + STREETS.stopGap) / SPEED.bus;
function crossingTraffic(state,targets,seconds) {
  const occupied = [];
  for (const person of state.people) {
    const m = state.motion[person.id], target = targets[person.id];
    if (!person.alive || !m || !target || m.vehicle || m.waitingBus ||
        (m.mode==="escort" && !m.route?.length)) continue;
    let budget = (seconds + clearanceTime) * SPEED.walk * (travelMode(person)==="run" ? 1.6 : 1);
    let a = toPixels(m);
    for (const point of m.route?.length ? m.route : [target]) {
      if (point.vehicle || point.board != null || budget <= 0) break;
      const b = toPixels(point), dx = b.x-a.x, dy = b.y-a.y, length = Math.hypot(dx,dy);
      if (length < .001) continue;
      const horizontal = Math.abs(dy) > Math.abs(dx); // road, perpendicular to the walker
      const along = horizontal ? a.x : a.y, start = horizontal ? a.y : a.x;
      const end = start + (horizontal ? dy : dx) * Math.min(1,budget/length);
      for (const road of horizontal ? STREETS.horizontal : STREETS.vertical) {
        if (Math.min(start,end) > road + STREETS.asphalt/2 ||
            Math.max(start,end) < road - STREETS.asphalt/2) continue;
        for (const junction of horizontal ? STREETS.vertical : STREETS.horizontal) {
          const stripe = junction + Math.sign(along-junction) * STREETS.crosswalkOffset;
          if (Math.abs(along-stripe) <= 14) occupied.push({horizontal,road,stripe,walker:m});
        }
      }
      budget -= length;
      a = b;
    }
  }
  return occupied;
}

function stopDistance(m,dx,dy,crossings) {
  const horizontal = Math.abs(dx) > Math.abs(dy), position = toPixels(m);
  const along = horizontal ? position.x : position.y, lane = horizontal ? position.y : position.x;
  const direction = Math.sign(horizontal ? dx : dy);
  let limit = Infinity;
  for (const c of crossings) {
    if (m === c.walker || horizontal !== c.horizontal || Math.abs(lane-c.road) > STREETS.asphalt/2) continue;
    const ahead = direction * (c.stripe-along) - halfLength[m.vehicle];
    // A vehicle already spanning the crossing should clear it. Never reverse.
    if (ahead > 0) limit = Math.min(limit,Math.max(0,ahead-STREETS.stopGap));
  }
  return limit;
}

// Consume time across waypoints so transitions between walking and driving
// cannot spend an entire frame at the wrong speed. A ticket blocks further
// progress until rideBus has synchronized the rider and the driver.
function travel(m, seconds, target, walkingSpeed, crossings) {
  let total=0;
  while(seconds>0) {
    const p=m.route?.[0] || target;
    if(!p || p.board!=null)break;
    const dx=(p.x-m.x)*WORLD.width/100, dy=(p.y-m.y)*WORLD.height/100;
    const distance=Math.hypot(dx,dy);
    const speed=p.vehicle ? SPEED[p.vehicle] : walkingSpeed;
    if(p.vehicle)m.vehicle=p.vehicle;
    else delete m.vehicle;
    m.targetX=p.x; m.targetY=p.y;
    if(distance>.1)m.facing=Math.abs(dx)>Math.abs(dy)
      ? dx>0?"east":"west" : dy>0?"south":"north";
    const step = p.vehicle && crossings.length
      ? Math.min(seconds*speed,stopDistance(m,dx,dy,crossings)) : seconds*speed;
    if(distance<=step+.00001) {
      m.x=p.x; m.y=p.y;
      total+=distance;
      seconds-=distance/speed;
      if(m.route?.length) {m.route.shift();continue;}
      break;
    }
    m.x+=offsetX(dx/distance*step);
    m.y+=offsetY(dy/distance*step);
    total+=step;
    break;
  }
  m.moved=total>.05;
  return total;
}

function advanceGait(m, distance, milliseconds, cycle) {
  const turn=Math.PI*2;
  m.gaitPhase=((m.gaitPhase||0)+Math.min(distance/cycle*turn,milliseconds*.022))%turn;
}

// Once the passenger stops at the curb, step around them to the rear door.
// A straight line would put the two bodies through each other on the far side.
function stepAround(passenger,from,to) {
  const center=toPixels(passenger), a=toPixels(from), b=toPixels(to);
  const start=Math.atan2(a.y-center.y,a.x-center.x);
  const turn=Math.atan2(b.y-center.y,b.x-center.x)-start;
  const arc=Math.atan2(Math.sin(turn),Math.cos(turn));
  const steps=Math.ceil(Math.abs(arc)/(Math.PI/3));
  const route=[];
  for(let i=1;i<steps;i++) {
    const angle=start+arc*i/steps;
    route.push(toPercent(center.x+10*Math.cos(angle),center.y+10*Math.sin(angle)));
  }
  return [...route,to];
}

// One pedestrian path, with the two walkers straddling its center line.
// Translating every turn by the same amount keeps their strides in sync
// through crossings and the entrance, regardless of resident update order.
function moveEscort(state, c, cell, seconds, milliseconds, crossings) {
  const person=state.people.find(p=>p.id===c.robberId);
  const m=state.motion[c.robberId], cop=state.motion[c.officerId];
  const jail=buildings.find(b=>b.id===person.locationId);
  if(!m || !cop || !jail || !cell)return;
  const t=c.transport;
  if(t.stage!=="pickup" && t.stage!=="handoff") {
    advanceCar(state,c,seconds,(car,dt)=>travel(car,dt,null,SPEED.walk,crossings));
    // The officer walks on the side closest to the rear of the parked car.
    if(t.stage==="handoff")c.side=cop.x<m.x?-1:1;
    return;
  }
  const marks=t.stage==="pickup"?pickupMarks(t):null;
  const target=marks?.suspect ?? cell;
  const dx=offsetX(9*c.side), dy=offsetY(4);
  const alongside=p=>({x:p.x+dx,y:p.y+dy});
  if(m.mode!=="escort" || m.finalX!==target.x || m.finalY!==target.y ||
     (!marks && m.locationId!==jail.id)) {
    // A saved pair already has a translated route. Keep the remaining turns
    // verbatim so reloading cannot send them back toward the last intersection.
    const last=m.route?.at(-1);
    if(last?.x!==target.x || last.y!==target.y) {
      if(marks) {
        dismount(m);
        // The car is parked at the sidewalk. Keep short approaches on it.
        m.route=worldDistance(m,target)<28 ? [target] :
          commuteRoute(toPixels(m),toPixels(target),buildings);
        if(!m.route.length)m.route=[target];
      } else {
        const door=percent(buildingDoor(jail));
        if(worldDistance(m,door)<45) {
          dismount(m);
          m.route=[door,...enterRoom(jail,door,target)];
        } else journey(m,person,jail,target,null);
      }
      if(m.route.length>1 && worldDistance(m,m.route[0])<.01)m.route.shift();
      m.route=m.route.map((p,i,route)=>i===route.length-1 ? p : {x:p.x-dx/2,y:p.y-dy/2});
    }
    const locationId=marks?null:jail.id;
    Object.assign(m,{mode:"escort",locationId,pose:"cuffed",stationFacing:target.facing||m.facing,finalX:target.x,finalY:target.y});
    dismount(cop);
    const end=marks?.officer ?? alongside(target);
    const route=m.route.map(alongside);
    if(marks)route.push(...stepAround(target,alongside(target),end));
    Object.assign(cop,{mode:"escort",locationId,pose:"idle",stationFacing:dx>0?"west":"east",
      finalX:end.x,finalY:end.y,route});
  }
  // A responder may still be stepping in after an exchange. Never let the
  // detainee start walking until the officer is in position.
  const join=alongside(m);
  if(m.route.length && worldDistance(cop,join)>.01) {
    m.moved=false;
    const route=cop.route;
    cop.route=[join];
    const distance=travel(cop,seconds,join,SPEED.walk,[]);
    cop.route=route;
    advanceGait(cop,distance,milliseconds,gaitCycle(false));
    return;
  }
  for(const actor of [m,cop]) {
    const distance=travel(actor,seconds,null,SPEED.walk,[]);
    advanceGait(actor,distance,milliseconds,gaitCycle(false));
  }
  if(marks && !m.route.length && !cop.route.length) {
    t.stage="boarding";
    t.elapsed=0;
  }
}

function runService(state,seconds,crossings) {
  // Finish the current leg before ending a shift. No new tickets are
  // issued after hours, even when a bus is still moving to the last stop.
  const driver=state.people.find(p=>{
    const m=state.motion[p.id];
    return p.alive && m && !crimeDirective(state,p) && (
      busDriverOnDuty(p,state.hour) ||
      (m.mode==="driver" && m.vehicle==="bus" && m.busStop==null));
  });
  const service={driver:driver && state.motion[driver.id],count:0,cars:0,
    closing:driver && !busDriverOnDuty(driver,state.hour)};
  for(const m of Object.values(state.motion)) {
    if(m.vehicle==="passenger")service.count++;
    if(m.vehicle==="car" || m.route?.some(p=>p.vehicle==="car"))service.cars++;
  }
  const m=service.driver;
  if(!m)return service;
  if(m.mode!=="driver") {
    dismount(m);
    const {from,leave}=departure(m);
    m.mode="driver"; m.locationId=driver.locationId;
    m.busNext=nearestStop(from);
    const stop=BUS_STOPS[m.busNext];
    m.route=[...leave,...commuteRoute(from,stop.curb,buildings),percent(stop)];
  }
  driveBus(m,seconds,(bus,dt)=>travel(bus,dt,null,SPEED.walk,crossings));
  const next=percent(BUS_STOPS[m.busNext]);
  m.finalX=next.x; m.finalY=next.y;
  return service;
}

export function advanceMovement(state,targets,elapsed) {
  const arrived=new Set();
  if(state.running===false || elapsed<=0)return arrived;
  const milliseconds=Math.min(elapsed,1000);
  const seconds=milliseconds/1000*Math.min(viewSpeed(state),10);
  // Update the driver before riders, regardless of resident list order.
  const crossings=crossingTraffic(state,targets,seconds);
  const service=runService(state,seconds,crossings);
  const escorted=new Set();
  for(const c of state.crimeEncounters||[]) {
    if(c.phase!=="escort")continue;
    moveEscort(state,c,targets[c.robberId],seconds,milliseconds,crossings);
    escorted.add(c.robberId);
    escorted.add(c.officerId);
  }
  for(const person of state.people) {
    let target=targets[person.id];
    const m=state.motion[person.id];
    if(!target || !m || m===service.driver || escorted.has(person.id))continue;
    if(!person.alive) {
      if(m.vehicle || m.waitingBus) {dismount(m);m.route=[];}
      continue;
    }
    if (!target.bakery) delete m.bakeryWait;
    const directive=crimeDirective(state,person);
    const patrol=!directive && isPatrolling(person,state.hour);
    if(directive)target=directive.target;
    if(patrol)target={...patrolPoint(person,m),pose:"patrol",facing:m.facing||"south"};
    const b=buildings.find(b=>b.id===person.locationId);
    const changed=Math.hypot((m.finalX??target.x)-target.x,(m.finalY??target.y)-target.y)>.25;
    const rerouting=m.locationId!==person.locationId;
    if(!directive && m.vehicle==="passenger" && service.driver && (service.closing||rerouting)) {
      m.x=service.driver.x; m.y=service.driver.y;
      m.facing=service.driver.facing; m.moved=service.driver.moved;
      if(service.driver.busStop==null)continue;
    }
    const interrupted=m.mode==="driver" || m.mode==="patrol" || m.mode?.startsWith("crime:") ||
      ((!service.driver || service.closing) && m.route?.some(p=>p.board!=null));
    if(directive) {
      if(m.mode!==directive.key || changed) {
        dismount(m);
        // Dispatch from a station desk uses the same entrance as a shift change.
        const {from,leave}=directive.leaveStation ? departure(m) : {from:toPixels(m),leave:[]};
        m.route=worldDistance(m,target)<1.5 ? [] : directive.secure ? [target] :
          [...leave,...commuteRoute(from,toPixels(target),buildings)];
        m.mode=directive.key;
      }
    } else if(patrol) {
      if(m.mode!=="patrol" || !m.route?.length) {
        const index=m.patrolIndex;
        dismount(m);
        m.patrolIndex=index;
        const {from,leave}=departure(m);
        m.route=[...leave,...commuteRoute(from,toPixels(target),buildings)];
        m.mode="patrol";
      }
      m.locationId=person.locationId;
    } else if(interrupted || rerouting || (!!target.pier !== (m.pose==="fishing"))) {
      // A cancelled service, crime or patrol resumes from the street.
      journey(m,person,b,target,interrupted ? null : service);
    } else if(changed) {
      // Queue changes replace only the indoor approach, never a street leg.
      if (target.bakery) {
        // Change only the last step when a spot at the counter opens up.
        if (m.route?.length) m.route[m.route.length-1]=target;
        else m.route=[target];
      } else if (b?.type === "club") {
        // Walk straight along the rope, then turn onto the deck on admission.
        m.route = target.pose === "queue" ? [target] : enterRoom(b,null,target);
      } else if(m.route?.length) {
        const end=enterRoom(b,b?percent(buildingDoor(b)):target,target);
        const replace=Math.min(m.route.length,end.length);
        m.route.splice(-replace,replace,...end.slice(-replace));
      } else {
        const y=(b?.y??target.y)+(b?.type==="restaurant" ? offsetY(16) : .8);
        m.route=[{x:m.x,y},{x:target.x,y},target];
      }
    }
    m.finalX=target.x; m.finalY=target.y;
    m.pose=target.pose; m.stationFacing=target.facing;
    if(rideBus(m,service.driver,service))continue;
    if(directive && !m.route?.length && worldDistance(m,target)>=1.5) {m.moved=false;continue;}
    const running=travelMode(person)==="run";
    const travelled=travel(m,seconds,target,SPEED.walk*(running?1.6:1),crossings);
    advanceGait(m,travelled,milliseconds,m.vehicle==="bike"?48:gaitCycle(running)*strideRatio(person));
    if(worldDistance(m,target)<1.5 && !m.route?.length) {
      if(patrol)m.patrolIndex=(m.patrolIndex+1)%4;
      else arrived.add(person.id);
    }
  }
  return arrived;
}
