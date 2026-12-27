import test from "node:test";
import assert from "node:assert/strict";
import { drawPatrolCar, patrolRiderAt } from "../src/streets.js";
import { newTransport, patrolView } from "../src/police-transport.js";
import { toPercent, toPixels } from "../src/layout.js";

const driver = {id:"cop", alive:true, job:{title:"Police Officer (Day)"}};
const prisoner = {id:"detainee", alive:true, status:"Arrested"};

function frame(car, time=0) {
  const operations=[];
  let depth=0;
  const ctx=new Proxy({}, {get(_,key) {
    if (key==="createLinearGradient") return ()=>({addColorStop(){}});
    return (...args)=>{
      for (const arg of args) if (typeof arg==="number") assert.ok(Number.isFinite(arg),key);
      if (key==="save") depth++;
      if (key==="restore") assert.ok(--depth>=0);
      operations.push([key,...args]);
    };
  }});
  drawPatrolCar(ctx,car,time,prisoner.id);
  assert.equal(depth,0);
  return operations;
}

test("classic patrol sedan opens the curbside door before the driver takes the front seat",()=>{
  const transport=newTransport(toPercent(1096,426));
  function at(elapsed) {
    const view=patrolView({}, {transport:Object.assign(transport,{stage:"boarding",elapsed})});
    return {...view,...toPixels(view),driver:view.driverSeated && driver,prisoner:view.prisonerSeated && prisoner};
  }
  const parked=at(0), loading=at(1.37), driverDoor=at(4), loaded=at(4.8);
  const seats=car=>frame(car).filter(([op,x])=>op==="translate" && Math.abs(x)===4.4);
  assert.deepEqual(seats(parked),[]);
  assert.deepEqual(seats(loading),[["translate",4.4,5.2]]);
  assert.deepEqual(seats(loaded),[["translate",-4.4,-4.8],["translate",4.4,5.2]]);
  assert.ok(frame(loading).some(([op,v])=>op==="rotate" && v===-1.15));
  assert.ok(frame(driverDoor).some(([op,v])=>op==="rotate" && v===1.15));
  assert.deepEqual(frame(loaded),frame(loaded));
  assert.notDeepEqual(frame(loaded),frame(loaded,1/3));
});

test("tapping the front and rear of a turning patrol car picks the corresponding rider",()=>{
  for (const angle of [0,Math.PI/2,Math.PI,-Math.PI/2,Math.PI/4]) {
    const car={x:705,y:456,angle,driver,prisoner};
    const seat=(left,forward)=>({
      x:car.x+left*Math.cos(angle)+forward*Math.sin(angle),
      y:car.y-left*Math.sin(angle)+forward*Math.cos(angle),
    });
    assert.equal(patrolRiderAt(car,seat(4.4,4.8)),driver);
    assert.equal(patrolRiderAt(car,seat(-4.4,-5.2)),prisoner);
    assert.equal(patrolRiderAt(car,seat(-13,-5.2)),undefined);
    assert.equal(patrolRiderAt({...car,prisoner:null},seat(-4.4,-5.2)),null);
  }
});
