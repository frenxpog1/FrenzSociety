import test from "node:test";
import assert from "node:assert/strict";
import { footballMotion, footballView, footballPitch, drawFootball, footballDuration } from "../src/diorama/football.js";
import { radius, strike, net, pass, trap, touches, takeoff, landing } from "../src/diorama/football-motion.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { MeshLambertMaterial } from "../src/vendor/three.module.min.js";
import * as form from "../src/diorama/anatomy.js";
import { frameFor, shots } from "../src/reel.js";
import { sites } from "../src/diorama/neighbors.js";

const separation = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
function kit(dynamic=true) {
  const paint=new MeshLambertMaterial();
  return makeKit({paint,glass:paint,shade:paint,lamp:paint,light:paint},dynamic);
}

test("the ball and the dribbler beat three separate challenges in order before the shot",()=>{
  const carrier=[], leather=[];
  let last=footballMotion(0);
  for(let i=1;i<=strike*120;i++){
    const m=footballMotion(i/120);
    assert.equal(m.defenders.length,3);
    assert.ok(separation(m.anka,m.ball)<7.1,"close control");
    for(const [n,marker] of m.defenders.entries()){
      if(last.anka.x<last.defenders[n].x && m.anka.x>=marker.x){
        carrier.push(n);
        assert.ok(separation(m.anka,marker)<11.5,"a contested lane");
        assert.equal(Math.sign(m.anka.z-marker.z),[1,-1,1][n]);
      }
      if(last.ball.x<last.defenders[n].x && m.ball.x>=marker.x)leather.push(n);
    }
    last=m;
  }
  assert.deepEqual(carrier,[0,1,2]);
  assert.deepEqual(leather,carrier);
  assert.ok(last.defenders.every(d=>d.x<last.anka.x-9));
});

test("a near-side dive, goal, net recoil, rebound and ground pass loop on the same clock",()=>{
  assert.deepEqual(footballMotion(0),footballMotion(footballDuration));
  assert.deepEqual(footballView(0),footballView(footballDuration));
  const launch=footballMotion(strike), hit=footballMotion(net);
  assert.ok(launch.keeper.set>.99 && launch.keeper.dive===0);
  assert.ok(hit.keeper.dive>.99 && hit.keeper.z>launch.keeper.z+4 && hit.ball.z>hit.keeper.z);
  assert.ok(hit.pull>3.9 && footballMotion(net+.17).pull<0);
  assert.ok(footballMotion(pass+.3).ball.x<footballMotion(pass).ball.x);
  assert.deepEqual(footballMotion(trap+.01).ball,footballMotion(0).ball);
  let prior=footballMotion(0), crossings=0;
  for(let i=1;i<=footballDuration*120;i++){
    const seconds=i/120, m=footballMotion(seconds);
    const {ball,anka,keeper}=m;
    const players=[anka,keeper,...m.defenders], prev=[prior.anka,prior.keeper,...prior.defenders];
    for(const [n,p] of players.entries()){
      assert.ok(separation(p,ball)>3.4);
      assert.ok(separation(p,prev[n])<(n===0?.32:.2));
      for(const q of players.slice(n+1))assert.ok(separation(p,q)>7,"player overlap at "+seconds);
    }
    assert.ok(separation(anka,keeper)>17);
    assert.ok(ball.y>=radius-1e-8 && ball.y<16.6 && Math.abs(ball.x)<=69.01);
    const airborne=seconds>strike && seconds<net+.01;
    assert.ok(separation(prior.ball,ball)<(airborne?.96:.4) && Math.abs(prior.ball.y-ball.y)<.45);
    if((prior.ball.x<60)!==(ball.x<60)){
      assert.ok(Math.abs(ball.z)<14.67 && ball.y<16.65,"clear of posts and bar");
      crossings++;
    }
    prior=m;
  }
  assert.equal(crossings,2);
});

test("football rebuild registers one landmark and preserves the parcel center",()=>{
  const field=kit(false);
  footballPitch(field,1560,316);
  const group=field.finish();
  assert.equal(group.userData.landmarks.length,1);
  const site=group.userData.landmarks[0];
  assert.equal(site.id,"showFootball");
  assert.equal(site.x,1560);
  assert.equal(site.z,316);
  assert.ok(site.w<=154 && site.d<=96);
  release(group);
});

test("stationary replay renders the same strike after a full dive and reset",()=>{
  const k=kit();
  function frame(t){
    k.start();
    drawFootball(k,0,0,t,8);
    const meshes=k.finish().children;
    return meshes.map(mesh=>mesh.instanceMatrix.array.slice(0,mesh.count*16));
  }
  const first=frame(strike);
  for(const t of [0,1.2,2.4,3.92,4.12,4.79,net,5.2,takeoff,6.6,landing,7.7,8.32,pass,11.9,trap,footballDuration-.05]) {
    const pose=frame(t);
    assert.ok(pose.every(matrix=>matrix.every(Number.isFinite)));
  }
  assert.deepEqual(frame(strike),first);
  release(k.group);
});

test("Ian calls twice during the run and Anka answers on landing, including after a seek",()=>{
  const scene=shots.find(s=>s.id==="football");
  let last=null;
  const cues=[];
  for(let i=0;i<scene.duration*60;i++) {
    const {line,time}=frameFor(scene,i/60);
    assert.deepEqual(line,footballMotion(time).line);
    if(line && line.text!==last) cues.push([line.speaker,line.text,time]);
    last=line?.text;
  }
  assert.deepEqual(cues.map(c=>c.slice(0,2)),[
    ["Ian","Bai, Messi!"],["Ian","Bai, Messi!"],["Anka","Siuuu!"]
  ]);
  assert.ok(cues[0][2]<cues[1][2] && cues[1][2]<strike);
  assert.ok(cues[2][2]>=landing && cues[2][2]<landing+.02);
  assert.equal(frameFor(scene,9.3).line,null);
  assert.equal(frameFor(scene,1.65).line.speaker,"Ian");
  assert.equal(frameFor(scene,2.8).line,null);
});

test("a jumping half-turn ends with both feet planted wide and hands down",()=>{
  const k=makeKit({},true);
  let hero,pose;
  for (const method of ["shade","beam","box","cylinder","ball"]) k[method]=()=>{};
  k.model=(shape,x,y,z,w,h)=>{
    if(shape===form.hips) {
      hero=pose.hip===undefined;
      if(hero) pose.hip=k.point(x,y,z);
    }
    if(hero && shape===form.shoe && h===1) pose.feet.push(k.point(x,y,z));
  };
  k.limb=(shape,from,to)=>{
    if(hero && shape===form.hand) pose.hands.push(k.point(...to));
  };
  const frame=t=>{
    pose={hands:[],feet:[]};
    drawFootball(k,0,0,t,8);
    return pose;
  };
  const start=frame(takeoff), apex=frame((takeoff+landing)/2), plant=frame(landing);
  assert.ok(Math.abs(footballMotion(takeoff).anka.yaw-footballMotion(landing).anka.yaw)>3);
  assert.ok(apex.hip.y>start.hip.y+4.8);
  assert.ok(apex.hands.every(p=>p.y>apex.hip.y+10));
  assert.ok(apex.feet.every(p=>p.y>start.feet[0].y+5));
  assert.ok(plant.feet[0].distanceTo(plant.feet[1])>7.4);
  assert.ok(frame(landing+.11).hip.y<plant.hip.y-1);
  for(let i=0;i<=75;i++) {
    const pose=frame(landing+i/60);
    pose.feet.forEach((p,j)=>assert.ok(p.distanceTo(plant.feet[j])<.001));
    if(i>6)assert.ok(pose.hands.every(p=>p.y<pose.hip.y+1.4));
  }
});

test("the actual boots meet the leather at each touch without sinking into the pitch",()=>{
  const k=makeKit({},true);
  for(const name of ["shade","beam","box","cylinder","limb","ball"]) k[name]=()=>{};
  let ball,player,side,gaps;
  k.model=(shape,x,y,z,w,h,d)=>{
    if(shape===form.hips){player++;side=0;}
    if(shape!==form.shoe || h!==1)return;
    const points=shape.attributes.position;
    let gap=Infinity;
    for(let j=0;j<points.count;j++){
      const v=k.point(x+w*points.getX(j),y+points.getY(j),z+d*points.getZ(j));
      assert.ok(v.y>=1.45-1e-6,"sole below the grass");
      gap=Math.min(gap,Math.hypot(v.x-ball.x,v.y-1.45-ball.y,v.z-ball.z)-radius);
    }
    gaps[2*player+side++]=gap;
  };
  function sample(t){
    ball=footballMotion(t).ball;
    player=-1;gaps=[];
    drawFootball(k,0,0,t,8);
    assert.equal(gaps.length,10);
    assert.ok(gaps.every(g=>g>=-1e-6),"boot through the ball at "+t);
    return gaps;
  }
  for(let i=0;i<=footballDuration*60;i++)sample(i/60);
  for(const {t} of touches.slice(1))assert.ok(sample(t)[1]<.06,"left instep at "+t);
  assert.ok(sample(pass)[2]<.06 && sample(trap)[1]<.06);
});

test("the tracking lens holds the dribbler, each contest and the full shot in frame",()=>{
  const scene=shots.find(s=>s.id==="football"),site=sites.showFootball;
  let last=-1;
  for(let i=0;i<=scene.duration*60;i++){
    const view=frameFor(scene,i/60), {time:t,distance,span,pitch,yaw}=view;
    assert.ok(t>last && (i===0 || t-last<.017));
    last=t;
    const m=footballMotion(t);
    const c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(pitch),S=Math.sin(pitch);
    function project(p,height) {
      const x=p.x+site.x-view.x,z=p.z+site.z-view.z,y=height+1.45-view.y;
      const depth=s*x+c*z;
      const scale=distance/(distance-C*depth-S*y)/span;
      return [(c*x-s*z)*scale,(C*y-S*depth)*scale];
    }
    const inFrame=([x,y])=>Math.abs(x)<.47 && Math.abs(y)<.278;
    assert.ok(inFrame(project(m.anka,9)));
    if(t<net+.3)assert.ok(inFrame(project(m.ball,m.ball.y)));
    if(t<strike)for(const d of m.defenders){
      if(Math.abs(m.anka.x-d.x)<9)assert.ok(inFrame(project(d,8)));
    }
    if(t>strike-.25 && t<net+.14){
      const a=project(m.anka,9),g=project(m.keeper,7);
      assert.ok(inFrame(g) && g[0]-a[0]>.14);
    }
    if(t>=net && t<8.9)assert.ok(inFrame(project(m.keeper,2)),"keeper recovery");
    if(t>6.4 && t<6.6)assert.ok(inFrame(project(m.anka,m.anka.jump+20.1)),"raised hands");
    if(t>landing && t<8.14)assert.ok(inFrame(project(m.anka,0)) && inFrame(project(m.anka,18.5)));
  }
  assert.ok(last>8.9);
});
