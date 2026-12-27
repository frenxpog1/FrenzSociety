import test from "node:test";
import assert from "node:assert/strict";
import { buildings } from "../src/constants.js";
import { toPixels } from "../src/layout.js";
import { roomSize } from "../src/spaces.js";
import { viewPitch } from "../src/diorama/projection.js";
import { blocksView, parkStreet, streetSightline } from "../src/diorama/scene.js";
import { cameraFrame, frameParkStreet, mountWorld, returnView, zoomWorld } from "../src/world.js";

test("the café roof clears the framed pair but a wide or distant view releases the cutaway", () => {
  assert.deepEqual(parkStreet, { x: 1044, y: 886 });
  const b = buildings.find(b => b.id === "restaurant");
  const { x, y: z } = toPixels(b);
  const [w, h] = roomSize(b);
  for (const [width, height, scale] of [[1280, 720, 7.58], [390, 844, 6.24]]) {
    const target = streetSightline({ x: 1033, y: 865 }, scale, width, height);
    assert.equal(target, parkStreet);
    assert.ok(blocksView({ b, x, z, w, h }, { x: target.x, z: target.y, w: 16, h: 20 }, viewPitch(scale)));
    assert.equal(streetSightline({ x: 500, y: 886 }, scale, width, height), null);
    assert.equal(streetSightline(parkStreet, 1.3, width, height), null);
  }
});

test("a 2D visit releases follow, allows zoom and drag, and returns to the original camera", t => {
  const listeners = {};
  const canvas = {
    dataset: {}, style: {}, setAttribute() {}, setPointerCapture() {}, focus() {},
    getContext: () => ({}), getBoundingClientRect: () => ({ width: 1200, height: 800 }),
    addEventListener(key, fn) { listeners[key] = fn; },
  };
  const el = { hidden: true, dataset: {}, querySelector() {}, addEventListener() {}, setAttribute() {} };
  const back = { hidden: true };
  globalThis.document = { createElement: () => canvas, querySelector: key => key === "#returnView" ? back : el };
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.devicePixelRatio = 1;
  t.after(() => {
    delete globalThis.document;
    delete globalThis.ResizeObserver;
    delete globalThis.devicePixelRatio;
  });
  const state = { followId: "resident", walkAlong: true };
  mountWorld({ replaceChildren() {} }, state, () => {});
  const original = cameraFrame();
  frameParkStreet();
  const visit = cameraFrame();
  assert.equal(state.followId, null);
  assert.equal(state.walkAlong, false);
  assert.equal(visit.x, parkStreet.x);
  assert.ok(visit.y < parkStreet.y && visit.y > parkStreet.y - 40);
  assert.ok(visit.zoom > original.zoom);
  zoomWorld(.8);
  assert.ok(cameraFrame().zoom < visit.zoom);
  assert.equal(back.hidden, false);
  listeners.pointerdown({ pointerId: 1, clientX: 120, clientY: 80 });
  listeners.pointermove({ pointerId: 1, clientX: 160, clientY: 80 });
  listeners.pointerup({ pointerId: 1, clientX: 160, clientY: 80 });
  assert.ok(cameraFrame().x < visit.x);
  returnView();
  assert.deepEqual(cameraFrame(), original);
  assert.equal(back.hidden, true);
});
