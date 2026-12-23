import test from "node:test";
import assert from "node:assert/strict";
import { buildings, jobs, busJob } from "../src/constants.js";
import { createSnapshot, decodeSnapshot } from "../src/persistence.js";
import { streetDistance, toPercent, toPixels } from "../src/layout.js";
import { advanceMovement, hasArrived, worldDistance } from "../src/movement.js";
import { personTargets } from "../src/spaces.js";
import { BUS_STOPS, BUS_CAPACITY, initialBusMotion, restoreTransit, rideBus } from "../src/transit.js";

function commuter(id, home, destination) {
  return { id, alive:true, homeId:home, locationId:destination, status:"Working" };
}
function town(...people) {
  const driver={id:"driver",alive:true,status:"Driving the town bus",locationId:"town-square",
    homeId:"house-4",job:{...busJob,title:busJob.name}};
  const origins=personTargets({people:people.map(p=>({...p,locationId:p.homeId}))},buildings);
  const state={people:[...people,driver],motion:{driver:initialBusMotion()},hour:9,speed:1,running:true};
  for (const p of people)state.motion[p.id]={...origins[p.id],locationId:p.homeId,route:[]};
  return state;
}
function tick(state,elapsed=50) {
  return advanceMovement(state,personTargets(state,buildings),elapsed);
}
function until(state,predicate) {
  for(let i=0;i<2000;i++)if(predicate(tick(state)))return;
  assert.fail("commute did not complete");
}
const rider=()=>commuter("person-15","house-8","office-2");

test("an actual driver picks up a waiting resident and drops them off before walking to work",()=>{
  const passenger=rider(), state=town(passenger);
  const bus=state.motion.driver, m=state.motion[passenger.id], stops=new Set();
  until(state,()=>m.waitingBus);
  const ticket=m.route[0], curb=BUS_STOPS[ticket.board].curb;
  assert.ok(worldDistance(m,toPercent(curb.x,curb.y))<.1);
  until(state,()=>m.vehicle==="passenger");
  assert.equal(bus.busStop,ticket.board);
  assert.equal(worldDistance(bus,m),0);
  state.hour++; // an hourly salary update doesn't interrupt a trip
  until(state,arrived=>{
    if(bus.busStop!=null)stops.add(bus.busStop);
    if(m.vehicle==="passenger"){
      assert.equal(worldDistance(bus,m),0);
      assert.equal(m.facing,bus.facing);
    }
    assert.ok(!arrived.has("driver"));
    return !m.vehicle;
  });
  assert.equal(bus.busStop,ticket.exit);
  assert.ok(stops.size>=2);
  assert.equal(hasArrived(state,passenger),false);
  until(state,arrived=>arrived.has(passenger.id));
  assert.equal(hasArrived(state,passenger),true);
  assert.equal(m.pose,"typing");
});

test("cars and bikes use road lanes for part of the trip and arrive on foot",()=>{
  const bike=commuter("person-10","house-5","office-1"), car=commuter("person-6","house-3","office-2");
  const state=town(bike,car);
  const seen=new Map();
  until(state,arrived=>{
    for(const p of [bike,car]){
      const m=state.motion[p.id];
      if(!m.vehicle)continue;
      seen.set(p.id,m.vehicle);
      const {x,y}=toPixels(m);
      assert.ok(streetDistance(x,y)<24);
      assert.equal(hasArrived(state,p),false);
    }
    return arrived.has(car.id)&&arrived.has(bike.id);
  });
  assert.equal(seen.get(car.id),"car");
  assert.equal(seen.get(bike.id),"bike");
  assert.ok(!state.motion[car.id].vehicle && !state.motion[bike.id].vehicle);
});

test("driver and passengers finish the last leg after hours and nobody waits indefinitely",()=>{
  const passenger=rider(), s=town(passenger);
  const m=s.motion[passenger.id], bus=s.motion.driver;
  until(s,()=>m.vehicle==="passenger"&&bus.busStop==null);
  s.hour=18;
  Object.assign(s.people.at(-1),{status:"At home",locationId:"house-4"});
  tick(s);
  assert.equal(m.vehicle,"passenger");
  until(s,()=>!m.vehicle);
  assert.ok(bus.busStop!=null);
  until(s,arrived=>arrived.has(passenger.id) && arrived.has("driver"));
  assert.ok(!bus.vehicle && !m.waitingBus);
});

test("waiters resume from the curb when bus service is cancelled",()=>{
  const p=rider(), s=town(p), m=s.motion[p.id];
  until(s,()=>m.waitingBus);
  s.people.at(-1).alive=false;
  const start={...m};
  tick(s);
  assert.ok(worldDistance(m,start)<4);
  assert.ok(!m.waitingBus&&!m.route.some(point=>point.board!=null));
  until(s,arrived=>arrived.has(p.id));
});

test("destination changes plan from a traveler's current street position",()=>{
  const p=commuter("person-6","house-3","office-2"), s=town(p), m=s.motion[p.id];
  until(s,()=>m.vehicle==="car");
  const start={...m};
  p.locationId="house-3";
  tick(s);
  assert.ok(worldDistance(m,start)<8);
  assert.ok(!m.route.some(q=>toPixels(q).x>1650),"no exit from the abandoned office");
  until(s,arrived=>arrived.has(p.id));
});

test("paused journeys freeze, fast time moves the bus, and validated transit metadata survives a save",()=>{
  const p=rider(), s=town(p);
  until(s,()=>s.motion[p.id].vehicle==="passenger"&&s.motion.driver.busStop==null);
  const snapshot=structuredClone(s.motion);
  s.running=false; tick(s,500);
  assert.deepEqual(s.motion,snapshot);
  Object.assign(s,{day:1,relationships:{},townTreasury:0,casinoBankroll:5000,deathAge:82,populationSize:15,resumeDelay:0});
  for(const person of s.people)Object.assign(person,{name:person.id,ageDays:9000,hunger:20,energy:70,happiness:80,money:200});
  Object.assign(s,decodeSnapshot(JSON.stringify(createSnapshot(s,buildings,jobs))).state);
  assert.equal(s.motion[p.id].vehicle,"passenger");
  assert.equal(s.motion.driver.vehicle,"bus");
  s.running=true; s.speed=3;
  tick(s,100);
  assert.ok(Math.abs(worldDistance(s.motion.driver,snapshot.driver)-32.4)<.01);
  assert.equal(worldDistance(s.motion[p.id],s.motion.driver),0);
  until(s,arrived=>arrived.has(p.id));
  assert.throws(()=>restoreTransit({route:[{board:0,exit:800}]},{route:[{}]}),/transit/);
  assert.throws(()=>restoreTransit({mode:"driver",busNext:1,busStop:1,dwell:Infinity},{route:[]}),/transit/);
});
test("a full bus leaves extra riders waiting at the curb",()=>{
  const bus=initialBusMotion(), seats={count:0};
  for(let i=0;i<=BUS_CAPACITY;i++){
    const m={route:[{board:0,exit:1}]};
    rideBus(m,bus,seats);
    assert.equal(m.vehicle==="passenger",i<BUS_CAPACITY);
    assert.equal(!!m.waitingBus,i===BUS_CAPACITY);
  }
  assert.equal(seats.count,BUS_CAPACITY);
});
