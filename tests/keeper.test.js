import test from "node:test";
import assert from "node:assert/strict";
import { drawFootball } from "../src/diorama/football.js";
import { makeKit } from "../src/diorama/kit.js";
import * as form from "../src/diorama/anatomy.js";

// Read the rendered joints so a change to the rig or its parent transforms
// cannot leave the clock correct but bring the keeper upright too early.
function keeperProbe() {
  const k=makeKit({},true);
  form.hand.computeBoundingBox();
  const tip=-form.hand.boundingBox.min.y;
  for(const key of ["shade","beam","box","cylinder","ball"]) k[key]=()=>{};
  let player, pose;
  k.model=(shape,x,y,z,w,h)=>{
    if(shape===form.hips) player++;
    if(player!==1)return;
    if(shape===form.hips) pose.hip=k.point(x,y,z);
    if(shape===form.shoe && h===1) pose.boot??=k.point(x,y,z);
  };
  k.limb=(shape,from,to,width)=>{
    if(player!==1)return;
    if(shape===form.thigh && width===.92) pose.knee=k.point(...to);
    if(shape===form.hand) {
      pose.glove=k.point(...from).lerp(k.point(...to),tip);
    }
  };
  return time=>{
    player=-1;
    pose={};
    drawFootball(k,0,0,time,8);
    return pose;
  };
}

test("the keeper stays down through the celebration, braces, kneels and pushes off a planted boot",()=>{
  const frame=keeperProbe(), rest=frame(5.4), kneel=frame(8.1), turf=kneel.boot.y;
  const drift=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  assert.ok(rest.hip.y-turf<2.6);
  assert.ok(kneel.hip.y-turf>4.8 && kneel.hip.y-turf<5.8);
  assert.ok(kneel.knee.y-turf<1.25);
  assert.ok(frame(8.9).hip.y-turf>8);
  let prev=rest;
  for(let i=325;i<=534;i++) {
    const t=i/60, p=frame(t);
    if(t<6.95) assert.ok(p.hip.distanceTo(rest.hip)<.05,"premature rise");
    if(t<8.03) {
      assert.ok(drift(p.glove,rest.glove)<.05,"glove slipping");
      assert.ok(p.glove.y>turf && p.glove.y<turf+.7,"lost ground contact");
    }
    if(t>=8.1) assert.ok(p.boot.distanceTo(kneel.boot)<.03,"boot slipping");
    assert.ok(Math.abs(p.hip.y-prev.hip.y)<.14,"abrupt rise at "+t);
    prev=p;
  }
});
