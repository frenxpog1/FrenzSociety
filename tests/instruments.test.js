import test from "node:test";
import assert from "node:assert/strict";
import { stationTime } from "../src/utils.js";
import { ground, viewPitch, viewYaw } from "../src/diorama/projection.js";
import { compassFrame } from "../src/hud/instruments.js";
import { mapCaption, miniMap } from "../src/diorama/minimap.js";
import { buildings } from "../src/constants.js";
import { WORLD } from "../src/spaces.js";

test("clock hands follow the digital minute, including the waiting scene and midnight", () => {
  const evening = stationTime({hour:18,hourProgress:19600});
  assert.equal(evening.label, "18:42");
  assert.ok(Math.abs(evening.longHand - 1.4 * Math.PI) < 1e-10);
  assert.ok(Math.abs(evening.shortHand - 6.7 * Math.PI / 6) < 1e-10);
  assert.equal(stationTime({hour:23,hourProgress:27999}).label, "23:59");
  assert.deepEqual(stationTime({hour:0}), {label:"00:00",shortHand:0,longHand:0});
  assert.equal(stationTime({hour:12}).shortHand, 0);
});

test("compass holds the pan centre and turns north through a street zoom", () => {
  for (const scale of [.16, .91, 2.55, 3.8, 5.2, 7]) {
    const pitch = viewPitch(scale);
    const corners = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
      const offset = ground(670*u/scale, 330*v/scale, pitch);
      return {x:1044+offset.x, y:886+offset.y};
    });
    const f = compassFrame(corners);
    assert.ok(Math.abs(f.angle - viewYaw(pitch)) < 1e-10);
    assert.ok(Math.hypot(f.x-1044,f.y-886) < 1e-10);
  }
  assert.equal(Math.abs(compassFrame([{x:0,y:0},{x:800,y:0},{x:800,y:400}]).angle),0);
});

test("the place caption drops out on the full map or when a landmark is replaced", () => {
  const frame = {x:2040,y:687,span:800};
  const sites = [{x:2049,y:617,name:"Botanic Gardens"}];
  assert.equal(mapCaption(frame, sites),"Botanic Gardens");
  assert.equal(mapCaption({...frame,span:2180},sites),"Banwa");
  assert.equal(mapCaption(frame,[]),"Banwa");
});

test("the pocket map works before opening the atlas and a tap travels to the scaled point", t => {
  const calls = [], events = {};
  const gradient = {addColorStop(){}};
  function canvas(w,h) {
    const ctx = new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
      drawImage(){calls.push("paint");}}, {get:(obj,key)=>obj[key]??(()=>{})});
    return {width:w,height:h,clientWidth:w,getContext:()=>ctx};
  }
  const atlas = canvas(736,512);
  atlas.clientWidth=0;
  atlas.getBoundingClientRect=()=>({left:20,top:30,width:230,height:160});
  const label={}, menu={open:false};
  const nodes = {
    "#miniMap":{querySelector:()=>atlas,addEventListener:(name,fn)=>events[name]=fn},
    "#compass":canvas(256,256),"#mapLocation":label,".map-options":menu,
    "#worldCanvas":{focus:()=>calls.push("focus")},
  };
  globalThis.document={createElement:()=>canvas(1,1),querySelector:key=>nodes[key]};
  t.after(()=>delete globalThis.document);
  const draw=miniMap((x,y)=>calls.push([x,y]),()=>calls.push("home"));
  const footprint=[{x:860,y:547},{x:1260,y:547},{x:1260,y:847},{x:860,y:847}];
  draw(buildings,footprint,null,true);
  assert.equal(label.textContent,"Town Square");
  draw(buildings,footprint,null,true);
  assert.deepEqual(calls,["paint"],"stationary view is cached");
  menu.open=true;
  atlas.clientWidth=230;
  draw(buildings,footprint,null,true);
  assert.deepEqual(calls,["paint","paint"],"opening the atlas paints even when its camera did not move");
  events.click({clientX:135,clientY:70,detail:1});
  assert.equal(menu.open,false);
  assert.deepEqual(calls.slice(-2),[[WORLD.width/2,WORLD.height/4],"focus"]);
  events.click({detail:0});
  assert.deepEqual(calls.slice(-2),["home","focus"]);
});
