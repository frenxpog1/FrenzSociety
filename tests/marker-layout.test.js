import test from 'node:test';
import assert from 'node:assert/strict';
import { placeMarker } from '../src/marker-layout.js';

for (const [width,height,x,y,b] of [
  [1363,936,635,380,{x:539,y:326,width:191,height:47}],
  [1280,570,640,270,{x:517,y:214,width:246,height:46}],
  [390,844,195,410,{x:72,y:354,width:246,height:46}]
]) test('Live leaves the entire cry for help tappable at '+width+'×'+height,()=>{
  const q={width,height,x,y};
  const pin=placeMarker(q,[b]);
  assert.equal(pin.y+44,b.y-8);
  assert.equal(pin.x,x-38);
  assert.equal(placeMarker({...q,x:x+1},[b],pin.side).side,'above');
  assert.equal(placeMarker(q,[]).y,y-48);
  const next=placeMarker(q,[b,pin]);
  assert.ok(next && (next.y+52<=pin.y || Math.abs(next.x-pin.x)>=84));
});
test('Clock and full-width speech force a phone pin below the speaker',()=>{
  const q={width:390,height:844,x:195,y:140};
  assert.equal(placeMarker(q,[{x:72,y:84,width:246,height:46}]).side,'below');
  assert.equal(placeMarker({...q,x:-1},[]),null);
  assert.equal(placeMarker({...q,x:391},[]),null);
  assert.equal(placeMarker({...q,x:2},[]).x,6);
});
