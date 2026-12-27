import test from "node:test";
import assert from "node:assert/strict";
import { biteAt, packAt } from "../src/fishing.js";
import { anglerBody, anglingPose, fishingMotion } from "../src/diorama/fishing-motion.js";
import { drawAmbience, waterfowl } from "../src/diorama/ambience.js";
import { chimneyOf } from "../src/diorama/buildings.js";
import { buildings } from "../src/constants.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { MeshLambertMaterial } from "../src/vendor/three.module.min.js";

const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
function batch() {
  const material = () => new MeshLambertMaterial();
  const materials = { paint: material(), glass: material(), lamp: material(), shade: material(), light: material() };
  return { k: makeKit(materials, true), materials };
}
const matrices = k => k.group.children.map(mesh => mesh.instanceMatrix.array.slice(0, mesh.count * 16));

test("the rod, tackle and body move without a jump from the cast to the last second", () => {
  for (const result of ["catch", "miss"]) {
    let last;
    for (let i = 0; i <= packAt * 60; i++) {
      const elapsed = i / 60;
      const trip = { elapsed, result: elapsed >= biteAt ? result : undefined };
      const m = fishingMotion(trip), body = anglerBody(trip);
      assert.ok([...m.handle, ...m.tip, ...m.end, ...Object.values(body)].every(Number.isFinite));
      if (last) {
        assert.ok(distance(m.handle, last.m.handle) < .55, `${result} grip at ${elapsed}`);
        // The whip of the cast is the fastest moment of the whole visit.
        const limit = elapsed > .55 && elapsed < 1.9 ? 7 : 3.6;
        assert.ok(distance(m.end, last.m.end) < limit, `${result} tackle at ${elapsed}`);
        for (const key in body) assert.ok(Math.abs(body[key] - last.body[key]) < .16, `${result} ${key} at ${elapsed}`);
      }
      last = { m, body };
    }
  }
});

test("both results stay secret until the fish has been hooked, then end differently", () => {
  const at = (elapsed, result) => fishingMotion({ elapsed, result });
  assert.deepEqual(at(biteAt + .4, "catch").end, at(biteAt + .4, "miss").end);
  assert.ok(at(biteAt + .6, "catch").fight > .9);
  assert.equal(at(packAt - 1, "catch").show, 1);
  assert.equal(at(packAt - 1, "miss").show, 0);
  assert.ok(anglerBody({ elapsed: packAt - 1, result: "miss" }).headPitch > anglerBody({ elapsed: packAt - 1, result: "catch" }).headPitch + .2);
});

test("a paused angler and paused scenery draw the same frame, and hands stay within reach", () => {
  const { k } = batch();
  for (const elapsed of [.3, .9, 5, 9.4, 12, 14]) {
    const draw = () => {
      k.start();
      k.at(100, 3, 100, -Math.PI / 2, .9);
      const grips = anglingPose(k, { fishing: { elapsed, result: elapsed > biteAt ? "catch" : undefined } }, { scale: .9 });
      k.finish();
      return { grips, frame: matrices(k) };
    };
    const first = draw();
    assert.deepEqual(draw(), first);
    for (const [side, x] of [["left", -2.9], ["right", 2.9]])
      assert.ok(distance(first.grips[side].at, [x, 15.4, 0]) < 7.4, `${side} hand at ${elapsed}`);
  }
  release(k.group);
});

test("ambient life ignores a leftover frame, follows the hour and leaves the state alone", () => {
  const home = { x: 300, z: 300, w: 120, h: 88, open: false, b: buildings.find(b => b.type === "home") };
  const pond = { x: 910, z: 781, mill: true }, square = { x: 1050, z: 700 };
  const count = hour => {
    const { k, materials } = batch(), state = Object.freeze({ hour });
    k.start();
    k.at(5000, 0, 5000);
    drawAmbience(k, state, [home], () => true, square, [pond], 3, 21.4);
    waterfowl(k, pond, 21.4);
    k.finish();
    for (const mesh of k.group.children) {
      const m = mesh.instanceMatrix.array;
      for (let i = 0; i < mesh.count * 16; i += 16)
        assert.ok(Number.isFinite(m[i + 12]) && m[i + 12] < 1700 && m[i + 14] < 1300, "stray part");
    }
    const n = material => k.group.children.filter(m => m.material === material).reduce((sum, m) => sum + m.count, 0);
    const result = { paint: n(materials.paint), light: n(materials.light) };
    release(k.group);
    return result;
  };
  const noon = count(12), midnight = count(23);
  assert.ok(noon.paint > midnight.paint && noon.light === 0 && midnight.light > 0);
  for (const b of buildings) assert.equal(!!chimneyOf(b), b.type === "home");
});
