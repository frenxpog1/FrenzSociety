import test from "node:test";
import assert from "node:assert/strict";
import { bodyPose, elbowPoint, stepPose } from "../src/diorama/motion.js";
import { advanceMovement, gaitCycle, strideRatio, worldDistance } from "../src/movement.js";
import { toPercent } from "../src/layout.js";

const pi = Math.PI;
const almost = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} does not match ${b}`);
function pose(options = {}) {
  return bodyPose({ m: {}, seed: 9, angle: 0, time: 1, phase: 0, moving: true, ...options });
}
// Rotate a point on the sole around the ankle just as the shoe mesh does.
function sole({ z, pitch, lift }, point) {
  return {
    y: .79 + lift - .79 * Math.cos(pitch) - point * Math.sin(pitch),
    z: z - .79 * Math.sin(pitch) + point * Math.cos(pitch),
  };
}

test("the loaded heel, flat foot and pushing toe stay planted as the town moves", () => {
  for (const running of [false, true]) for (const scale of [.65, .88, .94]) {
    const ratio = strideRatio({ isChild: scale === .65 });
    const stride = gaitCycle(running) * ratio / 2;
    for (const side of [-1, 1]) {
      const start = side > 0 ? 0 : .5;
      const sample = u => stepPose(pi * (start + u), side, running, scale, ratio);
      const atRest = sample(0);
      for (const u of running ? [-.025, .05, .25, .32] : [-.05, .1, .3, .4, .52]) {
        const pivot = u < 0 ? -.78 : 1.96;
        const solePoint = sole(sample(u), pivot);
        almost(solePoint.y, 0);
        almost(solePoint.z * scale + u * stride, sole(atRest, pivot).z * scale);
      }
    }
  }
});

test("through each stride, shoes clear the ground, legs reach and only runs have flight", () => {
  for (const running of [false, true]) for (const scale of [.65, .88, .94]) {
    const ratio = strideRatio({ isChild: scale === .65 });
    let flight = 0, doubleSupport = 0;
    for (let i = 0; i < 240; i++) {
      const phase = pi * (i + .5) / 240;
      const { lean, compression } = pose({ phase, running });
      let contacts = 0;
      for (const side of [-1, 1]) {
        const shoe = stepPose(phase, side, running, scale, ratio);
        const clearance = Math.min(sole(shoe, -.78).y, sole(shoe, 1.96).y);
        assert.ok(clearance >= -1e-8);
        if (clearance < 1e-8) contacts++;
        const hipToAnkle = Math.hypot(lean, 9.34 - compression - .79 - shoe.lift, shoe.z);
        assert.ok(hipToAnkle < 2 * 4.36);
        const repeat = stepPose(phase + pi, side, running, scale, ratio);
        for (const key of ["z", "lift", "pitch"]) almost(shoe[key], repeat[key]);
      }
      if (contacts === 0) flight++;
      if (contacts === 2) doubleSupport++;
    }
    assert.ok(running ? flight > 35 && !doubleSupport : !flight && doubleSupport > 30);
  }
});

test("a child takes shorter strides without changing arrival time, including in close-up", () => {
  for (const walkAlong of [false, true]) for (const status of ["Walking", "Running"]) {
    const people = ["child", "adult"].map(id => ({
      id, status, alive: true, isChild: id === "child", locationId: "street",
    }));
    const start = toPercent(500, 1200), target = toPercent(850, 1200);
    const motion = Object.fromEntries(people.map(p => [p.id, { ...start, locationId: p.locationId, route: [] }]));
    const state = { motion, people, speed: 1, walkAlong, followId: "child" };
    advanceMovement(state, { child: target, adult: target }, 40);
    almost(worldDistance(motion.child, motion.adult), 0);
    assert.ok(motion.child.gaitPhase > motion.adult.gaitPhase);
    for (const person of people) {
      const m = motion[person.id], running = status === "Running";
      const ratio = strideRatio(person), scale = person.isChild ? .65 : .9;
      const shoe = phase => stepPose(phase, 1, running, scale, ratio);
      almost((shoe(0).z - shoe(m.gaitPhase).z) * scale, worldDistance(start, m));
    }
  }
});

test("gaze leads a corner, yaw follows the short arc, pause and offscreen gaps are safe", () => {
  const m = { ...toPercent(40, 40), route: [toPercent(40, 44), toPercent(80, 44)] };
  const before = pose({ m });
  assert.ok(before.headYaw > 0 && before.angle > 0 && before.angle < pi / 4);
  m.route.shift();
  const turn = pose({ m, angle: pi / 2, time: 1.016 });
  assert.ok(turn.angle > before.angle && turn.angle - before.angle <= .1761);
  almost(pose({ m, angle: pi / 2, time: 1.016 }).angle, turn.angle);
  almost(pose({ m, angle: pi / 2, time: 9 }).angle, pi / 2);
  pose({ m, angle: pi - .01, time: 10 });
  assert.ok(pose({ m, angle: -pi + .01, time: 10.05 }).angle > pi - .01);
});

test("arms counter the leading leg, stay jointed and show a distinct speaking hand", () => {
  for (const running of [false, true]) for (const side of [-1, 1]) {
    for (let i = 0; i < 64; i++) {
      const phase = pi * i / 64, arm = pose({ phase, running }).arm(side);
      const from = [side * 2.1, -.22, 0], to = [side * arm.x, arm.y, arm.z];
      const elbow = elbowPoint(from, to, side, false);
      for (const end of [from, to]) almost(Math.hypot(...end.map((v, j) => v - elbow[j])), 3.22);
    }
    const moving = pose({ running });
    assert.ok(moving.arm(1).z < moving.arm(-1).z);
  }
  const idle = pose({ moving: false });
  const speaker = pose({ moving: false, chat: { speaking: true, beat: 1 } });
  assert.ok(speaker.arm(1).y > speaker.arm(-1).y && speaker.arm(-1).y === idle.arm(-1).y);
  assert.notEqual(idle.breath, pose({ moving: false, time: 2 }).breath);
  for (const posture of [{ seated: true }, { ride: true }, { prone: true }]) {
    const still = pose(posture);
    assert.equal(still.lean, 0);
    assert.equal(still.compression, 0);
  }
});
