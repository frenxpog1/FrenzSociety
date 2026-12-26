import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../src/vendor/three.module.min.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { poseForPortrait, drawLife } from "../src/diorama/life.js";
import * as parts from "../src/diorama/anatomy.js";
import { createPeople } from "../src/people.js";

test("all shared resident profiles have finite normals, valid triangles and closed silhouettes", () => {
  for (const part of Object.values(parts)) {
    assert.ok(part.attributes.position.array.every(Number.isFinite), part.name);
    assert.ok(part.attributes.normal.array.every(Number.isFinite), part.name);
    const edges = new Map();
    const indices = part.index.array;
    for (let j = 0; j < indices.length; j++) {
      const i = indices[j], next = indices[j % 3 === 2 ? j - 2 : j + 1];
      assert.ok(i < part.attributes.position.count && i !== next, part.name);
      const edge = Math.min(i,next) + "/" + Math.max(i,next);
      edges.set(edge, (edges.get(edge) || 0) + 1);
    }
    assert.ok([...edges.values()].every(n => n === 2), part.name);
  }
});

test("a child's head takes up a larger fraction of the silhouette than an adult's", () => {
  const p = createPeople(1)[0], material = new T.MeshLambertMaterial();
  function ratio(isChild) {
    const kit = makeKit({paint: material, shade: material});
    poseForPortrait(kit, { ...p, isChild, job: null });
    const model = kit.finish();
    const face = model.children.find(m => m.geometry === parts.faceMesh);
    const head = new T.Box3().setFromObject(face);
    const all = new T.Box3().setFromObject(model);
    release(model);
    return (head.max.y - head.min.y) / (all.max.y - all.min.y);
  }
  const adult = ratio(false), child = ratio(true);
  assert.ok(adult > .13 && adult < .17);
  assert.ok(child > adult * 1.1);
  material.dispose();
});

test("a crowd shares one draw batch per profile and drops facial detail at long range", () => {
  const people = createPeople(25);
  const motion = Object.fromEntries(people.map((p, i) => [p.id, { x: i, y: 0, pose: "idle" }]));
  const kit = makeKit({paint: new T.MeshLambertMaterial(), shade: new T.MeshBasicMaterial()}, true);
  const draw = scale => drawLife(kit, { people, motion }, [], (_,__,radius) => radius === 36, null, [], scale);
  draw(3);
  const faces = kit.group.children.filter(m => m.geometry === parts.faceMesh);
  assert.equal(faces.length, 1);
  assert.equal(faces[0].count, people.length);
  draw(.8);
  assert.equal(faces[0].count, 0);
  assert.equal(kit.group.children.find(m => m.geometry === parts.farFace).count, people.length);
  release(kit.group);
});

test("a waiting commuter stands at the curb regardless of the pose at the destination", () => {
  const [p] = createPeople(1);
  const material = new T.MeshLambertMaterial();
  const kit = makeKit({paint:material, shade:material},true);
  const m = {x:50, y:40, facing:"west", waitingBus:true, route:[{x:49,y:40,board:1,exit:2}]};
  const state = {people:[p],motion:{[p.id]:m},activitySeconds:1};
  const hips = pose => {
    m.pose = pose;
    drawLife(kit,state,[],(_,__,radius)=>radius===36,null,[],6);
    const batch = kit.group.children.find(mesh => mesh.geometry === parts.hips);
    return batch.instanceMatrix.array.slice(0,16);
  };
  const standing = hips("idle");
  for (const pose of ["studying","typing","eating","sitting","sleeping"]) {
    assert.deepEqual(hips(pose),standing);
    assert.equal(m.pose,pose);
  }
  m.waitingBus = false;
  m.route = [];
  assert.ok(hips("sitting")[13]<standing[13]-2);
  release(kit.group);
  material.dispose();
});
