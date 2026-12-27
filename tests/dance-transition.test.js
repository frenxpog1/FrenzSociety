import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { hostedPractice } from '../scripts/practice.mjs';

// Run the actual hosted Change move callback and pose functions, including
// their real per-resident timing. No test-only copy of the dance curves.
const html = hostedPractice(readFileSync(new URL('../Willow-Creek-Moonrise.html', import.meta.url), 'utf8'));
const section = (from,to) => html.slice(html.indexOf(from), html.indexOf(to,html.indexOf(from)));
const {begin, pose, raw, seed, beat} = runInNewContext([
  section('var gr=112', 'var Qa='),
  section('var Qa=', 'function Pg('),
  section('function m4(', 'var '),
  section('var Xn=Math.PI', 'function Ch('),
  '({begin:Rg,pose:Ah,raw:$g,seed:m4("person-1"),beat:60/gr})'
].join('\n'));
const ari = () => ({id:'person-1', locationId:'moonrise', danceSpot:0});
function close(a,b) {
  for (const key of Object.keys(a))
    assert.ok(Math.abs(a[key] - b[key]) < 1e-7, key + ' ' + a[key] + ' vs ' + b[key]);
}

test('Side Step to Disco Point holds either supporting shoe until its next swing', () => {
  for (const side of [-1,1]) {
    const person = ari(), motion = {};
    const phase = side === 1 ? 5.25 : 3.25;
    const at = (phase - raw(0,0,seed).phase)*beat;
    const before = raw(0,at,seed).foot(side);
    begin(person,motion,at);
    assert.equal(person.status,'Dancing · Disco Point');
    const frame = beats => pose(1,at+beats*beat,seed,motion.danceChange);
    assert.ok(frame(0.25).foot(-side).lift > 0.5);
    for (let i=0; i<=175; i++) close(frame(i/100).foot(side),before);
    close(frame(0.5).arm(side),raw(1,at+beat/2,seed).arm(side));
    assert.ok(frame(1.95).foot(side).lift > 0.2);
    close(frame(2.25).foot(side),raw(1,at+beat*2.25,seed).foot(side));
  }
});

test('all four transitions keep a supporting leg and converge continuously across beat phases', () => {
  for (let from=0; from<4; from++) for (let phase=0; phase<4; phase+=0.125) {
    const at = (8 + phase - raw(0,0,seed).phase)*beat;
    const person = {...ari(),danceMove:from}, motion = {};
    begin(person,motion,at);
    const frame = beats => pose(person.danceMove,at+beats*beat,seed,motion.danceChange);
    let last = raw(from,at,seed);
    for (let i=0; i<=360; i++) {
      const next = frame(i/80);
      assert.ok(Math.min(next.foot(-1).lift,next.foot(1).lift) < 1e-6);
      for (const side of [-1,1]) {
        const a=last.foot(side), b=next.foot(side);
        assert.ok(Math.hypot(b.x-a.x,b.z-a.z,b.lift-a.lift)<0.35, 'no snap on release');
        if (i===0) close(a,b);
        if (i===360) close(b,raw(person.danceMove,at+4.5*beat,seed).foot(side));
      }
      last = next;
    }
  }
});

test('rapid taps start from the visible pose and paused changes remain immediate', () => {
  const person=ari(), motion={};
  for (let i=0; i<12; i++) {
    const time = 1.72+i*0.081;
    const a = pose(person.danceMove||0,time,seed,motion.danceChange);
    begin(person,motion,time);
    const b = pose(person.danceMove,time,seed,motion.danceChange);
    assert.deepEqual(Object.keys(motion.danceChange),['from','at']);
    for (const side of [-1,1]) {
      close(a.foot(side),b.foot(side));
      close(a.arm(side),b.arm(side));
    }
    assert.equal(a.lean,b.lean);
  }
  begin(person,motion,null);
  assert.equal(person.status,'Dancing · Disco Point');
  assert.equal(motion.danceChange,null);
});
