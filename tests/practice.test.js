import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hostedPractice } from '../scripts/practice.mjs';

const source = readFileSync(new URL('../Willow-Creek-Moonrise.html', import.meta.url), 'utf8');
const hosted = hostedPractice(source);

test('Moonrise offers an immediate exit and a Map exit without propagating practice flags', () => {
  assert.equal(hosted.match(/href="town.html"/g)?.length, 2);
  assert.match(hosted, /id="practiceVisit"[^>]*>\s*<h2[^>]*>Practice · Autosave off<\/h2>[^]*?<a href="town.html">Open my town/);
  assert.match(hosted, /id="practiceToggle" aria-expanded="true" aria-controls="practiceVisit"/);
  assert.doesNotMatch(source, /href="town.html"/);
});

test('temporary import explains the scope before and after opening a copy', () => {
  assert.match(hosted, /id="loadSave">Open temporary copy/);
  assert.match(hosted, /Replace this practice session with a temporary copy\? Autosave is off/);
  assert.match(hosted, /Temporary copy opened. Time is paused. Autosave is off/);
  assert.doesNotMatch(hosted, /Use Load save to restore it/);
  assert.equal(hosted.match(/localStorage/g)?.length, source.match(/localStorage/g)?.length);
});

test('build stops if a required Moonrise insertion point moves or is duplicated', () => {
  assert.throws(() => hostedPractice(source.replace('</head>', '')), /Moonrise marker/);
  assert.throws(() => hostedPractice(source + '</body>'), /Moonrise marker/);
});

test('club downloads are distinguishable from regular Willow Creek saves', () => {
  assert.ok(hosted.includes('Moonrise-Practice-Day-'));
  assert.ok(hosted.includes('Download practice copy'));
  assert.ok(hosted.includes('The regular town cannot load the club.'));
});

test('Moonrise skips the flat activity strip for Follow, including pointer hover', () => {
  const tag = '(S||p.id===Wa)&&!ln(se,p.id)?.speaking&&!hn(se,p.id)';
  assert.ok(hosted.includes('p.id!==se.followId&&' + tag));
  assert.throws(() => hostedPractice(source.replace(tag, 'false')), /Moonrise marker/);
});

// Exercise the hosted callbacks themselves. Stub only the surrounding game,
// canvas and DOM so the order of selection and camera capture is under test.
function practiceCamera(selectedId, threeD = false) {
  function callback(name) {
    const start = hosted.indexOf('function ' + name + '(');
    assert.notEqual(start, -1);
    return hosted.slice(start, hosted.indexOf('function ', start + 10));
  }
  const state = {
    people: ['Bea', 'Faye', 'Kai'].map(id => ({id, alive: true})),
    selectedId, motion: {}, speed: 1,
  };
  const noop = () => {};
  const context = {
    N: state, se: state, $e: threeD, Le: {}, He: 390, ze: 844, tt: {focus: noop},
    document: {querySelector: () => ({click: noop, setAttribute: noop})},
    clubFrame: {restore: noop}, En: (people, id) => people.find(p => p.id === id),
    Xa: () => ({zoom: 2}), On: () => 1, fe: n => n, Zn: noop, Kn: noop,
    ro: noop, No: noop, qa: noop, Cn: 'moonrise', Do: false, An: true,
  };
  const start = hosted.indexOf('var ja=null;');
  const declarations = hosted.slice(start, hosted.indexOf('const clubFrame=', start));
  const api = runInNewContext(declarations +
    ['rp','ah','es','qn','E5','Lo'].map(callback).join('\n') +
    '\n({follow:es,back:E5,reset:Lo,marker:floorMarker})', context);
  return { ...api, state };
}

test('Previous view restores an unmarked dance floor after switches and repeat visits', () => {
  const view = practiceCamera(null);
  for (const partner of [false, true]) {
    view.follow('Faye');
    assert.equal(view.marker(), 'Faye');
    if (partner) view.follow('Bea');
    const last = partner ? 'Bea' : 'Faye';
    assert.equal(view.marker(), last);
    view.back();
    assert.equal(view.state.followId, null);
    assert.equal(view.marker(), null);
    assert.equal(view.state.selectedId, last, 'profile remains available');
  }
});

test('return restores an existing marker, while reset and 3D use ordinary selection', () => {
  const view = practiceCamera('Kai');
  view.follow('Faye');
  view.follow('Bea');
  view.back();
  assert.equal(view.marker(), 'Kai');
  view.reset();
  assert.equal(view.marker(), 'Bea');
  const scene = practiceCamera(null, true);
  scene.follow('Faye');
  scene.back();
  assert.equal(scene.marker(), 'Faye');
});

// Exercise the hosted activation and tracking code up to the first paint.
// A moved venue catches assumptions about the original Moonrise map.
function boothCamera(width, seat, {height=844, scale=8*width/2300, center=236,
    threeD=false, settled=true, pose='lounge', missing=false}={}) {
  const person = {id:'guest', alive:true, locationId:'moonrise'};
  const motion = {pose, x:(center + seat)*100/2300, y:80};
  const state = {people:[person], motion:{guest:motion}};
  const camera = {};
  const noop = () => {};
  const context = {
    se:state, Le:camera, He:width, ze:height, Ne:scale, Rt:2300, Tt:1600,
    $e:threeD, nn:'moonrise', fi:()=>settled, Ga:()=>missing ? null : {x:center*100/2300},
    En:list=>list[0], fe:(x,min,max)=>Math.min(max, Math.max(min,x)),
    document:{querySelector:()=>({hidden:true, setAttribute:noop})},
    rp:noop, No:noop, qa:noop, Si:noop, On:()=>1,
    ro:x=>{camera.x=-x*scale;}, Q0:x=>({x,y:0}), matchMedia:()=>({matches:true})
  };
  const initial = hosted.slice(hosted.indexOf('function boothFollowX('), hosted.indexOf('function qn('));
  const track = hosted.slice(hosted.indexOf('let r=i,s=se.motion[se.followId]'), hosted.indexOf('}if(Se.setTransform', hosted.indexOf('function B5(')));
  const frame = runInNewContext(initial + '\nah("guest"); (i)=>{' + track + '}', context);
  const before = camera.x;
  camera.x = 0;
  frame(person);
  assert.ok(Math.abs(camera.x - before) < 1e-6, 'tracking must retain the initial target');
  return center*scale + camera.x;
}

test('Follow keeps both painted booth edges clear at phone widths without centering the entire room', () => {
  for (const width of [320,360,390]) {
    const scale = 8*width/2300;
    for (const seat of [-64,-51,51,64]) {
      const shift = boothCamera(width,seat,{center:730});
      const margin = width/2 - Math.abs(shift) - 86.65*scale;
      assert.ok(margin >= 12 && margin < 13);
      assert.ok(shift*seat < 0);
    }
  }
});

test('Follow preserves ordinary targets for close-ups, departures and other views', () => {
  for (const options of [{scale:3},{settled:false},{pose:'dance'},{threeD:true},{missing:true}]) {
    const shift = boothCamera(390,-64,options);
    assert.ok(Math.abs(shift - 64*(options.scale ?? 8*390/2300)) < 1e-6);
  }
  assert.ok(Math.abs(boothCamera(1280,-64,{height:720,scale:2.4}) - 153.6) < 1e-6);
});

test('short landscape Follow stacks the clock and keeps its wider menu anchored to the dial', () => {
  const scope = '.game-shell:has(#followCard.booth:not([hidden])) .station {';
  const start = hosted.indexOf(scope);
  assert.ok(start >= 0);
  const station = hosted.slice(start, hosted.indexOf('\n    }',start));
  assert.match(station, /\.clock\s*\{[^}]*flex-direction:column/);
  assert.match(station, /\.jump-menu\s*\{[^}]*left:-1px;right:auto/);
});

test('intermediate landscape sizes preserve booth fit on return without replacing manual zoom', () => {
  const start = hosted.indexOf('new ResizeObserver(');
  const observer = hosted.slice(start,hosted.indexOf('.observe(t)',start));
  for (const zoom of [8,5]) {
    let size = [320,568];
    const pans = [];
    const context = {
      se:{followId:'faye',activeChat:{placeId:'club'},motion:{faye:{pose:'lounge'}}},
      nn:'club', $e:false, Le:{zoom}, document:{querySelector:()=>({hidden:true})},
      ResizeObserver:class { constructor(fn) { this.resize=fn; } },
      fe:(v,min,max)=>Math.min(max,Math.max(min,v)),
      On:()=>Math.min(context.He/2300,context.ze/1600),
      qa:()=>{
        [context.He,context.ze]=size;
        context.Ne=context.On()*context.Le.zoom;
      },
      panToGuest:()=>pans.push(context.Le.zoom)
    };
    context.qa();
    const {resize} = runInNewContext(observer,context);
    for (size of [[568,320],[631,360],[844,390],[320,568]]) {
      resize();
      const limit = size[0]<600 ? 1.45 : 2.4;
      assert.equal(context.Le.zoom,zoom===8 ? Math.min(8,limit/context.On()) : zoom);
    }
    assert.equal(pans.length,2);
    assert.equal(pans.at(-1),zoom);
  }
});

test('switching from a booth to a dancer uses the incoming card before the first pan', () => {
  const start = hosted.indexOf('function boothFollowX(');
  const activate = hosted.slice(start,hosted.indexOf('function qn(',start));
  const trackStart = hosted.indexOf('let r=i,s=se.motion[se.followId]');
  const track = hosted.slice(trackStart,hosted.indexOf('}if(Se.setTransform',trackStart));
  for (const [width,height,top] of [[320,568,368],[340,600,400],[360,640,430],[375,640,408],[375,667,460]]) {
    const scale = width*8/2300;
    const person = {id:'ari',locationId:'moonrise',alive:true};
    const motion = {x:50,y:50+11/16,pose:'dance'};
    const state = {activeChat:{placeId:'moonrise'},people:[person],motion:{ari:motion}};
    const camera = {x:0,y:0};
    const card = {hidden:false,getBoundingClientRect:()=>({top:card.top})};
    const noop = ()=>{};
    const context = {
      se:state, Le:camera, He:width, ze:height, Ne:scale, Rt:2300, Tt:1600, $e:false,
      nn:'moonrise', fi:()=>true, Ga:()=>({x:50,y:50}), En:()=>person,
      document:{querySelector:id=>id==='#followCard'?card:{hidden:true,setAttribute:noop}},
      refreshFollowCard:()=>{card.top=top;}, rp:noop, No:noop, qa:noop, Si:noop, On:()=>1,
      fe:(x,min,max)=>Math.min(max,Math.max(min,x)), matchMedia:()=>({matches:false}),
      ro:(x,y)=>{camera.x=-(x-1150)*scale;camera.y=-(y-800)*scale;},
      Q0:(x,y)=>({x:x-1150,y:y-800}), Ep:delta=>delta*.16, n:1000/60
    };
    const frame = runInNewContext(activate+'\nah("ari");(i)=>{'+track+'}',context);
    assert.equal(card.top,top);
    const initial = camera.y;
    for (let i=0;i<30;i++) {
      frame(person);
      assert.ok(Math.abs(camera.y-initial)<.001);
      const center = height/2 + camera.y;
      assert.ok(center-84*scale>=112);
      assert.ok(Math.ceil(center+62.65*scale)+11+63<=top-6);
    }
  }
});
