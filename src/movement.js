import { viewSpeed } from "./observation.js";
import { crimeDirective } from "./crime.js";
import { isPatrolling, patrolPoint, travelMode } from "./resident-behavior.js";
import { commuteRoute } from "./navigation.js";
import { buildingDoor, toPercent, toPixels } from "./layout.js";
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

// locationId is the assigned destination, not necessarily the room occupied.
// On a shift change, only take an exit if physically inside the building.
function departure(m) {
  const old=buildings.find(b=>inside(m,b));
  if(!old) return {from:toPixels(m), leave:[]};
  const from=buildingDoor(old), exit=percent(from);
  let leave=[exit];
  if(old.type==="restaurant") {
    const aisle=old.x+offsetX(100);
    leave=m.y<old.y+1 ? [{x:aisle,y:m.y},{x:aisle,y:exit.y},exit]
      : [{x:m.x,y:old.y+offsetY(62)},exit];
  } else if(old.type==="office") {
    const aisle=old.x+offsetX(m.x<old.x ? -31 : 31);
    leave=[{x:aisle,y:m.y},{x:aisle,y:exit.y},exit];
  }
  return {from,leave};
}
function enterRoom(b,door,target) {
  if (!b) return [target];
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
  if(b && inside(m,b)) {m.route=[target];return;}
  const {from,leave}=departure(m);
  const to=b ? buildingDoor(b) : toPixels(target);
  const path=service ? planCommute(person,from,to,buildings,service) : commuteRoute(from,to,buildings);
  m.route=[...leave,...path,...enterRoom(b,percent(to),target)];
}

// Consume time across waypoints so transitions between walking and driving
// cannot spend an entire frame at the wrong speed. A ticket blocks further
// progress until rideBus has synchronized the rider and the driver.
function travel(m, seconds, target, walkingSpeed=SPEED.walk) {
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
    if(distance<=seconds*speed+.00001) {
      m.x=p.x; m.y=p.y;
      total+=distance;
      seconds-=distance/speed;
      if(m.route?.length) {m.route.shift();continue;}
      break;
    }
    const step=seconds*speed;
    m.x+=offsetX(dx/distance*step);
    m.y+=offsetY(dy/distance*step);
    total+=step;
    break;
  }
  m.moved=total>.05;
  return total;
}

function runService(state,seconds) {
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
  driveBus(m,seconds,travel);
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
  const service=runService(state,seconds);
  for(const person of state.people) {
    let target=targets[person.id];
    const m=state.motion[person.id];
    if(!target || !m || m===service.driver)continue;
    if(!person.alive) {
      if(m.vehicle || m.waitingBus) {dismount(m);m.route=[];}
      continue;
    }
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
        m.route=worldDistance(m,target)<1.5 ? [] : commuteRoute(toPixels(m),toPixels(target),buildings);
        m.mode=directive.key;
      }
    } else if(patrol) {
      if(m.mode!=="patrol" || !m.route?.length) {
        const index=m.patrolIndex;
        dismount(m);
        m.patrolIndex=index;
        m.route=commuteRoute(toPixels(m),toPixels(target),buildings);
        m.mode="patrol";
      }
      m.locationId=person.locationId;
    } else if(interrupted || rerouting) {
      // A cancelled service, crime or patrol resumes from the street.
      journey(m,person,b,target,interrupted ? null : service);
    } else if(changed) {
      // Queue changes replace only the indoor approach, never a street leg.
      if(m.route?.length) {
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
    const travelled=travel(m,seconds,target,SPEED.walk*(running?1.6:1));
    const turn=Math.PI*2, cycle=m.vehicle==="bike"?48:gaitCycle(running)*strideRatio(person);
    m.gaitPhase=((m.gaitPhase||0)+Math.min(travelled/cycle*turn,milliseconds*.022))%turn;
    if(worldDistance(m,target)<1.5 && !m.route?.length) {
      if(patrol)m.patrolIndex=(m.patrolIndex+1)%4;
      else arrived.add(person.id);
    }
  }
  return arrived;
}
