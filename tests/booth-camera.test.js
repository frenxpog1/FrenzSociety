import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { boothPartner, followAnchor } from '../scripts/booth-camera.mjs';
import { guests } from '../scripts/booths.mjs';
import { hostedPractice } from '../scripts/practice.mjs';

test('only two guests who have reached the booth share a frame', () => {
  const a = { id: 'a' }, b = { id: 'b' };
  const state = { people: [a,b], motion: { a: {x:20,y:30}, b: {x:40,y:50} } };
  const partner = () => boothPartner(state, a, g => g === a, (s,g) => !!s.motion[g.id], (_,people) => people[1]);
  assert.equal(partner(), state.motion.b);
  assert.deepEqual(followAnchor(state.motion.a, partner(), 800, 600), [240,240]);
  assert.deepEqual(followAnchor(state.motion.b, state.motion.a, 800, 600), [240,240]);
  delete state.motion.b;
  assert.equal(partner(), null);
  assert.deepEqual(followAnchor(state.motion.a, partner(), 800, 600), [160,180]);
  state.people.pop();
  assert.equal(partner(), null);
});

// Exercise the exact hosted projection and inverse, including the switch
// back to the town angle. No WebGL context or persistent game is needed.
const source = readFileSync(new URL('../Willow-Creek-Moonrise.html', import.meta.url), 'utf8');
const hosted = hostedPractice(source);
const camera = hosted.match(/var wf=Math\.PI\/180[^]*?(?=var q1=new Map)/)[0];
for (const scale of [6.1,7.2]) {
  test('booth framing separates both pairs and restores the world center at scale ' + scale, () => {
    const { ql, Ed, ir, setBoothView } = runInNewContext(camera + '\n({ql,Ed,ir,setBoothView})', {
      He:390, ze:844, hr:()=>({x:700,y:310}), ro:(x,y)=>assert.deepEqual([x,y],[700,310])
    });
    const pitch = ir(scale);
    const baseline = ql(45,80,0,pitch);

    for (const i of [0,2]) {
      setBoothView((i ? 11 : 27) * Math.PI/180);
      const [a,b] = guests.slice(i,i+2).map(([x,z]) => ql(x,z,22,pitch));
      const candle = ql(i ? 66 : -66, i ? 28 : -10, 12, pitch);
      assert.ok((a.x-candle.x)*scale > 25 && (candle.x-b.x)*scale > 25);
    }
    const p = ql(45,80,0,pitch);
    const point = Ed(p.x,p.y,pitch);
    assert.ok(Math.hypot(point.x-45,point.y-80) < 1e-8);
    setBoothView(null);
    assert.deepEqual(ql(45,80,0,pitch), baseline);
  });
}

test('foreground fading is disabled only while sharing the booth frame', () => {
  const mask = hosted.match(/he\.focus\.value\.set\([^)]+\)/)[0];
  const flags = [];
  const context = { he: { focus: { value: { set: (x,y,fade) => flags.push(fade) } } }, ve: {x:1,y:1}, ie:6.1 };
  for (const boothView of [null,.47,null]) runInNewContext(mask, {...context, boothView});
  assert.deepEqual(flags, [1,0,1]);
});
