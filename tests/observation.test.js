import test from "node:test";
import assert from "node:assert/strict";
import { storyBubbles } from "../src/bubbles.js";
import { viewPitch, project, ground } from "../src/diorama/projection.js";
import { activityRate, streetSubject, viewSpeed, followStep } from "../src/observation.js";
import { advanceMovement, worldDistance } from "../src/movement.js";
import { createPeople } from "../src/people.js";
import { createSnapshot, decodeSnapshot } from "../src/persistence.js";
import { buildings, jobs } from "../src/constants.js";
import { state as defaults } from "../src/state.js";

test("the close camera lowers continuously and screen taps still resolve to the same ground", () => {
  let previous = Infinity;
  for (let i = 1; i < 101; i++) {
    const angle = viewPitch(.1 * i);
    assert.ok(angle <= previous && angle >= .4);
    previous = angle;
    for (const [x,z] of [[1100, 30],[-400,250],[0,-1000]]) {
      const p = project(x,z,0,angle);
      const q = ground(p.x,p.y,angle);
      assert.ok(Math.hypot(q.x-x,q.y-z)<1e-9);
      assert.ok(project(x,z,20,angle).y < p.y);
    }
  }
  assert.ok(viewPitch(6.5) < viewPitch(3));
});

test("street suggestion chooses a living walker over a passenger or sleeper and avoids needless switches", () => {
  const people = ["rider","sleep","gone","near","far"].map(id => ({id, alive:id!=="gone",status:id==="sleep"?"Sleeping":"Walking"}));
  const motion = Object.fromEntries(people.map(p => [p.id,{x:p.id==="far"?60:46, y:44, moved:true}]));
  motion.rider.vehicle = "passenger";
  assert.equal(streetSubject({people,motion}).id,"near");
  assert.equal(streetSubject({people,motion},"far").id,"far");
  assert.equal(streetSubject({people:people.slice(0,3),motion}),null);
});

test("walking pace slows the whole commute without replacing the saved speed", () => {
  const people = createPeople(15), id = people[0].id;
  const s = {...structuredClone(defaults), people, speed:3, followId:id, walkAlong:true, activitySeconds:1};
  assert.equal(viewSpeed(s),.3);
  assert.equal(activityRate(s),.3);
  const save = createSnapshot(s,buildings,jobs);
  assert.equal(decodeSnapshot(JSON.stringify(save)).state.speed,3);
  s.followId=null;
  assert.equal(viewSpeed(s),3);
  assert.equal(activityRate(s),Math.sqrt(3));
  const p={id:"walker",alive:true,locationId:"test",status:"Walking"};
  const initial={ x:35,y:40 };
  const target={ x:45,y:40 };
  const m={...initial,route:[target],finalX:45,finalY:40,locationId:"test"};
  const step={people:[p],motion:{walker:m},followId:p.id,walkAlong:true,speed:1};
  advanceMovement(step,{walker:target},1000);
  assert.ok(Math.abs(worldDistance(m,initial)-17.4)<1e-8);
  step.running=false;
  const still=structuredClone(m);
  advanceMovement(step,{walker:target},1000);
  assert.deepEqual(m,still);
});

test("the camera stays within the central 30 percent through a high-speed turn", () => {
  for (const distance of [-952, 380, 60, 10, -1, 0]) {
    for (const elapsed of [4, 16, 32, 100]) {
      const moved = followStep(distance, elapsed, 360);
      assert.ok(Math.abs(distance-moved) <= 54);
      assert.ok(Math.abs(moved) <= Math.abs(distance));
    }
  }
});

test("spoken lines stay clear of the toolbar and the phone follow panel", () => {
  const stub = () => {};
  const ctx = {save:stub, restore:stub, beginPath:stub, roundRect:stub, fill:stub,
    moveTo:stub, lineTo:stub, fillText:stub, measureText:line=>({width:line.length*7})};
  const p = {id:"speaker",name:"Gio",alive:true};
  const s = {activeChat:{personId:p.id,otherId:"friend",mood:"happy",startedAt:0,lines:[{text:"Save me a seat."}]}};
  const draw = (x,y,w,h) => storyBubbles(ctx,s,[{p,m:{},x,z:y}],()=>({x,y}),w,h,1,false);
  assert.equal(draw(245,708,1280,720).length,0);
  assert.equal(draw(245,375,1280,720).length,1);
  s.followId = p.id;
  assert.equal(draw(195,740,390,844).length,0);
  assert.equal(draw(195,260,390,844).length,1);
  assert.ok(draw(195,100,390,844)[0].y>100);
});
