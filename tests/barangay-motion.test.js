import test from "node:test";
import assert from "node:assert/strict";
import { milkCanMotion, tahoMotion } from "../src/diorama/barangay.js";

const distance=(a,b)=>Math.hypot(...a.map((v,i)=>b[i]-v));

test("at least one hand holds the taho cup throughout the pour, transfer and lift",()=>{
  let previous=tahoMotion(0);
  for(let i=0;i<360;i++) {
    const {give,take,cup}=tahoMotion(i/60);
    assert.ok(Math.min(distance(cup,give),distance(cup,take))<.8);
    assert.ok(distance(previous.cup,cup)<.15);
    previous={cup};
  }
  const {give,take,cup}=tahoMotion(4.48);
  assert.ok(Math.max(distance(cup,give),distance(cup,take))<.8);
  assert.ok(distance(previous.cup,tahoMotion(3.1).cup)>6);
});

test("the slipper clips the scaled milk tin, which pivots and bounces above the chalk",()=>{
  const {can,slipper,yaw}=milkCanMotion(1.53);
  const tip=[slipper[0]+1.57*Math.sin(yaw),slipper[2]+1.57*Math.cos(yaw)];
  assert.ok(Math.abs(distance(tip,[can[0],can[2]])-.39*1.39)<.045);
  assert.ok(slipper[1]>.5&&slipper[1]<2*can[1]);
  let prev=milkCanMotion(0);
  for(let frame=1;frame<=432;frame++) {
    const next=milkCanMotion(frame/60);
    assert.ok(next.can[1]>=.39*(1.42*Math.sin(next.roll)+1.81*Math.cos(next.roll)));
    assert.ok(next.slipper[1]>=.2);
    assert.ok(distance(prev.slipper,next.slipper)<.7);
    prev=next;
  }
  assert.equal(milkCanMotion(2.1).roll,Math.PI/2);
  assert.equal(prev.roll,0);
});
