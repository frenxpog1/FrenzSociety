import test from "node:test";
import assert from "node:assert/strict";
import { grill, grillMotion } from "../src/diorama/ihaw.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { MeshLambertMaterial, Raycaster, Vector3 } from "../src/vendor/three.module.min.js";

const distance=(a,b)=>Math.hypot(...a.map((x,i)=>b[i]-x));

test("the basting stroke follows the actual curved thigh without passing through the meat",()=>{
  const k=makeKit({paint:new MeshLambertMaterial()});
  k.at(0,0,0);
  grill(k);
  const group=k.finish();
  const model=group.children.find(m=>m.geometry.name==="Inasal leg quarter");
  const skewers=group.children.find(m=>m.geometry.name==="Threaded isaw");
  assert.equal(model.count,3);
  assert.equal(skewers.count,4);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(let frame=196;frame<=263;frame++){
    const {tip:[x,y,z]}=grillMotion(frame/60);
    ray.ray.origin.set(x,20,z);
    const [contact]=ray.intersectObject(model);
    assert.equal(contact?.instanceId,1);
    const flex=contact.point.y-y;
    assert.ok(flex>=0 && flex<=.12,"brush bristles lost contact or went too deep at "+frame);
  }
  assert.ok(distance(grillMotion(3.27).tip,grillMotion(4.05).tip)>1.5);
  assert.ok(distance(grillMotion(4.05).tip,grillMotion(4.38).tip)>.95,"short return stroke before lifting");
  release(group);
});

test("fan and brush stay in hand and the 5.5 second loop has no jump",()=>{
  let strokes=0, previous=grillMotion(0);
  for(let frame=1;frame<=330;frame++){
    const current=grillMotion(frame/60);
    const {tip,fanGrip,brushGrip,down,pose}=current;
    assert.deepEqual(pose.hands,[brushGrip,fanGrip]);
    assert.ok(Math.abs(distance(tip,brushGrip)-Math.sqrt(10.38))<1e-8);
    for(const key of ["tip","fanGrip","brushGrip"]) assert.ok(distance(current[key],previous[key])<.2);
    if(down>.7 && previous.down<=.7)strokes++;
    previous=current;
  }
  assert.equal(strokes,3);
  assert.deepEqual(previous,grillMotion(0));
});
