import test from 'node:test';
import assert from 'node:assert/strict';
import {isPatrolling,patrolBeam,patrolPoint,travelMode} from '../src/resident-behavior.js';
import {advanceMovement,worldDistance} from '../src/movement.js';
import {toPercent} from '../src/layout.js';
import {drawCharacter} from '../src/characters.js';
const cop={id:'night-cop',alive:true,status:'On Patrol',locationId:'town-square',job:{title:'Police Officer (Night)',starts:18,ends:6}};
test('only on-duty available police patrol and carry a beam at night',()=>{
 assert.equal(isPatrolling(cop,23),true);assert.equal(isPatrolling(cop,12),false);
 assert.equal(isPatrolling({...cop,jailHoursRemaining:1},23),false);
 assert.equal(patrolBeam(cop,{...toPercent(716,426),facing:'east'},{hour:12},[]),null);
 assert.equal(patrolBeam({...cop,status:'Sleeping'},{...toPercent(716,426),facing:'east'},{hour:23},[]),null);
});
test('patrol cones face the walking direction and terminate at walls',()=>{
 const m={...toPercent(716,426),facing:'east'};
 const beam=patrolBeam(cop,m,{hour:23,activitySeconds:0},[{id:'wall',type:'home',...toPercent(830,426)}]);
 assert.ok(beam.points.every(p=>p.x>=beam.origin.x));
 assert.ok(beam.points.every(p=>p.x<=762.001));
 assert.equal(patrolBeam(cop,{...toPercent(830,426),facing:'east'},{hour:23},[{type:'home',...toPercent(830,426)}]),null);
});
test('the moving flashlight lens projects onto the beam origin in every direction',()=>{
 for(const facing of ['north','south','east','west']) {
  const time=1.416, x=716, y=426;
  const beam=patrolBeam(cop,{...toPercent(x,y),facing},{hour:23,activitySeconds:time},[]);
  const stack=[];
  let t=[1,0,0,1,0,0], found=false;
  const ctx=new Proxy({
    save(){ stack.push([...t]); },
    restore(){ t=stack.pop(); },
    translate(x,y){ t[4]+=x*t[0]+y*t[2]; t[5]+=x*t[1]+y*t[3]; },
    scale(x,y){ t[0]*=x; t[1]*=x; t[2]*=y; t[3]*=y; },
    rotate(a){
      const c=Math.cos(a),s=Math.sin(a),[xx,yx,xy,yy,x,y]=t;
      t=[xx*c+xy*s,yx*c+yy*s,xy*c-xx*s,yy*c-yx*s,x,y];
    },
    ellipse(px,py) {
      const dx=px*t[0]+py*t[2]+t[4]-beam.origin.x;
      const dy=px*t[1]+py*t[3]+t[5]-beam.origin.y;
      if(Math.hypot(dx,dy)<1e-6)found=true;
    },
    createLinearGradient(){return {addColorStop(){}};},
  },{get:(o,k)=>o[k]??(()=>{})});
  drawCharacter(ctx,cop,x,y,{facing,time,moving:true,flashlight:beam});
  assert.ok(found, facing);
 }
});
test('police physically cover a sidewalk circuit and return to normal travel off duty',()=>{
 const m={...toPercent(716,426),locationId:'town-square',route:[],patrolIndex:1};
 const state={people:[{...cop}],motion:{'night-cop':m},hour:23,speed:1};
 const targets={'night-cop':{...toPercent(1100,700),pose:'idle',facing:'south'}};
 const start={...m};
 for(let i=0;i<250;i++)advanceMovement(state,targets,20);
 assert.ok(worldDistance(start,m)>200);assert.equal(m.mode,'patrol');
 state.people[0].status='Sleeping';state.hour=8;
 advanceMovement(state,targets,20);
 assert.equal(m.mode,'walk');assert.equal(m.patrolIndex,undefined);
 assert.equal(travelMode({status:'Running errands'}),'run');
});
