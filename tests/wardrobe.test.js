import test from "node:test";
import assert from "node:assert/strict";
import { createPeople } from "../src/people.js";
import { characterAppearance } from "../src/characters.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { face } from "../src/diorama/wardrobe.js";
import { almond, lash, sleeve, upperArm } from "../src/diorama/anatomy.js";

test("a blink closes both eyes, and reacting or sleeping never changes identity", t => {
  const p = createPeople(1)[0];
  const appearance = characterAppearance(p);
  const k = makeKit({}, true);
  t.after(() => release(k.group));
  function frame(time, mood, asleep=false) {
    k.start();
    k.at(0,0,0);
    face(k,appearance,time,true,mood,false,false,asleep,p);
    const meshes = k.finish().children;
    const shape = part => meshes.find(m => m.geometry === part);
    assert.equal(shape(lash).count,2);
    const eyes = shape(almond);
    return eyes.count ? eyes.instanceMatrix.array.slice(0,32) : null;
  }
  const neutral = frame(1,null);
  assert.ok(neutral.every(Number.isFinite));
  assert.equal(frame(.106,null),null);
  assert.equal(frame(1,null,true),null);
  assert.notDeepEqual(frame(1,"scared"),neutral);
  assert.notDeepEqual(frame(1,"angry"),frame(1,"happy"));
  assert.deepEqual(frame(1,null),neutral);
  const outside = characterAppearance({...p, job:null});
  for (const key of ["skin","hair","hairstyle","glasses","scale"]) assert.equal(outside[key],appearance[key]);
});

test("the turned sleeve hem encloses the bare upper arm even between its vertices", () => {
  const arm = upperArm.attributes.position, cloth = sleeve.attributes.position;
  let radius = 0;
  for (let i=0; i<arm.count; i++) radius = Math.max(radius, Math.hypot(arm.getX(i),arm.getZ(i)));
  assert.ok(cloth.getY(0)<-1);
  let start = 0;
  for (let i=0; i<cloth.count && cloth.getY(i) < -.68; i++) {
    if (i && cloth.getY(i-1)!==cloth.getY(i)) start = i;
    // Find the distance of each polygon edge from the common joint axis.
    const next = cloth.getY(i+1)===cloth.getY(i) ? i+1 : start;
    const x = cloth.getX(i), z = cloth.getZ(i);
    const u = cloth.getX(next), v = cloth.getZ(next);
    assert.ok(Math.abs(x*v-z*u)/Math.hypot(x-u,z-v) > radius);
  }
});
