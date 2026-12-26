import test from 'node:test';
import assert from 'node:assert/strict';
import { homeBedSlots, personTargets, WORLD } from '../src/spaces.js';
import { parkStreet } from '../scripts/park-street.mjs';
import { applySnapshot, decodeSnapshot, createSnapshot } from '../src/persistence.js';

function family(capacity) {
  const raw = parkStreet({quiet:true});
  const house = raw.town.buildings.find(b => b.id === 'house-3');
  Object.assign(house,{capacity, beds:capacity/2});
  const members = raw.town.people.filter(p => p.homeId === house.id);
  for (const p of members) Object.assign(p,{status:'Sleeping',locationId:house.id});
  for(let i=2; i<capacity; i++) {
    const child = {...members[1],id:'child-'+i,name:'Child '+i,job:null,isChild:true,ageDays:2000};
    members.push(child);
    raw.town.people.push(child);
  }
  return {raw,house,members};
}

test('each supported floor plan gives each sleeper their own pillow, even with a shift worker away', () => {
  for(const n of [2,4,6,8,10,12]) {
    const {raw,house,members}=family(n);
    const targets=()=>personTargets(raw.town,raw.town.buildings);
    const before=targets(), slots=homeBedSlots(house);
    assert.equal(slots.length,n);
    assert.equal(new Set(slots.map(s=>s.x+','+s.y)).size,n);
    members.forEach((p,i)=>{
      const t=before[p.id];
      assert.ok(Math.abs((t.x-house.x)*WORLD.width/100-slots[i].x)<.001);
      assert.ok(Math.abs((t.y-house.y)*WORLD.height/100-slots[i].y)<.001);
    });
    for(const status of ['Eating','Working','Sleeping']) {
      Object.assign(members[0],{status,locationId:status==='Working'?'police-1':house.id});
      const after=targets();
      for (const p of members.slice(1)) assert.deepEqual(after[p.id],before[p.id]);
    }
  }
});

test('version 1 stacked sleepers separate on paused restore without relocating a walker', () => {
  const {raw,house,members}=family(4);
  const town=raw.town;
  const before=personTargets(town,town.buildings);
  for(const [i,p] of members.entries()){
    const t=before[members[i%2].id];
    town.motion[p.id]={...t, finalX:t.x, finalY:t.y, locationId:house.id,route:[]};
  }
  const walk=town.motion[members[0].id];
  walk.route=[{x:walk.x,y:walk.y}];
  walk.x-=1;
  const restored={}, buildings=[], jobs=[];
  applySnapshot(decodeSnapshot(JSON.stringify(raw)),restored,buildings,jobs);
  assert.equal(restored.running,false);
  assert.equal(restored.motion[members[0].id].x,walk.x);
  for (const p of members.slice(1)) {
    const m=restored.motion[p.id];
    assert.equal(m.x,before[p.id].x);
    assert.equal(m.y,before[p.id].y);
  }
  const again=decodeSnapshot(JSON.stringify(createSnapshot(restored,buildings,jobs)));
  assert.deepEqual(again.state.motion,restored.motion);
});
