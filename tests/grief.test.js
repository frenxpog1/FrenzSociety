import test from "node:test";
import assert from "node:assert/strict";
import { createPeople } from "../src/people.js";
import { characterAppearance } from "../src/characters.js";
import { mourningHands, mourningMotion } from "../src/diorama/grief.js";
import { elbowPoint } from "../src/diorama/motion.js";
import { poseAtStop } from "../src/diorama/life.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { MeshBasicMaterial } from "../src/vendor/three.module.min.js";
import { state as template } from "../src/state.js";
import { buildings } from "../src/constants.js";
import { setScene } from "../src/scenes.js";
import { toPixels } from "../src/layout.js";

const distance = (a,b) => Math.hypot(...a.map((v,i) => v-b[i]));

test("mourners pause to dab, sob and recover at different times, keeping hands and flowers apart", () => {
  const times = new Set();
  for (const p of createPeople(15)) {
    const a = characterAppearance(p);
    let last, dabbed = false, recovered = false, sobs = 0;
    for (let i=0; i<=60*20; i++) {
      const m = mourningMotion(a.seed,i/60);
      const h = 15.06 - m.body.compression + m.body.breath;
      const hands = mourningHands(a,h,h+2.21+m.body.nod,m,p.isChild ? 1.22 : 1);
      const cloth = (m.side > 0 ? hands.right : hands.left).at;
      const flower = (m.side > 0 ? hands.left : hands.right).at;
      assert.ok(distance(cloth,flower) > 1.72);
      const shoulder = [m.side*2.025*(.91+(a.seed%6)*.034),h-.28,0];
      const elbow = elbowPoint(shoulder,cloth,m.side,false,"handkerchief");
      assert.ok(Math.abs(distance(elbow,cloth)-3.22) < .001);
      assert.ok(Math.abs(distance(elbow,shoulder)-3.22) < .001);
      if (last) {
        assert.ok(distance(cloth,last.cloth)<.2, "no wrist jump");
        assert.ok(distance(elbow,last.elbow)<.26, "no elbow pop");
        if (last.sob < .5 && m.catchBreath >= .5) sobs++;
      }
      if (m.dab > .99 && !dabbed) {
        times.add(i);
        dabbed = true;
      }
      if (dabbed && m.dab === 0 && m.body.pitch < .11) recovered = true;
      last = { cloth, elbow, sob:m.catchBreath };
    }
    assert.ok(dabbed && recovered && sobs>=4);
  }
  assert.ok(times.size > 7);
});

test("the memorial staging keeps friends outside the foreground stone, with a stable paused pose", () => {
  const s = {...structuredClone(template),people:createPeople(15),activitySeconds:0};
  const {subject} = setScene(s,buildings,"memorial");
  const center = toPixels(buildings.find(b=>b.id===subject.locationId));
  const guests = s.people.filter(p=>p.status==="Mourning");
  assert.equal(guests.length,5);
  for (const p of guests) {
    const at = toPixels(s.motion[p.id]);
    assert.ok(Math.abs(at.x-center.x+27)>7 || at.y-center.y<8);
  }
  const mat = new MeshBasicMaterial();
  const k = makeKit({paint:mat,shade:mat,light:mat,glass:mat,lamp:mat},true);
  function pose(t) {
    s.activitySeconds = t;
    k.start();
    poseAtStop(k,s,subject,0,t);
    k.finish();
    return k.group.children.filter(mesh=>mesh.count>0).map(mesh=>mesh.instanceMatrix.array.slice(0,mesh.count*16));
  }
  const before = pose(2.65);
  assert.ok(before.every(array => array.every(Number.isFinite)));
  assert.notDeepEqual(pose(6.4),before);
  assert.deepEqual(pose(2.65),before);
  release(k.group);
});
