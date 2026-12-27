import test from "node:test";
import assert from "node:assert/strict";
import { shots, frameFor, openReel, replayTime } from "../src/reel.js";
import { state } from "../src/state.js";
import { buildings } from "../src/constants.js";
import { sites } from "../src/diorama/neighbors.js";

test("Eight replay cameras follow the landmarks and the slow motion clock has no jump cuts",()=>{
  assert.deepEqual(shots.map(s=>s.id),["dunk","football","taho","tindahan","ihaw","sipa","tumbang-preso","grief"]);
  for(const shot of shots){
    const {id}=shot;
    for(let f=0;f<=180;f++){
      const view=frameFor(shot,shot.duration*f/180);
      for(const n of ["x","z","y","span","pitch","yaw","time"])assert.ok(Number.isFinite(view[n]),id+" camera "+n);
      assert.ok(view.span>=20);
      if(id==="grief") continue;
      const site=id==="dunk"?sites.showCourt:id==="football"?sites.showFootball:sites.showBarangay;
      assert.ok(Math.hypot(view.x-site.x,view.z-site.z)<110,id);
    }
  }
  for(const t of [2.94,5.64])assert.ok(Math.abs(replayTime("dunk",t+.001)-replayTime("dunk",t-.001))<.002);
});

test("The director can scrub, pause, replay, frame a clean take and cycle through all scenes without changing the town",t=>{
  const town=structuredClone(state), lots=structuredClone(buildings);
  const nodes=new Map(), handlers={};
  const get=id=>{
    if(!nodes.has(id)) nodes.set(id,{textContent:"",hidden:true,clientWidth:1366,clientHeight:768,
      add(o){(this.options??=[]).push(o)},setAttribute(){},style:{setProperty(){}},classList:{toggle(){}}});
    return nodes.get(id);
  };
  // The synthetic clock advances in exact integer milliseconds. A fractional
  // start could round one 50 ms interval down during a half-speed replay.
  let paint,shot,now=Math.ceil(performance.now())+100;
  const tick=()=>paint(now+=50);
  const previous={document:globalThis.document,window:globalThis.window,Option:globalThis.Option};
  t.after(()=>{for(const [k,v] of Object.entries(previous))if(v===undefined)delete globalThis[k];else globalThis[k]=v});
  globalThis.document={body:{classList:{add(){}},removeAttribute(){},setAttribute(){}},
    querySelector:get,addEventListener:(name,fn)=>handlers[name]=fn};
  globalThis.window={requestAnimationFrame:fn=>paint=fn};
  globalThis.Option=class {constructor(title,value){this.value=value}};
  get("#filmRate").value="1";
  assert.equal(openReel("wedding"),false);
  assert.equal(openReel("dunk",()=>({render:frame=>{shot=frame}})),true);
  const list=get("#filmShot"), track=get("#filmTime");
  assert.deepEqual(list.options.map(o=>o.value),shots.map(s=>s.id));
  assert.equal(shot.state.people.length,0);
  assert.equal(shot.state.activitySeconds,0);
  for(const [time,speaker] of [[6.65,"Kiko"],[8.9,"Jun"]]){
    track.value=time;track.oninput();tick();tick();
    assert.equal(get("#filmRun").textContent,"Play");
    assert.equal(shot.shot.line.speaker,speaker);
    assert.equal(shot.state.activitySeconds,replayTime("dunk",time));
    assert.ok(get("#filmLine").textContent.includes(speaker));
  }
  const press=key=>handlers.keydown({key,target:{},preventDefault(){}});
  press("h");assert.equal(get("#filmTools").hidden,true);
  get("#townMap").onclick();assert.equal(get("#filmTools").hidden,false);
  press("r");tick();assert.equal(track.value,0);
  get("#filmRate").value=".5";tick();assert.equal(track.value,.025);
  get("#filmRate").value="1";
  for(const scene of shots){
    assert.equal(list.value,scene.id);
    assert.equal(shot.state.hour,scene.hour);
    assert.equal(shot.visible(shot.center.x,shot.center.y),true);
    if (scene.id==="grief") assert.ok(shot.state.people.filter(p=>!p.alive).length>0);
    track.value=scene.duration-.01;track.oninput();get("#filmRun").onclick();tick();tick();
  }
  // Play all stops on the last town scene. Manual navigation still wraps.
  assert.equal(list.value,"grief");
  assert.equal(get("#filmRun").textContent,"Play");
  assert.equal(track.value,track.max);
  press(" ");tick();
  assert.equal(get("#filmRun").textContent,"Pause");
  assert.equal(track.value,0);
  get("#filmNext").onclick();tick();
  assert.equal(list.value,"dunk");
  get("#filmAuto").checked=false;
  get("#filmPrev").onclick();tick();
  assert.equal(list.value,"grief");
  track.value=track.max-.01;track.oninput();get("#filmRun").onclick();tick();tick();
  assert.equal(list.value,"grief");
  assert.equal(track.value,0);
  assert.deepEqual(state,town);
  assert.deepEqual(buildings,lots);
});
