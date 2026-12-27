import test from "node:test";
import assert from "node:assert/strict";
import { Line3, Vector3 } from "../src/vendor/three.module.min.js";
import { makeKit } from "../src/diorama/kit.js";
import { shoe } from "../src/diorama/anatomy.js";
import { backNet } from "../src/diorama/football-pitch.js";
import { footballMotion, net, radius } from "../src/diorama/football-motion.js";
import { drawSideline } from "../src/diorama/sideline.js";
import { slab } from "../src/diorama/court.js";

test("both nets hold the ball clear of every strand through impact and recoil",()=>{
  const segment=new Line3(), nearest=new Vector3(), centre=new Vector3();
  for (const detail of [true,false]) {
    let closest=Infinity, stretch=0;
    const beam=(x,y,z,X,Y,Z,width)=>{
      segment.start.set(x,y,z);
      segment.end.set(X,Y,Z);
      segment.closestPointToPoint(centre,true,nearest);
      closest=Math.min(closest,centre.distanceTo(nearest)-radius-width/2);
      stretch=Math.max(stretch,x,X);
      if(y===.24) assert.equal(x,70);
      if(Math.abs(z)===16) assert.ok(Math.abs(x-70+5*(y-.24)/17.76)<1e-6);
    };
    for (let i=-30;i<=80;i++) {
      const m=footballMotion(net+i/120);
      centre.set(m.ball.x,m.ball.y,m.ball.z);
      backNet({beam},1,m.pull,detail,m.ball,m.t);
    }
    assert.ok(closest>=0 && closest<.1);
    assert.ok(stretch>70.4);
  }
});

test("the close-up supporters jump in sequence and land on the same footprints",()=>{
  const k=makeKit({},true);
  k.at(0,slab,0);
  k.shade=k.box=k.beam=k.limb=()=>{};
  const feet=t=>{
    const points=[];
    k.model=(shape,x,y,z,w,h)=>{
      if(shape===shoe && h===1)points.push(k.point(x,y,z));
    };
    drawSideline(k,t,16);
    return points;
  };
  const baseline=feet(0), takeoffs=new Set();
  assert.equal(baseline.length,16);
  let prev=baseline;
  for(let i=0;i<90;i++) {
    const now=feet(3.3+i/60);
    now.forEach(({x,y,z},j)=>{
      assert.equal(x,baseline[j].x);
      assert.equal(z,baseline[j].z);
      assert.ok(y>=baseline[j].y);
      if(prev[j].y===baseline[j].y && y>prev[j].y)takeoffs.add(i);
    });
    prev=now;
  }
  assert.ok(takeoffs.size>=3);
  assert.deepEqual(prev,baseline);
});
