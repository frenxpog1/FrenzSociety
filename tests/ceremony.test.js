import test from "node:test";
import assert from "node:assert/strict";
import "../src/constants.js";
import { priestRole, weddingRole } from "../src/diorama/ceremony.js";
import { dressFor } from "../src/diorama/outfits.js";
import { characterAppearance } from "../src/characters.js";

const room = {x:500, z:400, b:{id:"church-1", type:"church"}};
const town = elapsed => ({gatherings:[{kind:"wedding", placeId:"church-1", phase:"ceremony", elapsed, subjectIds:["a","b"], guestIds:["c"]}]});
const role = (id,e,pose="idle") => weddingRole(town(e), {id}, {pose}, room, 474, 393, 40+e, 5);

test("the couple meet for the kiss, then everyone stands to celebrate", () => {
  const gap = e => role("b",e).x - role("a",e).x;
  assert.equal(gap(0),18);
  assert.ok(gap(3) < gap(0) && gap(7) < gap(3));
  assert.ok(role("a",7).closed && role("b",7).closed && !role("a",3).closed);
  // Turned to the pews once the party starts.
  assert.ok(Math.abs(role("a",12).angle) < 1e-9 && Math.abs(role("b",12).angle) < 1e-9);
  assert.equal(role("c",7,"sitting").stand,false);
  assert.equal(role("c",7,"sitting").z,393);
  assert.ok(role("c",12,"sitting").stand);
  assert.equal(role("stranger",12),null);
});

test("every gesture stays finite and pauses with the clock", () => {
  const k = {beam(){},model(){},ball(){}};
  for (let e=0; e<=20; e+=.25) for (const id of ["a","b","c"]) {
    const {left,right} = role(id,e,"sitting").grips(k,{dress:id==="b"},15);
    assert.ok([...left.at,...right.at].every(Number.isFinite));
    assert.deepEqual(role(id,e,"sitting").grips(k,{dress:false},15),role(id,e,"sitting").grips(k,{dress:false},15));
  }
  assert.ok(priestRole({gatherings:[]},room,3).x < room.x);
  assert.equal(priestRole(town(3),room,3).x,room.x);
});

test("clothes change with the day and the hour but uniforms and faces do not", () => {
  const p = {id:"person-3", alive:true, status:"Relaxing", homeId:"house-1", locationId:"town-square"};
  const a = characterAppearance(p), at = (day,hour=12,asleep=false,q=p) => dressFor(characterAppearance(q),q,{day,hour},asleep);
  assert.ok(new Set(Array.from({length:12},(_,i)=>at(i).shirt)).size > 3);
  assert.deepEqual(at(4),at(4));
  for (const key of ["skin","hair","hairstyle","scale","glasses"]) assert.equal(at(5)[key],a[key]);
  assert.notEqual(at(3,23,true).shirt,a.shirt);
  const officer = {...p,status:"Working",job:{title:"Police Officer"}};
  assert.deepEqual(at(5,12,false,officer),characterAppearance(officer));
});
