import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../src/vendor/three.module.min.js";
import { groundMarkers } from "../src/diorama/selection.js";

const residents = [
  { p: { id: "a", alive: true }, x: 5, z: 8, floor: 1.05 },
  { p: { id: "b", alive: true }, x: 12, z: 14, floor: 1.55 },
  { p: { id: "rider", alive: true }, x: 20, z: 18, rideHeight: 5.8 },
];

test("paused hover reuses a depth-tested floor marker and clears it on exit", () => {
  const scene = new T.Scene(), place = groundMarkers(scene, T);
  const state = { running: false };
  place(residents, state, null, "a");
  const [mesh] = scene.children;
  assert.equal(mesh.material.depthTest, true);
  assert.equal(mesh.material.depthWrite, false);
  mesh.geometry.computeBoundingBox();
  assert.ok(mesh.geometry.boundingBox.getSize(new T.Vector3()).y < 1e-6);
  assert.deepEqual(mesh.position.toArray(), [5, 1.05 + .12, 8]);
  place(residents, state, null, "b");
  assert.deepEqual(mesh.position.toArray(), [12, 1.55 + .12, 14]);
  assert.equal(scene.children.length, 1);
  place(residents, state, null, null);
  assert.equal(mesh.visible, false);
  place(residents, state, null, "rider");
  assert.equal(mesh.visible, false);
});

test("Follow and Locate share anchors, avoid duplicates and vanish in cinematic mode", () => {
  const scene = new T.Scene(), place = groundMarkers(scene, T);
  const visible = () => scene.children.filter(m => m.visible).length;
  const state = { followId: "a" };
  place(residents, state, "b", "a");
  assert.equal(visible(), 2);
  assert.equal(scene.children[0].geometry, scene.children[1].geometry);
  place(residents, state, null, "a");
  assert.equal(visible(), 1);
  place(residents, { ...state, cinematic: true }, "b", "a");
  assert.equal(visible(), 0);
  place([], state, null, null);
  assert.equal(visible(), 0);
});
