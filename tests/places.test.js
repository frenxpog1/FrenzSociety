import test from "node:test";
import assert from "node:assert/strict";
import "../src/constants.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { casinoRole, dealerRole, dealers } from "../src/diorama/gaming.js";
import { kitchenGarden } from "../src/diorama/farmstead.js";
import { formalGarden } from "../src/diorama/conservatory.js";
import { bicycle, parkedCar, patrolCar, roadster } from "../src/diorama/cars.js";

const room = {x:900, z:300, b:{id:"casino-1", type:"casino"}};
const k = {box(){}, cylinder(){}};

test("casino guests all sit, stay near their own place and keep finite hands", () => {
  for (let seed=0; seed<9; seed++) for (let t=0; t<13; t+=.2) {
    const card = casinoRole({pose:"sitting"}, room, 893, 296, t, seed);
    const slot = casinoRole({pose:"idle"}, room, 932, 271, t, seed);
    for (const role of [card,slot]) {
      assert.ok(role.sit);
      const {left,right} = role.grips(k, {}, 11.2);
      assert.ok([...left.at,...right.at,role.lift,role.pitch].every(Number.isFinite));
    }
    assert.ok(Math.abs(card.x-893)<4 && card.z===296);
    assert.equal(slot.x,932);
  }
  // Newcomers waiting on the carpet keep their ordinary pose.
  assert.equal(casinoRole({pose:"idle"}, room, 868, 327, 1, 2), null);
  assert.equal(casinoRole({pose:"sitting"}, {...room,b:{type:"home"}}, 893, 296, 1, 2), null);
  for (const d of dealers) assert.ok(Math.abs(dealerRole(d,room,3).x-room.x)>32);
});

test("detailed places and vehicles stay within a phone's triangle budget", t => {
  function weigh(draw) {
    const kit = makeKit({});
    draw(kit);
    let n = 0;
    for (const m of kit.finish().children) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count)/3*m.count;
    release(kit.group);
    return n;
  }
  assert.ok(weigh(q=>kitchenGarden(q,0,0)) < 250000);
  assert.ok(weigh(q=>formalGarden(q,0,0)) < 300000);
  assert.ok(weigh(q=>patrolCar(q,{},0)) < 60000);
  for (const seed of [0,1,2]) assert.ok(weigh(q=>roadster(q,seed,0)) < 50000);
  assert.ok(weigh(q=>bicycle(q,"#fff",0)) < 20000);
  assert.ok(weigh(q=>parkedCar(q,3)) < 40000);
});
