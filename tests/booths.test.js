import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guests, tableGesture, boothHit } from '../scripts/booths.mjs';

test('partners flank their own table with room for the rim and sofa', () => {
  for (const [index, cx, cz] of [[0, -66, -10], [2, 66, 28]]) {
    const pair = guests.slice(index, index + 2);
    assert.ok(pair[0][1] < cz && pair[1][1] > cz);
    for (const [x, z] of pair) {
      assert.ok(Math.abs(x) > 62 && Math.abs(x) < 70);
      const distance = Math.hypot(x - cx, z - cz);
      assert.ok(distance >= 9 && distance <= 12);
    }
  }
});

test('both pairs put glasses down before a reply even for off-beat dialogue', () => {
  for (let seat = 0; seat < 4; seat++) {
    let peak = 0, previous = 0;
    for (let frame = 0; frame < 1980; frame++) {
      const elapsed = frame / 100;
      const speaking = Math.floor(elapsed / 3.3) % 2 === seat % 2;
      const { sip } = tableGesture(seat, 17.4 + elapsed, 3.3, { elapsed, speaking });
      if (speaking) assert.equal(sip, 0);
      assert.ok(Math.abs(sip - previous) < .016);
      previous = sip;
      peak = Math.max(peak, sip);
    }
    assert.equal(peak, 1);
    assert.equal(previous, 0);
  }
});

test('ambient pairs vary their gestures independently', () => {
  assert.notDeepEqual(tableGesture(0, 1.6, 3.3), tableGesture(2, 1.6, 3.3));
});

test('flat view resolves overlapping booth taps to the intended guest', () => {
  const people = guests.map(([x,z], id) => ({ x,z,p:{id},m:{pose:'lounge'} }));
  for (const { x,z,p } of people) {
    assert.equal(boothHit(people, x, z - 9), p);
    assert.equal(boothHit([...people].reverse(), x, z - 17), p);
  }
  assert.equal(boothHit(people, 0, 0), null);
  people[0].m.pose = 'walking';
  assert.equal(boothHit(people, -63, -33), null);
});
