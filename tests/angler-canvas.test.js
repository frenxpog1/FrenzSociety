import test from "node:test";
import assert from "node:assert/strict";
import { buildings } from "../src/constants.js";
import { drawCharacter } from "../src/characters.js";
import { drawEnvironment } from "../src/streets.js";
import { fishingTarget, landing, biteAt } from "../src/fishing.js";
import { toPercent } from "../src/layout.js";

function record(draw) {
  const shapes = [];
  let depth = 0;
  const ctx = new Proxy({}, {get(_,name) {
    if (name==="save") return () => depth++;
    if (name==="restore") return () => depth--;
    if (name==="createRadialGradient" || name==="createLinearGradient") return () => ({addColorStop(){}});
    return (...args) => {
      for (const arg of args) if (typeof arg==="number") assert.ok(Number.isFinite(arg),name);
      if (name==="roundRect" || name==="ellipse") shapes.push(args);
    };
  }});
  draw(ctx);
  assert.equal(depth,0);
  return shapes;
}
test("the 2D landing reaches the fishing station and yields to construction", () => {
  const hasDeck = lots => record(ctx=>drawEnvironment(ctx,lots)).some(([x,y,w,h]) =>
    x < landing.x && landing.x < x+w && y < landing.y && landing.y < y+h && w===34 && h===55);
  assert.equal(hasDeck(buildings),true);
  assert.equal(hasDeck([...buildings,{id:"added",type:"home",...toPercent(903,602)}]),false);
});

test("the cast lands west of the pier, pauses with the trip and lifts only a real catch", () => {
  function frame(elapsed, result, moving=false) {
    const p = {id:"angler",alive:true,fishing:Object.freeze({elapsed,result})};
    return record(ctx=>drawCharacter(ctx,p,landing.x,landing.y,{...fishingTarget(),moving}));
  }
  const float = shapes => shapes.find(([, ,rx,ry])=>rx===1.19 && ry===1.9);
  assert.equal(float(frame(0,null,true)),undefined);
  assert.ok(float(frame(0))[1] < -20);
  const wait = frame(5);
  assert.deepEqual(frame(5),wait);
  assert.ok(float(wait)[0]<-32 && Math.abs(float(wait)[1])<1);
  const caught = frame(biteAt+3,"catch"), missed = frame(biteAt+3,"miss");
  assert.ok(float(caught)[1]<-14 && float(caught)[0]>float(wait)[0]);
  assert.deepEqual(float(caught),float(missed));
  assert.ok(caught.length>missed.length);
});
