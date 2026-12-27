import test from 'node:test';
import assert from 'node:assert/strict';
import { characterAppearance, characterBounds, drawCharacter, drawPortrait } from '../src/characters.js';
import { drawRoomActivity, drawRoomForeground } from '../src/scene-details.js';
import { drawClub, drawClubDecks, drawClubEntrance } from '../src/club-art.js';
import { booth, clubTarget, styles } from '../src/nightlife.js';

const person = { id: 'resident-stable-42', alive: true, job: {title:'Analyst I'} };
test('appearance survives a save round trip and changes in simulation needs', () => {
  const restored = JSON.parse(JSON.stringify({...person, energy:0, hunger:99, money:200, ageDays:25000}));
  assert.deepEqual(characterAppearance(restored), characterAppearance(person));
  const cast = Array.from({length:30}, (_,i) => characterAppearance({...person,id:'person-'+i}));
  assert.ok(new Set(cast.map(a=>a.skin)).size >= 5);
  assert.ok(new Set(cast.map(a=>a.hairstyle)).size === 5);
  assert.equal(characterAppearance({...person,job:{title:'Cook III'}}).role,'cook');
});
test('foot-anchored picking bounds cover heads, seated feet, children and sleepers', () => {
  const adult = characterBounds(person), seated = characterBounds(person,'typing');
  const child = characterBounds({...person,isChild:true});
  assert.ok(adult.top < -32 && adult.top > -40 && adult.bottom > 0);
  assert.ok(seated.top > adult.top && seated.bottom >= 6);
  assert.ok(child.top > adult.top && child.right < adult.right);
  assert.ok(characterBounds({...person,alive:false}).top > -10);
  assert.ok(characterBounds(person,'sleeping').top > -25);
});
function context(record) {
  let saves = 0;
  const ctx = new Proxy({}, {get:(_,name)=>{
    if(name === 'save') return ()=>saves++;
    if(name === 'restore') return ()=>saves--;
    return (...args)=>{
      for(const arg of args) if(typeof arg === 'number') assert.ok(Number.isFinite(arg), name+' received a nonfinite coordinate');
      record?.push([name,...args]);
      if(name === 'createLinearGradient' || name === 'createRadialGradient') return {addColorStop(){}};
    };
  }});
  return {ctx, balanced:()=>assert.equal(saves,0)};
}
test('classic club floor, DJ and dancing guests share a pausable clock and distinct movements', () => {
  function frame(time, danceSpot, hour = 20) {
    const geometry = [];
    const {ctx,balanced} = context(geometry);
    if (danceSpot == null) {
      drawClub(ctx,{hour, activitySeconds:time});
      drawClubDecks(ctx,{hour, activitySeconds:time});
    } else {
      const guest = {...person,danceSpot};
      drawCharacter(ctx,guest,0,0,{pose:clubTarget(guest).pose,time});
    }
    balanced();
    return JSON.stringify(geometry);
  }
  const shots = new Set();
  for (const spot of [null,booth,...styles.keys()]) {
    const initial = frame(.1,spot);
    assert.equal(frame(.1,spot),initial);
    assert.notEqual(frame(.35,spot),initial);
    shots.add(initial);
  }
  assert.equal(shots.size,styles.length+2);
  assert.equal(frame(.1,null,13),frame(.35,null,13));
});
test('the 2D guard checks passes only while open, and tablemates raise their drinks', () => {
  function draw(hour, time) {
    const geometry = [];
    const {ctx,balanced} = context(geometry);
    const guest = {...person, locationId:'moonrise', lineIndex:0, doorSeconds:time};
    drawClubEntrance(ctx,{hour,people:[guest],activitySeconds:time});
    balanced();
    return geometry;
  }
  assert.equal(draw(12,1).length,0);
  assert.deepEqual(draw(20,1),draw(20,1));
  assert.notDeepEqual(draw(20,1),draw(20,5.5));
  for (const pose of ['lounge','queue']) {
    const {ctx,balanced} = context();
    for (let time=0;time<12;time+=.25)
      drawCharacter(ctx,{...person,danceSpot:booth+2},0,0,{pose,time,facing:'west'});
    balanced();
  }
});
test('every character direction, uniform and activity renders with finite geometry and balanced transforms', () => {
  const {ctx,balanced} = context();
  for(const title of ['Analyst I','Cook I','Server I','Police Officer (Day)'])
    for(const facing of ['north','south','east','west'])
      for(const pose of ['idle','typing','studying','eating','sitting','sleeping','cooking','serving','waiting','reading','talking','frightened','surrender','threaten','aim','calling','cuffed','arrest','patrol'])
        for(const moving of [true,false]) {
          const p = {...person,job:{title}, serviceTask:pose==='serving'?'Serving lunch':'Cooking lunch',mealOrder:{stage:'served'}};
          drawCharacter(ctx,p,50,50,{facing,pose,moving,time:1.5,masked:pose==='threaten',weapon:pose==='threaten'?'knife':pose==='aim'?'pistol':null,firing:pose==='aim',flashlight:pose==='patrol'});
          balanced();
        }
  drawPortrait({getContext:()=>ctx}, person);
  balanced();
  const actors = [{person,atStation:true,x:0,y:42,pose:'typing',facing:'north'}];
  drawRoomActivity(ctx,{type:'office'},actors,1.5,13);
  drawRoomForeground(ctx,{type:'office'},actors);
  balanced();
});
