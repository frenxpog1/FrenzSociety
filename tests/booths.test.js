import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guests, tableGesture, boothHit, loungeArms } from '../scripts/booths.mjs';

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
    const memory = {};
    let peak = 0, previous = 0;
    for (let frame = 0; frame < 1980; frame++) {
      const elapsed = frame / 100;
      const speaking = Math.floor(elapsed / 3.3) % 2 === seat % 2;
      const { sip } = tableGesture(seat, 17.4 + elapsed, 3.3, { elapsed, speaking }, memory);
      if (speaking) assert.equal(sip, 0);
      assert.ok(Math.abs(sip - previous) < .016);
      previous = sip;
      peak = Math.max(peak, sip);
    }
    assert.equal(peak, 1);
    assert.equal(previous, 0);
  }
});

test('the toast is an upright offer and reply, independent of seat and clock phase', () => {
  for (const first of [0, 1, 2, 3]) {
    const pair = [first, first ^ 1];
    const seats = [{}, {}], previous = [], onset = [];
    let shared = 0, longest = 0;
    for (let tick = 0; tick < 1320; tick++) {
      const elapsed = tick / 100, now = 17.4 + elapsed;
      const lifts = pair.map((seat, i) => {
        const speaking = Math.floor(elapsed / 3.3) % 2 === i;
        const chat = { elapsed, speaking, toast: true, initiator: i === 0 };
        const cue = tableGesture(seat, now, 3.3, chat, seats[i]);
        assert.equal(cue.sip, 0);
        assert.ok(cue.toast >= 0 && cue.toast <= 1);
        if (cue.toast > 0) onset[i] ??= tick;
        if (elapsed < 9.4 || elapsed >= 12.4) assert.equal(cue.toast, 0);
        const pose = { pitch: 0, arm: () => ({ x: 2.91, y: -6.38, z: .41 }) };
        const side = i ? -1 : 1;
        loungeArms(pose, now, cue.gesture, cue.sip, side, true, cue.toast);
        const hands = [pose.arm(-side), pose.arm(side)];
        assert.equal(hands[0].glass, 0);
        if (previous[i]) hands.forEach(({x,y,z}, j) => {
          const p = previous[i][j];
          assert.ok(Math.hypot(x-p.x, y-p.y, z-p.z) < .5);
        });
        previous[i] = hands;
        return cue.toast === 1 && hands[0].y > -1 && hands[0].z > 4.09;
      });
      shared = lifts.every(Boolean) ? shared + 1 : 0;
      longest = Math.max(longest, shared);
    }
    assert.ok(onset[1] - onset[0] >= 30 && onset[1] - onset[0] <= 50);
    assert.ok(longest >= 30, 'hold both glasses clear of the table for at least 300 ms');
  }
});

test('a paused toast stays still and cannot leak into ordinary drinks or a rewind', () => {
  const memory = {};
  const chat = Object.freeze({ elapsed: 10.8, speaking: false, toast: true, initiator: true });
  const raised = tableGesture(0, 10.8, 3.3, chat, memory, 'Bea');
  assert.equal(raised.toast, 1);
  assert.deepEqual(tableGesture(0, 10.8, 3.3, chat, memory, 'Bea'), raised);
  assert.equal(tableGesture(0, 0, 3.3, { ...chat, elapsed: 0 }, memory, 'Bea').toast, 0);
  for (const [elapsed, text] of [[1.55, 'Your ice is melting.'], [4.85, 'Calamansi soda. Try a sip.']]) {
    const ordinary = { elapsed, speaking: false, text };
    const cue = tableGesture(0, elapsed, 3.3, ordinary, memory, 'Bea');
    assert.equal(cue.toast, 0);
    assert.ok(cue.sip > 0);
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

test('both wrists move continuously across a reply, an interrupted sip and the return to idle', () => {
  for (const [start, lines] of [[0, 4], [20.0815, 3], [20.0815, 4], [21.4, 4]]) {
    for (let seat = 0; seat < 4; seat++) {
      const memory = {};
      let previous;
      for (let tick = start ? -400 : 0; tick < lines * 330 + 400; tick++) {
        const elapsed = (tick + .5) / 100;
        const now = start + elapsed;
        const speaking = Math.floor(elapsed / 3.3) % 2 === seat % 2;
        const chat = elapsed >= 0 && elapsed < lines * 3.3 ? {elapsed, speaking} : null;
        const cue = tableGesture(seat, now, 3.3, chat, memory);
        const pose = { pitch: 0, arm: () => ({x:2.91, y:-6.38, z:.41}) };
        loungeArms(pose, now + seat, cue.gesture, cue.sip, 1, true);
        const hands = [pose.arm(-1), pose.arm(1)];
        if (previous) {
          assert.ok(Math.abs(cue.sip - previous.sip) <= .016);
          hands.forEach(({x,y,z}, i) => {
            const p = previous.hands[i];
            assert.ok(Math.hypot(x-p.x,y-p.y,z-p.z) < .5);
          });
        }
        previous = { sip: cue.sip, hands };
      }
    }
  }
});

test('Kai completes the original sip when Jia speaks and does not start a second lift', () => {
  const memory = {};
  const first = tableGesture(3, 19.9815, 3.3, null, memory);
  assert.ok(Math.abs(first.sip - .84375) < 1e-6);
  for (const elapsed of [0, .1, .26, .3, .5, .95, 1.55, 2.5]) {
    const now = 20.0815 + elapsed;
    const chat = {elapsed, speaking:false};
    const cue = tableGesture(3, now, 3.3, chat, memory);
    assert.ok(Math.abs(cue.sip - tableGesture(3, now, 3.3, null).sip) < 1e-10);
    assert.deepEqual(tableGesture(3, now, 3.3, chat, memory), cue);
  }
});

test('a seat change or a restart discards old motion without modifying dialogue', () => {
  const chat = Object.freeze({elapsed:0, speaking:true});
  const memory = {};
  assert.equal(tableGesture(1, 1.6, 3.3, null, memory, 'a').sip, 1);
  assert.equal(tableGesture(1, 1.6, 3.3, chat, memory, 'b').sip, 0);
  tableGesture(1, 21.4, 3.3, null, memory, 'b');
  assert.equal(tableGesture(1, 0, 3.3, chat, memory, 'b').sip, 0);
});
