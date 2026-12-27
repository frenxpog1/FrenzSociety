import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { streetScene } from "../src/park-street/view.js";
import { eveningOpening } from "../src/park-street/encounter.js";
import { speakerFor, LINE_SECONDS } from "../src/dialogue.js";
import { createPeople } from "../src/people.js";
import { buildings } from "../src/constants.js";
import { state as defaults } from "../src/state.js";

const source = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");
const html = source("index.html");

test("the playable town opens first and the dialogue only adds controls and portraits", () => {
  const dialog = html.match(/<dialog\b[^>]*id="streetScene"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
  assert.ok(dialog);
  assert.match(html.match(/<main\b[\s\S]*?<\/main>/)[0], /id="streetTicket"[^>]*hidden/);
  assert.doesNotMatch(dialog, /streetTicket|<img\b|<video\b|<picture\b|<iframe\b|street-stage/);
  const portraits = [...dialog.matchAll(/<canvas\b[^>]*>/g)].map(([tag])=>tag.match(/id="([^"]+)"/)?.[1]);
  assert.deepEqual(portraits.sort(),["streetPortrait","walkLeftFace","walkRightFace"]);
  const css = source("street.css");
  assert.match(css,/#streetScene\s*\{[^}]*background(?:-color)?:\s*transparent/);
  assert.match(css,/#streetScene::backdrop\s*\{[^}]*background(?:-color)?:\s*transparent/);
  assert.doesNotMatch(css, /street-stage|castPeople|castShadow|url\([^)]*(?:\.webp|\.jpe?g|\.png|data:image)/i);
  assert.doesNotMatch(source("src/park-street/view.js"), /actors\.js|actorLayer|castPeople|castShadow/);
  const app = source("src/app.js");
  assert.match(app,/frameParkStreet\(true\)/);
  assert.match(app,/draw:\s*drawParkDialogue\b/);
});

// Bind the controller only to IDs in the shipped document. The portrait
// fallback uses the ordinary 2D drawing calls, but no second scene canvas.
function scene(t, reduced = true) {
  const nodes = new Map(), calls = [], drawing = { count:0 };
  const noop = () => {};
  const context = new Proxy({createLinearGradient:()=>({addColorStop:noop})},
    {get:(obj,key)=>obj[key] ?? noop});
  function element() {
    return {
      hidden:false, open:false, listeners:{}, attributes:{}, classList:{toggle:noop},
      replaceChildren(...nodes){this.children=nodes;},
      addEventListener(name,fn){this.listeners[name]=fn;},
      setAttribute(key,val){this.attributes[key]=val;},
      getContext:()=>context,
      showModal(){this.open=true;}, close(){this.open=false;},
      click(){this.listeners.click();}, focus(){document.activeElement=this;},
    };
  }
  for (const [tag,id] of html.matchAll(/<[^<>]*\sid="([^"]+)"[^<>]*>/g)) {
    assert.equal(nodes.has(id),false,"Duplicate id: "+id);
    nodes.set(id,{...element(),hidden:/\shidden\b/.test(tag)});
  }
  nodes.set("worldCanvas",element());
  const el = id=>nodes.get(id);
  const menu = element();
  globalThis.document={
    querySelector:selector=>selector===".map-options" ? menu : el(selector.slice(1)),
    createElement:element,
  };
  globalThis.window={matchMedia:()=>({matches:reduced})};
  globalThis.innerWidth=390;
  globalThis.innerHeight=844;
  t.after(()=>{
    for (const key of ["document","window","innerWidth","innerHeight"]) delete globalThis[key];
  });
  const state = structuredClone(defaults);
  state.people = createPeople(15);
  const story = eveningOpening(state,buildings);
  streetScene(state,story,{
    draw(shot,now) {drawing.count++; drawing.shot=shot; drawing.now=now;},
    cafe:()=>calls.push("cafe"), follow:id=>calls.push(id),
  });
  const dialog = el("streetScene");
  const key = key => dialog.listeners.keydown({key,code:key,preventDefault:noop,stopPropagation:noop});
  const cancel = () => dialog.listeners.cancel({preventDefault:noop});
  return {state,el,key,cancel,calls,drawing,story,dialog};
}

test("the ticket leaves the town interactive until clicked, then narrates the real opening pair", t=>{
  const {state,el,key,cancel,calls,drawing,story,dialog} = scene(t);
  const transcript = structuredClone(state.conversations);
  assert.equal(el("streetTicket").hidden,false);
  assert.equal(dialog.open,false);
  assert.equal(state.streetFrame,undefined);
  assert.equal(drawing.count,0);
  assert.equal(el("streetPair").textContent,"Eli & Faye");
  el("streetTicket").click();
  assert.equal(dialog.open,true);
  assert.equal(el("streetDialogue").hidden,false);
  assert.equal(document.activeElement,el("streetNext"));
  const {shot} = drawing;
  assert.notEqual(shot,state);
  assert.deepEqual(shot.people,state.people);
  assert.deepEqual(shot.motion,state.motion);
  assert.equal(state.activeChat,null);
  function checkLine(i) {
    const person = story.pair[i%2], partner = story.pair[1-i%2];
    const speaking = speakerFor(shot,person.id);
    assert.equal(speaking.speaking,true);
    assert.equal(speaking.partnerId,partner.id);
    assert.equal(speakerFor(shot,partner.id).speaking,false);
    assert.deepEqual(shot.people.filter(p=>speakerFor(shot,p.id)).map(p=>p.id),story.pair.map(p=>p.id));
    assert.equal(el("streetSpeaker").textContent,person.name);
    assert.equal(el("streetLine").textContent,story.lines[i].text);
    assert.equal(speaking.text,story.lines[i].text);
    assert.equal(el("streetProgress").attributes["aria-label"],"Line "+(i+1)+" of 4");
  }
  checkLine(0);
  el("streetPrev").click();
  assert.equal(document.activeElement,el("worldCanvas"));
  assert.equal(dialog.open,false);
  el("streetTicket").click();
  key("ArrowRight");
  checkLine(1);
  key("KeyC");
  key("ArrowRight");
  checkLine(1);
  cancel();
  assert.equal(el("streetRestore").hidden,true);
  key("ArrowLeft");
  for(let i=0;i<4;i++) {
    checkLine(i);
    el("streetNext").click();
  }
  assert.equal(shot.activeChat,null);
  assert.equal(el("streetEnd").hidden,false);
  assert.equal(document.activeElement,el("walkLeft"));
  el("streetAgain").click();
  checkLine(0);
  cancel();
  assert.equal(state.streetFrame,undefined);
  assert.deepEqual(calls,[]);
  assert.deepEqual(state.conversations,transcript);
});

test("replay keeps the original faces and positions without rewinding the current town", t=>{
  const {state,el,calls,drawing} = scene(t,false);
  const original = structuredClone(state.motion);
  state.hour=9;
  state.day++;
  state.running=true;
  state.people[4].name="New name";
  state.motion["person-5"].x+=3;
  state.followId="person-3";
  const current = structuredClone(state);
  el("replayStreet").click();
  const {shot} = drawing;
  assert.equal(shot.running,false);
  assert.equal(shot.hour,18);
  assert.equal(shot.followId,null);
  assert.equal(shot.people[4].name,"Eli");
  assert.deepEqual(shot.motion,original);
  assert.equal(el("walkLeftName").textContent,"Follow Eli");
  assert.equal(el("walkRightName").textContent,"Follow Faye");
  state.streetFrame(drawing.now+80);
  assert.ok(shot.activitySeconds>0);
  el("streetExit").click();
  assert.deepEqual(calls,[]);
  assert.deepEqual(state,current);
  el("replayStreet").click();
  el("cafeDoor").click();
  assert.deepEqual(calls,["cafe"]);
  assert.deepEqual(state,current);
});

test("auto respects hidden controls and reduced motion, then follows the chosen resident", t=>{
  const {state,el,calls,drawing} = scene(t);
  el("streetTicket").click();
  const firstFrame = drawing.count;
  state.streetFrame(drawing.now+200);
  assert.equal(drawing.count,firstFrame);
  globalThis.innerWidth=844;
  globalThis.innerHeight=390;
  state.streetFrame(drawing.now+250);
  assert.equal(drawing.count,firstFrame+1,"orientation changes redraw even when motion is reduced");
  el("streetAuto").click();
  assert.equal(el("streetAuto").attributes["aria-pressed"],"true");
  let now = drawing.now;
  function advance(seconds) {
    for (let i=0;i<seconds*10;i++) state.streetFrame(now+=100);
  }
  el("streetCinema").click();
  advance(LINE_SECONDS+1);
  assert.equal(el("streetSpeaker").textContent,"Eli");
  el("streetRestore").click();
  advance(4*LINE_SECONDS+1);
  assert.equal(el("streetEnd").hidden,false);
  assert.equal(el("streetAuto").attributes["aria-pressed"],"false");
  assert.equal(drawing.shot.activitySeconds,0);
  assert.equal(state.hour,18);
  assert.equal(state.hourProgress,19600);
  el("walkRight").click();
  assert.deepEqual(calls,["person-6"]);
  assert.equal(state.streetFrame,undefined);
});
