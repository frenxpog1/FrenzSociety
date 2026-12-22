import { STREETS, toPercent } from "./layout.js";
import { commuteRoute } from "./navigation.js";

// The bus travels clockwise. Vehicles stay in the right lane, pedestrians
// approach an actual stop on the sidewalk and only board while it is stopped.
const [west, east] = STREETS.vertical, [north, south] = STREETS.horizontal;
const lane = 14, sidewalk = 44;
const midX = (west + east) / 2, midY = (north + south) / 2;
export const BUS_STOPS = [
  { name: "School", x: midX - 30, y: north + lane, side: "south", facing: "east",
    curb: { x: midX - 30, y: north + sidewalk } },
  { name: "East End", x: east - lane, y: midY - 10, side: "west", facing: "south",
    curb: { x: east - sidewalk, y: midY - 10 } },
  { name: "Café", x: midX + 10, y: south - lane, side: "north", facing: "west",
    curb: { x: midX + 10, y: south - sidewalk } },
  { name: "West End", x: west + lane, y: midY - 10, side: "east", facing: "north",
    curb: { x: west + sidewalk, y: midY - 10 } },
];
export const BUS_CAPACITY = 8;
export const SPEED = { walk: 58, bike: 88, car: 140, bus: 108 };
const secondsAtStop = 1.75;
const point = p => toPercent(p.x, p.y);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const validStop = i => Number.isInteger(i) && i >= 0 && i < BUS_STOPS.length;

export function busDriverOnDuty(person, hour) {
  return person.alive && !person.isChild && !person.jailHoursRemaining &&
    !person.mealOrder && person.job?.title === "Bus Driver" &&
    person.status === "Driving the town bus" &&
    hour >= person.job.starts && hour < person.job.ends;
}

export function initialBusMotion() {
  const first = BUS_STOPS[0];
  return { ...point(first), finalX:point(first).x, finalY:point(first).y, vehicle: "bus", mode: "driver", locationId: "town-square",
    busStop: 0, busNext: 0, dwell: secondsAtStop, route: [], facing: first.facing };
}

export function nearestStop(p) {
  let result = 0;
  for (let i=1; i<BUS_STOPS.length; i++)
    if (distance(p,BUS_STOPS[i].curb) < distance(p,BUS_STOPS[result].curb)) result=i;
  return result;
}

// Driver's route contains only the next leg. A loop cannot grow the saved path.
export function driveBus(m, seconds, travel) {
  if (validStop(m.busStop)) {
    const dwell = Math.min(m.dwell, seconds);
    m.dwell -= dwell;
    seconds -= dwell;
    if (seconds <= 0) { m.moved=false; return; }
    const start = BUS_STOPS[m.busStop];
    m.busNext = (m.busStop+1) % BUS_STOPS.length;
    const end = BUS_STOPS[m.busNext];
    const corner = m.busStop % 2 ? toPercent(start.x, end.y) : toPercent(end.x, start.y);
    m.route = [{...corner,vehicle:"bus"}, {...point(end),vehicle:"bus"}];
    delete m.busStop;
    delete m.dwell;
  }
  travel(m,seconds);
  if (m.route.length) return;
  m.vehicle="bus";
  m.busStop=m.busNext;
  m.facing=BUS_STOPS[m.busStop].facing;
  m.dwell=secondsAtStop;
}

// Track occupancy by the passengers themselves, avoiding a second, fragile
// roster. A missing bus or changed destination is handled by movement.js.
export function rideBus(m, driver, seats) {
  const ticket = m.route?.[0];
  if (!driver || !validStop(ticket?.board)) return false;
  if (m.vehicle !== "passenger") {
    m.moved = false;
    m.waitingBus = true;
    if (driver.busStop !== ticket.board || seats.count >= BUS_CAPACITY) return true;
    seats.count++;
    m.vehicle = "passenger";
    delete m.waitingBus;
    // The route overlay should lead forward to the drop-off, not back to boarding.
    Object.assign(ticket, point(BUS_STOPS[ticket.exit]));
  }
  m.x = driver.x; m.y = driver.y;
  m.facing = driver.facing; m.moved = driver.moved;
  if (driver.busStop !== ticket.exit) return true;
  seats.count--;
  delete m.vehicle;
  m.route.shift(); // first remaining point is the drop-off curb
  return false;
}

// Compute lane centerlines for every legal direct, L or dog-leg connection
// between two roads. Curb access stays clear of intersections and crossings.
const roads = [
  ...STREETS.horizontal.map(at=>({at,horizontal:true})),
  ...STREETS.vertical.map(at=>({at,horizontal:false})),
];
function access(road, p) {
  let along = road.horizontal ? p.x : p.y;
  for (const cross of road.horizontal ? STREETS.vertical : STREETS.horizontal)
    if (Math.abs(along-cross)<102) along=cross+(along<cross ? -102 : 102);
  return road.horizontal ? {x:along,y:road.at} : {x:road.at,y:along};
}
const crossing = (a,b) => a.horizontal ? {x:b.at,y:a.at} : {x:a.at,y:b.at};
function connections(from, to) {
  const routes = [];
  for (const a of roads) for (const b of roads) {
    const x=access(a,from), y=access(b,to);
    if (a===b) routes.push([x,y]);
    else if (a.horizontal!==b.horizontal) routes.push([x,crossing(a,b),y]);
    else for (const c of roads) if(c.horizontal!==a.horizontal)
      routes.push([x,crossing(a,c),crossing(c,b),y]);
  }
  return routes;
}
function roadJourney(from,to,vehicle,buildings) {
  let best, score=Infinity;
  for (const points of connections(from,to)) {
    const last=points.length-1;
    let length=0;
    const normals=[];
    for(let i=0;i<last;i++){
      const a=points[i], b=points[i+1];
      length += distance(a,b);
      normals.push({x:Math.sign(a.y-b.y), y:Math.sign(b.x-a.x)});
    }
    if(length<160) continue;
    const curb=i=>{
      const n=normals[i ? last-1 : 0];
      return {x:points[i].x+n.x*sidewalk,y:points[i].y+n.y*sidewalk};
    };
    const pickup=curb(0), drop=curb(last);
    const accessTime=(distance(pickup,from)+distance(drop,to))/SPEED.walk;
    const cost=accessTime+length/SPEED[vehicle];
    if(cost>=score)continue;
    score=cost;
    const offset=vehicle==="bike" ? 23 : lane;
    const route=points.map((p,i)=>{
      const before=normals[i-1], after=normals[i];
      const x=p.x+offset*((before?.x||0)+(after?.x||0));
      const y=p.y+offset*((before?.y||0)+(after?.y||0));
      return {...toPercent(x,y),vehicle};
    });
    // Walk onto the lane and dismount before crossing to the far sidewalk.
    delete route[0].vehicle;
    best={pickup,drop,route};
  }
  if(!best) return null;
  return [...commuteRoute(from,best.pickup,buildings),...best.route,
    ...commuteRoute(best.drop,to,buildings)];
}

// Stable choices avoid random re-planning every animation frame. Short trips
// stay on foot. The bus is attractive for trips across the central blocks.
export function planCommute(person, from, to, buildings, service) {
  const span=distance(from,to);
  if (span>330 && !person.jailHoursRemaining) {
    let seed=0;
    for (const c of person.id) seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
    const choice=seed%7;
    const board=nearestStop(from), exit=nearestStop(to);
    if(service.driver && !service.closing && board!==exit && span>500 && (choice<3 || person.isChild)){
      const origin=BUS_STOPS[board], destination=BUS_STOPS[exit];
      return [...commuteRoute(from,origin.curb,buildings),{...point(origin),board,exit},
        ...commuteRoute(destination.curb,to,buildings)];
    }
    const car=!person.isChild && (choice===3 || choice===6) && span>600 && service.cars<3;
    if(car || choice===4 || choice===5 || (!service.driver && choice===0)) {
      const route=roadJourney(from,to,car?"car":"bike",buildings);
      if(route) {
        if(car)service.cars++;
        return route;
      }
    }
  }
  return commuteRoute(from,to,buildings);
}

// The normal decoder already bounds all coordinates. Only restore known
// travel modes and stop identifiers, never unchecked nested application state.
export function restoreTransit(raw,value) {
  const check = condition => { if(!condition) throw new Error("Invalid transit route."); };
  let ticket=false;
  for(let i=0;i<value.route.length;i++) {
    const p=raw.route[i], q=value.route[i];
    if(p.vehicle!=null) {
      check(["car","bike","bus"].includes(p.vehicle));
      check((p.vehicle==="bus")===(raw.mode==="driver"));
      q.vehicle=p.vehicle;
    }
    if(p.board!=null || p.exit!=null) {
      check(!ticket && raw.mode!=="driver" && !p.vehicle);
      check(validStop(p.board) && validStop(p.exit) && p.board!==p.exit);
      ticket=true;
      q.board=p.board; q.exit=p.exit;
    }
  }
  if(raw.vehicle!=null){
    check(["car","bike","bus","passenger"].includes(raw.vehicle));
    value.vehicle=raw.vehicle;
  }
  if(raw.waitingBus!=null) check(typeof raw.waitingBus==="boolean");
  if(raw.waitingBus===true) {
    check(!value.vehicle);
    value.waitingBus=true;
  }
  if(value.vehicle==="passenger" || value.waitingBus) check(validStop(value.route[0]?.board));
  if(raw.mode==="driver"){
    check(validStop(raw.busNext) && (!value.vehicle || value.vehicle==="bus"));
    value.mode="driver"; value.busNext=raw.busNext;
    if(raw.busStop!=null){
      check(value.vehicle==="bus" && !value.route.length && raw.busStop===raw.busNext &&
        Number.isFinite(raw.dwell) && raw.dwell>=0 && raw.dwell<=secondsAtStop);
      value.busStop=raw.busStop;
      value.dwell=raw.dwell;
    } else check(value.route.length>0 && raw.dwell==null);
  } else check(value.vehicle!=="bus" && raw.busNext==null && raw.busStop==null && raw.dwell==null);
  if(raw.mode==="patrol" && validStop(raw.patrolIndex)) {
    value.mode="patrol"; value.patrolIndex=raw.patrolIndex;
  }
}
