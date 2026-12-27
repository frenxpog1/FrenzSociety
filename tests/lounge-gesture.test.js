import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLoungeGesture } from '../scripts/lounge-gesture.mjs';

function sample(gesture, person, speaker, time, facing = 1) {
  const wrist = [], elbow = [];
  gesture(person, speaker, time, facing, -24, 13, wrist, elbow);
  assert.ok(Math.abs(distance(wrist, elbow) - 5) < 1e-9);
  assert.ok(wrist[1] > -14.4, 'leave space beneath the drink');
  return wrist;
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('three handovers keep both wrists on continuous arcs under the glass', () => {
  const gesture = createLoungeGesture();
  for (const facing of [-1, 1]) {
    const person = Object.freeze({});
    let last = [facing, -13];
    for (let frame = 0; frame < 792; frame++) {
      const speaker = (Math.floor(frame / 198) % 2 === 0) === (facing === 1);
      const wrist = sample(gesture, person, speaker, 7.2 + frame / 60, facing);
      assert.ok(distance(last, wrist) < 0.15 * 6.4);
      if (frame % 198 >= 48) assert.deepEqual(wrist, [facing, -13]);
      if (frame % 198 === 19) {
        if (speaker) assert.ok(facing * wrist[0] > 7);
        else assert.deepEqual(wrist, [facing, -13]);
      }
      last = wrist;
    }
  }
});

test('pausing and interrupting one gesture preserve its pose and leave the partner alone', () => {
  const gesture = createLoungeGesture(), a = {}, b = {};
  sample(gesture, a, true, 1);
  const mid = sample(gesture, a, true, 1.15);
  assert.deepEqual(sample(gesture, b, false, 1.15), [1, -13]);
  assert.deepEqual(sample(gesture, a, true, 1.15), mid);
  assert.deepEqual(sample(gesture, a, false, 1.15), mid);
  assert.deepEqual(sample(gesture, a, false, 1.5), [1, -13]);
});
