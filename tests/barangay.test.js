import assert from "node:assert/strict";
import test from "node:test";
import { barangayPlaza, barangayShots, drawBarangay, sipaMotion, tumbangMotion } from "../src/diorama/barangay.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { MeshLambertMaterial } from "../src/vendor/three.module.min.js";

function kit(dynamic) {
  const mats = Object.fromEntries(["paint","shade","light","glass","lamp"].map(kind=>[kind,new MeshLambertMaterial()]));
  return makeKit(mats,dynamic);
}
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>b[i]-v));

test("each of the five plaza scenes is in the parcel registered for the camera",()=>{
  const k=kit(false);
  k.start();
  barangayPlaza(k,1976,316);
  const group=k.finish();
  const [landmark]=group.userData.landmarks;
  assert.equal(landmark.id,"showBarangay");
  assert.equal(new Set(barangayShots.map(s=>s.id)).size,5);
  for (const shot of barangayShots) {
    assert.ok(Math.abs(shot.x)+shot.span/2<=landmark.w/2);
    assert.ok(Math.abs(shot.z)+shot.span/4<=landmark.d/2);
    assert.ok(shot.y>0 && shot.hour>=0 && shot.hour<24 && shot.duration>=5);
  }
  release(group);
});

test("the sipa washer alternates feet and stays above the toe caps",()=>{
  let prev;
  const peaks=new Set();
  for(let i=0;i<=336;i++){
    const {feet,bird,lean}=sipaMotion(i/60);
    assert.ok(Math.min(...feet.map(([x,y,z])=>y))===0, "one foot stays planted");
    for(const [x,y,z] of feet) if(y===0) {
      assert.equal(Math.abs(x),1.56,"support foot slid sideways");
      assert.equal(Math.abs(z),.14,"support foot slid forward");
    }
    if(i%84===0) {
      const toe=feet[(i/84)%2===0?1:0];
      assert.ok(toe[0]*lean<0,"weight belongs over the planted foot");
      assert.ok(distance([toe[0],toe[1]+1.1,toe[2]+.82],bird)<.15);
    }
    if(i%84===42) {
      assert.ok(bird[1]>21);
      peaks.add(bird[1].toFixed(2));
    }
    if(prev) assert.ok(distance(prev,bird)<.8,"washer moved discontinuously");
    prev=bird;
  }
  assert.equal(peaks.size,4);
  assert.deepEqual(sipaMotion(0),sipaMotion(5.6));
});

test("the slipper hits the tin before the fall, then returns after the reset",()=>{
  const at=tumbangMotion, hit=at(1.53);
  // Test the leading edge, with half the sole's length in front of its centre.
  const [x,y,z]=hit.slipper;
  const tip=[x+1.57*Math.sin(hit.yaw),z+1.57*Math.cos(hit.yaw)];
  assert.ok(Math.abs(distance(tip,[hit.can[0],hit.can[2]])-1.39)<.07);
  assert.ok(Math.abs(y-hit.can[1])<1.28);
  assert.equal(hit.roll,0);
  assert.ok(at(1.92).roll<at(1.84).roll,"the can rebounds after landing");
  assert.equal(at(2.2).roll,Math.PI/2);
  assert.equal(at(4).roll,0);
  assert.ok(at(5.3).slipper[1]>15);
  assert.deepEqual(at(0).slipper,at(7.2).slipper);
  for(const t of [1.05,1.53,1.81,2.15,3.37,4.94,5.68])
    assert.ok(distance(at(t-.00001).slipper,at(t+.00001).slipper)<.001,"jump at handoff or impact");
  let prev=at(0);
  for(let i=1;i<=432;i++){
    const cur=at(i/60);
    assert.ok(distance(cur.can,prev.can)<.33,"tin moved discontinuously");
    assert.ok(distance(cur.slipper,prev.slipper)<.7,"slipper moved discontinuously");
    assert.ok(cur.can[1]>=Math.sin(cur.roll)*1.42+Math.cos(cur.roll)*1.81,"tin sank into pavement");
    assert.ok(cur.slipper[1]>=.2);
    prev=cur;
  }
});

test("the plaza renders the same people and props after a pause or rewind",()=>{
  const k=kit(true);
  const frame=t=>{
    k.start();drawBarangay(k,1976,316,t,8);k.finish();
    return k.group.children.filter(obj=>obj.count).map(obj=>obj.instanceMatrix.array.slice(0,16*obj.count));
  };
  frame(3.25);frame(1.35);
  const prev=frame(3.25), next=frame(3.4);
  assert.notDeepEqual(prev,next);
  assert.deepEqual(prev,frame(3.25));
  for(const t of [0,1.05,1.53,2.9,3.37,4.94,5.68,6.7])
    assert.ok(frame(t).every(a=>a.every(Number.isFinite)));
  release(k.group);
});
