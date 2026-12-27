import test from "node:test";
import assert from "node:assert/strict";
import { DirectionalLight, PerspectiveCamera, Vector3 } from "../src/vendor/three.module.min.js";
import { makeLensPass, stageLens, stageShadows } from "../src/diorama/cinematography.js";
import { frameFor, shots } from "../src/reel.js";

test("the replay lens preserves subject scale on wide and portrait screens", () => {
  const lens = new PerspectiveCamera();
  for (const shot of shots) for (const t of [0, shot.duration / 2, shot.duration]) {
    const view = frameFor(shot, t);
    for (const [w, h] of [[1440, 810], [390, 844]]) {
      const scale = Math.min(w / view.span, h / (view.span * .565));
      stageLens(lens, view, w, h, scale);
      assert.ok(lens.near > 0 && lens.near < view.distance && view.distance < lens.far, shot.id);
      // A one-unit step on the focus plane must cover the same number of
      // pixels in either direction. Objects beyond it should appear smaller.
      const step = new Vector3(1, 1, -view.distance).project(lens);
      assert.ok(Math.abs(step.x * w / 2 - scale) < 1e-8, shot.id);
      assert.ok(Math.abs(step.y * h / 2 - scale) < 1e-8, shot.id);
      assert.ok(new Vector3(1, 1, -view.distance - 10).project(lens).x < step.x);
    }
  }
});

test("tracking a shot moves the shadow volume without moving the sun across the sky", () => {
  const sun = new DirectionalLight(), paint = {};
  const actor = { material: paint }, glow = { material: {}, castShadow: true };
  sun.position.set(-570, 1750, 2150);
  sun.target.position.set(1100, 0, 770);
  const direction = sun.position.clone().sub(sun.target.position);
  for (const shot of shots) {
    const view = frameFor(shot, 1);
    stageShadows(sun, view, { children: [actor, glow] }, paint);
    assert.equal(sun.target.position.x, view.x);
    assert.equal(sun.target.position.z, view.z);
    assert.ok(sun.position.clone().sub(sun.target.position).distanceTo(direction) < 1e-8);
    assert.ok(sun.shadow.camera.right - sun.shadow.camera.left >= view.span);
    assert.ok(actor.castShadow && !glow.castShadow);
  }
});

test("replays skip the depth pass without a render target or multisampling", () => {
  assert.equal(makeLensPass({}), null);
  assert.equal(makeLensPass({ capabilities: { maxSamples: 1 }, setRenderTarget: assert.fail }), null);
});

test("a failed depth capture restores the screen before the next frame", () => {
  let bound = null;
  const failure = new Error("capture failed");
  const pass = makeLensPass({
    capabilities: { maxSamples: 4 },
    setRenderTarget(target) { bound = target; },
    render() {
      assert.ok(bound.depthTexture.isDepthTexture);
      throw failure;
    },
  });
  const view = frameFor(shots[0], 1);
  assert.throws(() => pass({}, new PerspectiveCamera(), view, 320, 180), failure);
  assert.equal(bound, null);
});
