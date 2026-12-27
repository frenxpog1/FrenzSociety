import assert from "node:assert/strict";
import test from "node:test";
import { makeKit } from "../src/diorama/kit.js";
import { slab } from "../src/diorama/court.js";
import { dunkMotion, dunkDuration } from "../src/diorama/dunk.js";
import { drawSideline } from "../src/diorama/sideline.js";
import * as form from "../src/diorama/anatomy.js";

function frame(t) {
  const k = makeKit({},true), friends = [];
  k.at(0,slab,0);
  k.box = k.beam = k.shade = () => {};
  let person;
  k.model = (shape,x,y,z,w,h) => {
    if (shape===form.hips) {
      person = {hip:k.point(x,y,z), feet:[], hands:[]};
      friends.push(person);
    }
    if (shape===form.shoe && h===1) person.feet.push(k.point(x,y,z));
  };
  k.limb = (shape,a,b) => {
    if (shape===form.hand) person.hands.push(k.point(...a.map((v,i)=>v+.64*(b[i]-v))));
  };
  drawSideline(k,t,8,dunkMotion(t).ball);
  assert.deepEqual(k.point(0,0,0).toArray(),[0,slab,0]);
  return friends;
}

test("the bench reacts to the finish while feet stay planted outside the playing area",()=>{
  const before = frame(0);
  assert.equal(before.length,3);
  for(const friend of before) {
    assert.ok(Math.abs(friend.hip.y-7.33)<.1);
    for(const foot of friend.feet) {
      assert.equal(foot.y,1.335);
      assert.ok(foot.z > -35.1 && foot.z < -33);
    }
  }
  for(let i=0;i<=60*dunkDuration;i++) {
    const now = frame(i/60);
    now.forEach((p,j)=>assert.deepEqual(p.feet,before[j].feet));
  }
  const [filming,applauding,cheering] = frame(4.41);
  assert.ok(filming.hands[0].y > before[0].hands[0].y+3);
  assert.ok(applauding.hands[0].distanceTo(applauding.hands[1]) < .62);
  assert.ok(cheering.hip.y > before[2].hip.y+2.5);
  assert.ok(cheering.hands[0].y > 19);
  assert.deepEqual(frame(6.7)[2].hip,before[2].hip);
  assert.deepEqual(frame(dunkDuration),before);
});
