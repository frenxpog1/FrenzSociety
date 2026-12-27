import test from "node:test";
import assert from "node:assert/strict";
import { halfCourt, drawNet, rim, slab } from "../src/diorama/court.js";
import { dunkMotion } from "../src/diorama/dunk.js";
import { makeKit, release } from "../src/diorama/kit.js";

test("the two levels of net detail stay fixed to the rim and stretch around the ball",()=>{
  const kit=makeKit({},true);
  kit.at(0,slab,0);
  kit.box=()=>{};
  for(const close of [false,true]){
    let lowest=Infinity,nearest=Infinity;
    for(let frame=840;frame<=1008;frame++){
      const t=frame/240,{ball}=dunkMotion(t);
      const anchors=new Set();
      kit.beam=(x,y,z,u,v,w,width)=>{
        if(y<21)return; // strokes on the flipping scorecard
        if(Math.abs(y-rim.height+.32)<1e-6) {
          assert.ok(Math.abs(Math.hypot(x-rim.x,z-rim.z)-rim.radius)<1e-6);
          anchors.add(x.toFixed(3)+","+z.toFixed(3));
        }
        lowest=Math.min(lowest,y,v);
        // Distance to the closest point on the full strand, including knots.
        const dx=u-x,dy=v-y,dz=w-z;
        const a=ball[0]-x,b=ball[1]-y,c=ball[2]-z;
        const p=Math.max(0,Math.min(1,(a*dx+b*dy+c*dz)/(dx*dx+dy*dy+dz*dz)));
        nearest=Math.min(nearest,Math.hypot(a-p*dx,b-p*dy,c-p*dz)-width/Math.SQRT2-1.4);
      };
      drawNet(kit,t,close);
      assert.equal(anchors.size,12);
    }
    assert.ok(lowest<rim.height-6.1);
    assert.ok(nearest>0 && nearest<.1,"the ball must just brush the net");
  }
});

test("court geometry stays finite and replaying the point restores the score and rope positions",()=>{
  const town=makeKit({});
  halfCourt(town,1259,305);
  const group=town.finish();
  assert.equal(group.userData.landmarks[0].id,"showCourt");
  let triangles=0;
  for(const mesh of group.children){
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    triangles+=mesh.count*(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
  }
  assert.ok(triangles<50000);
  release(group);
  const kit=makeKit({},true);
  const sample=t=>{
    kit.start();kit.at(0,slab,0);
    drawNet(kit,t);
    return kit.finish().children.map(m=>m.instanceMatrix.array.slice(0,m.count*16));
  };
  const flip=sample(4.06);
  assert.notDeepEqual(flip,sample(4.8));
  assert.deepEqual(flip,sample(4.06));
  release(kit.group);
});
