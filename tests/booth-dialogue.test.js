import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { hostedPractice } from '../scripts/practice.mjs';
import { boothSlot } from '../scripts/booth-dialogue.mjs';

test('compact Watch leaves room above the DJ and Follow below both booths', () => {
  const first = boothSlot({x:160,y:295.13},89,1.113,320,568,246,63,true,370);
  assert.ok(first.y >= 128 && first.y+63+7 < 202);
  for (const [w,h,cx,cy,top] of [
    [320,568,211,215.67,369], [360,640,239,243.48,441], [375,667,249,253.91,464],
    [414,710,277,265.52,507], [360,800,239,379.48,541], [390,844,260,391.83,581]
  ]) {
    const scale = w*8/2300;
    for (const sign of [-1,1]) {
      const center = {x:sign<0 ? cx : w-cx, y:cy};
      const place = (seat,height) => boothSlot(center,center.x+sign*seat*scale,scale,w,h,246,height,true,top);
      const first = place(64,46);
      assert.deepEqual(first,place(51,63));
      assert.ok(first.x >= 8 && first.x+246 <= w-8);
      assert.ok(first.y-7 > cy+62.65*scale && first.y+63 <= top-6);
    }
  }
});

test('desktop tails face inwards and cramped views defer to ordinary placement', () => {
  for (const sign of [-1,1]) {
    const center = {x:640-sign*118.4,y:319};
    const box = boothSlot(center,center.x+sign*125,2.4,1280,720,246,63,false);
    assert.equal(box.side,-sign);
    assert.ok(Math.abs(box.x+123-center.x) > 123+86.65*2.4+8);
    assert.equal(boothSlot(center,center.x+sign*125,7,1280,720,246,63,false),undefined);
  }
  assert.equal(boothSlot({x:211,y:216},140,1.113,320,568,246,80,true,369),undefined);
});

test('hosted bubble paint and selection share the relocated bounds only during flat booth dialogue', () => {
  const scene = hostedPractice(readFileSync(new URL('../Willow-Creek-Moonrise.html',import.meta.url),'utf8'));
  const source = scene.slice(scene.indexOf('const boothSlot ='),scene.indexOf('var oi=-14'));
  const drawer = {hidden:false};
  const card = {hidden:false,getBoundingClientRect:()=>({top:369})};
  const p = {name:'Faye',alive:true,id:1,locationId:'club'};
  const state = {motion:{1:{pose:'lounge'}},followId:2,activeChat:{placeId:'club'}};
  const paint = [];
  let center={x:211,y:216};
  const draw = runInNewContext(source+';mv', {
    document:{getElementById:id=>id==='drawer'?drawer:card},
    nn:'club', fi:()=>true, Ga:()=>center, Rt:100,Tt:100,
    ln:()=>({speaking:true,text:'Two lines',mood:'happy'}), hn:()=>null,
    Bo:{happy:'Happy'}, fe:(x,min,max)=>Math.max(min,Math.min(max,x)),
    lS:()=>['Two','lines'], H:(_,x,y,width,height)=>paint.push({x,y,width,height})
  });
  const noop=()=>{};
  const ctx={save:noop,restore:noop,measureText:()=>({width:84}),beginPath:noop,
    moveTo:noop,lineTo:noop,fill:noop,fillText:noop};
  let width=320, height=568, scale=1.113;
  function frame(flat=true) {
    const [box]=draw(ctx,state,[{p,m:state.motion[1],x:154,z:250}],(x,y)=>({x,y}),width,height,scale,flat);
    assert.equal(box.p,p);
    assert.deepEqual({...box},{p,...paint.pop()});
    return box.y;
  }
  assert.ok(frame() < 216);
  drawer.hidden=true;
  card.hidden=true;
  assert.equal(frame(),297, "first frame before the card appears");
  card.hidden=false;
  assert.equal(frame(),297);
  assert.ok(frame(false) < 216);
  state.motion[1].pose='dance';
  assert.ok(frame() < 216);
  state.motion[1].pose='lounge';
  // The first Watch paint precedes the DOM update. It must choose the
  // same slot as the visible compact card, even with two lines of text.
  for (const [w,h,cx,cy,top,y] of [[360,640,239,243.48,441,333],[375,667,249,253.91,464,347]]) {
    width=w; height=h; scale=w*8/2300;
    center={x:cx,y:cy};
    card.hidden=true;
    assert.equal(frame(),y);
    card.hidden=false;
    card.getBoundingClientRect=()=>({top});
    assert.equal(frame(),y);
  }
});

test('landscape Follow keeps a two-line reply tappable beside the card on every frame', () => {
  const scene = hostedPractice(readFileSync(new URL('../Willow-Creek-Moonrise.html',import.meta.url),'utf8'));
  const renderer = scene.slice(scene.indexOf('const boothSlot ='),scene.indexOf('var oi=-14'));
  const camera = scene.slice(scene.indexOf('function frameBooth('),scene.indexOf('function G5(t)'));
  const guest = {id:1,alive:true,name:'Faye',locationId:'club'};
  const state = {motion:{1:{pose:'lounge'}},followId:1,activeChat:{placeId:'club'}};
  const noop = ()=>{};
  const ctx = {save:noop,restore:noop,measureText:()=>({width:84}),beginPath:noop,
    moveTo:noop,lineTo:noop,fill:noop,fillText:noop};
  for (const [w,h,scale,left,top] of [[568,320,1.6,287,196],[667,375,1.875,339,259],[844,390,1.95,496,274]]) {
    const card = {hidden:false,classList:{contains:key=>key==='booth'},
      getBoundingClientRect:()=>({left,top,bottom:h-8})};
    const element = id=>id.endsWith('drawer')?{hidden:true}:card;
    const Le = {x:0,y:0};
    const project = (x,y)=>({x:x*scale+Le.x,y:y*scale+Le.y});
    let painted;
    const {frameBooth,mv} = runInNewContext(camera+renderer+';({frameBooth,mv})',{
      document:{getElementById:element,querySelector:element},
      Le,He:w,ze:h,Ne:scale,se:state,ur:project,nn:'club',fi:()=>true,
      Ga:()=>({x:0,y:0}),Rt:100,Tt:100,
      ln:()=>({speaking:true,text:'Two lines',mood:'happy'}),hn:()=>null,
      Bo:{happy:'Happy'},fe:(x,min,max)=>Math.max(min,Math.min(max,x)),
      lS:()=>['Two','lines'],H:(_,x,y,width,height)=>{painted={x,y,width,height};}
    });
    for (let i=0;i<30;i++) {
      Le.x+=10; Le.y-=18;
      frameBooth();
      const [box]=mv(ctx,state,[{p:guest,m:state.motion[1],x:-51,z:30}],project,w,h,scale,true);
      assert.deepEqual({...box},{...painted,p:guest});
      assert.equal(box.height,63);
      assert.ok(box.x>=8 && box.x+box.width<=left-8 && box.y+box.height<=h-8);
      assert.ok(project(-51,36).y<=box.y-8);
      assert.ok(project(0,-84).y>=0);
    }
  }
});
