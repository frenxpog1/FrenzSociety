import assert from "node:assert/strict";
import test from "node:test";
import { buildings } from "../src/constants.js";
import { STREETS, buildingDoor, streetDistance, toPercent, toPixels } from "../src/layout.js";
import { pedestrianPath } from "../src/navigation.js";
import { policeRoute } from "../src/police-route.js";
import { BUS_STOPS } from "../src/transit.js";

const jail=buildings.find(b=>b.id==="jail-1");
const heading={east:[1,0],south:[0,1],west:[-1,0],north:[0,-1]};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function checkStop(stop) {
  const [dx,dy]=heading[stop.facing];
  const car=toPixels(stop),exit=toPixels(stop.curb);
  const right=(exit.y-car.y)*dx-(exit.x-car.x)*dy;
  const forward=(exit.x-car.x)*dx+(exit.y-car.y)*dy;
  assert.ok(Math.abs(right-22)<.001 && Math.abs(forward+6.5)<.001,
    "rear passenger waits outside the door swing");
  assert.ok(streetDistance(exit.x,exit.y)>STREETS.asphalt/2,"exit on sidewalk");
  assert.ok(streetDistance(car.x,car.y)<=STREETS.asphalt/2-10,"tires on road");
  for(const at of dx ? STREETS.vertical : STREETS.horizontal)
    assert.ok(Math.abs((dx ? car.x : car.y)-at)>STREETS.crosswalkOffset+STREETS.stopGap+20);
  for(const bus of BUS_STOPS)
    if(bus.facing===stop.facing)assert.ok(distance(car,bus)>52,"clear of jeepney stop");
}

function checkDrive({pickup,drop,route}) {
  checkStop(pickup);
  checkStop(drop);
  let a=toPixels(pickup), [ux,uy]=heading[pickup.facing];
  for(const waypoint of route) {
    assert.equal(waypoint.vehicle,"car");
    const b=toPixels(waypoint), length=distance(a,b);
    assert.ok(length>.01);
    const dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
    assert.ok(dx*ux+dy*uy>.95,"curve follows the previous heading");
    for(let n=0;n<length;n+=5)
      assert.ok(streetDistance(a.x+n*dx,a.y+n*dy)<=20,"driving stays on asphalt");
    a=b; ux=dx; uy=dy;
  }
  assert.ok(distance(a,toPixels(drop))<.001);
  const [dx,dy]=heading[drop.facing];
  assert.ok(dx*ux+dy*uy>.999);
}

test("school robbery uses the near sidewalk and parks by the jail entrance",()=>{
  const from=toPercent(1096,426), trip=policeRoute(from,jail);
  checkDrive(trip);
  assert.equal(trip.pickup.facing,"west");
  assert.equal(trip.drop.facing,"west");
  assert.ok(distance({x:1096,y:429},toPixels(trip.pickup.curb))<.001);
  assert.ok(distance(buildingDoor(jail),toPixels(trip.drop.curb))<45);
  assert.ok(trip.route.every((p,i)=>p.x<(trip.route[i-1]||trip.pickup).x));
});

test("the Willow Avenue arrest uses two curved turns to reach Park Street",()=>{
  const from=toPercent(1356,975), trip=policeRoute(from,jail);
  checkDrive(trip);
  assert.equal(trip.pickup.facing,"east");
  assert.equal(trip.drop.facing,"west");
  assert.ok(distance({x:1277.5,y:971},toPixels(trip.pickup.curb))<.001);
  assert.ok(trip.route.some(p=>toPixels(p).x>STREETS.vertical[1]));
  assert.deepEqual(policeRoute(JSON.parse(JSON.stringify(from)),{...jail}),trip);
});

test("escorts reach a curb along the path instead of circling a row of houses",()=>{
  for(const [x,y,limit] of [[430,1238,340],[2040,1240,640]]) {
    const from=toPercent(x,y), trip=policeRoute(from,jail);
    checkDrive(trip);
    const path=pedestrianPath({x,y},toPixels(trip.pickup.curb),buildings);
    assert.ok(path.length>1);
    const walked=path.slice(1).reduce((sum,p,i)=>sum+distance(path[i],p),0);
    assert.ok(walked<limit,`pickup at ${x},${y} takes ${walked} pixels`);
    // The saved arrest origin must still reconstruct the same driving route.
    buildings.push({...buildings[0],id:"added-house",...toPercent(x<1000?600:1700,1240)});
    try {
      assert.deepEqual(policeRoute({...from},{...jail}),trip);
    } finally {
      buildings.pop();
    }
  }
});

test("junctions, bus bays, near-jail arrests and outlying streets keep legal curb access",()=>{
  const origins=[...BUS_STOPS.map(stop=>stop.curb),buildingDoor(jail),
    {x:200,y:426},{x:60,y:110},{x:2120,y:1440},{x:1400,y:930},{x:760,y:470}];
  for(const {x,y} of origins) {
    const from=toPercent(x,y);
    checkDrive(policeRoute(from,jail));
    checkDrive(policeRoute(from,{...jail,...toPercent(1560,680)}));
  }
});
