import test from "node:test";
import assert from "node:assert/strict";
import { MeshLambertMaterial } from "../src/vendor/three.module.min.js";
import { createPeople } from "../src/people.js";
import { poseForPortrait } from "../src/diorama/life.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { tintResidents } from "../src/diorama/wardrobe.js";
import * as profiles from "../src/diorama/anatomy.js";

test("skin and cloth use local tints while unpainted primitives retain their instance colour", () => {
  const paint = new MeshLambertMaterial();
  tintResidents(paint);
  assert.ok(paint.vertexColors);
  assert.deepEqual(paint.defaultAttributeValues.color, [1,1,1]);
  assert.ok(!profiles.detail.attributes.color);
  for (const part of [profiles.faceMesh, profiles.crown, profiles.torso, profiles.hand]) {
    const color = part.attributes.color;
    assert.ok(color && color.itemSize === 3, part.name);
    assert.ok(Math.max(...color.array)-Math.min(...color.array) > .1, part.name);
  }
  for (const part of Object.values(profiles)) {
    const color = part.attributes.color;
    if (!color) continue;
    assert.equal(color.count, part.attributes.position.count, part.name);
    assert.ok(color.array.every(v => v > 0 && v < 1.5), part.name);
  }
  paint.dispose();
});

test("a change of expression reuses the same lip mesh and leaves its neutral pose intact", t => {
  const [p] = createPeople(1);
  const k = makeKit({}, true);
  t.after(() => release(k.group));
  function pose(mood) {
    k.start();
    poseForPortrait(k,p,mood);
    const batch = k.finish().children.find(m => m.geometry === profiles.lips);
    return batch.instanceMatrix.array.slice(0,batch.count*16);
  }
  const neutral = pose(null);
  const batches = k.group.children.length;
  assert.notDeepEqual(neutral,pose("happy"));
  assert.notDeepEqual(neutral,pose("sad"));
  assert.deepEqual(neutral,pose(null));
  assert.equal(k.group.children.length,batches);
});
