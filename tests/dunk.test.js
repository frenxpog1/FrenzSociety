import test from "node:test";
import assert from "node:assert/strict";
import { drawBasketball, dunkDuration, dunkLine, dunkMotion } from "../src/diorama/dunk.js";
import { leather, rim, slab } from "../src/diorama/court.js";
import { makeKit } from "../src/diorama/kit.js";
import * as form from "../src/diorama/anatomy.js";

const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const ironGap = p => Math.hypot(Math.hypot(p.x-rim.x,p.z-rim.z)-rim.radius,p.y-rim.height)
  - .204 - p.radius; // subtract the thickness of the torus as well as the moving part

// Reuse the game's transform stack. Sample the actual draw calls instead of
// reconstructing the arm, hip, fall or dribble from the animation equations.
function courtProbe() {
  const k=makeKit({},true);
  for(const key of ["shade","beam","box","cylinder"]) k[key]=()=>{};
  let players, actor, ball;
  function sphere(x,y,z,radius,part) {
    const v=k.point(x,y,z);
    return {x:v.x,y:v.y-slab,z:v.z,radius,part};
  }
  function add(x,y,z,r,part) {
    actor.push(sphere(x,y,z,r,part));
  }
  k.model=(shape,x,y,z,w,h,d)=>{
    if(shape===leather) ball=sphere(x,y,z,w,"ball");
    if(shape===form.hips) {
      actor=[];
      players.push(actor);
      add(x,y,z,1.31,"hip");
    }
    if(shape===form.faceMesh) add(x,y,z,1.34,"head");
    if(shape===form.torso || shape.name?.startsWith("Banwa singlet")) {
      for(let i=1;i<=5;i++) add(x,y+i,z,1.45,"torso");
    }
    if(shape===form.shoe && h===1) {
      (actor.shoes??=[]).push(sphere(x,y,z,0,"sole"));
      for(const dz of [0,1]) add(x,y+.42,z+dz,.58,"shoe");
    }
    // Check actual vertices for floor contact. Round collision proxies would
    // incorrectly bury the toe of a planted shoe and the defender's back.
    if(shape===form.torso || shape.name?.startsWith("Banwa singlet") || shape===form.shoe || shape===form.faceMesh || shape===form.hips) {
      const attr=shape.attributes.position;
      let bottom=Infinity;
      for(let i=0;i<attr.count;i++) {
        const v=k.point(x+w*attr.getX(i),y+h*attr.getY(i),z+d*attr.getZ(i));
        bottom=Math.min(bottom,v.y-slab);
      }
      if(shape===form.shoe) actor.sole=Math.min(actor.sole??Infinity,bottom);
      else actor.floor=Math.min(actor.floor??Infinity,bottom);
    }
  };
  k.ball=(x,y,z)=>add(x,y,z,.5,"hand");
  k.limb=(shape,a,b)=>{
    if (shape===form.hand) {
      const grip=a.map((v,i)=>v+.64*(b[i]-v));
      add(...grip,.5,"hand");
      return;
    }
    const radius=shape===form.thigh ? .9 : .53;
    for(let i=0;i<=4;i++) {
      const [x,y,z]=a.map((v,j)=>v+(b[j]-v)*i/4);
      add(x,y,z,radius,shape.name);
    }
  };
  return seconds=>{
    players=[];
    ball=undefined;
    drawBasketball(k,0,0,seconds,8);
    assert.equal(players.length,5); // two players, then three spectators
    assert.ok(ball);
    const [defender,shooter]=players;
    return {defender,shooter,ball};
  };
}

test("the dribble, contest, fall and recovery keep both rigs clear of each other, the rim and the floor",()=>{
  const frame=courtProbe();
  let closest=Infinity,grounded=Infinity;
  for(let i=0;i<=60*dunkDuration;i++){
    const t=i/60;
    const {defender,shooter,ball}=frame(t);
    assert.ok(ball.y>=ball.radius-1e-6, "ball below slab at "+t);
    assert.ok(ironGap(ball)>0,"ball intersected rim at "+t);
    for(const player of [defender,shooter]) {
      assert.ok(player.floor>=0,"body below slab at "+t);
      // A rolling rubber sole may compress by up to 0.08 units (~7 mm).
      assert.ok(player.sole>=-.08,"shoe below slab at "+t);
      for(const p of player) {
        assert.ok(ironGap(p)>0,p.part+" intersected rim at "+t);
        // A grip intentionally brings the fingertips and end of the wrist
        // into contact. The legs must clear the ball even on the crossover.
        if(player===shooter && (p.part==="hand" || p.part===form.wrist.name)) continue;
        assert.ok(distance(p,ball)>=p.radius+ball.radius,p.part+" inside ball at "+t);
      }
    }
    if(t>=4.2 && t<5) grounded=Math.min(grounded,defender.floor);
    for(const a of defender) for(const b of shooter) {
      const r=a.radius+b.radius;
      if(Math.abs(a.x-b.x)>r+2) continue;
      const gap=distance(a,b)-r;
      if(gap<0) assert.fail(a.part+" overlaps "+b.part+" at "+t);
      closest=Math.min(closest,gap);
    }
  }
  assert.ok(closest<3,"the defender never contests the drive");
  assert.ok(grounded<.15,"the defender's back never reaches the court");
});

test("a controlled crossover leads to a dunk through the hoop, then a pickup by the opposite hand",()=>{
  const frame=courtProbe();
  const handGap=(t,side)=>{
    const {ball,shooter}=frame(t);
    const hands=shooter.filter(p=>p.part==="hand");
    assert.equal(hands.length,2);
    return distance(hands[side],ball);
  };
  assert.ok(handGap(2,0)<2.05);
  assert.ok(dunkMotion(2.25).ball[1]<1.41);
  let x=dunkMotion(2).ball[0];
  for(let i=241;i<=300;i++) {
    const next=dunkMotion(i/120).ball[0];
    assert.ok(next>x,"the ball reversed in mid-air during the crossover");
    x=next;
  }
  for(let i=270;i<=299;i++) {
    for(const side of [0,1]){
      const gap=handGap(i/100,side);
      assert.ok(gap>=1.7 && gap<2,"lost the two-hand gather at "+i/100);
    }
  }
  for(let i=292;i<=357;i++){
    const gap=handGap(i/100,1);
    assert.ok(gap>=1.6 && gap<2.06,"lost grip during takeoff at "+i/100);
  }
  const release=frame(3.57).ball, through=frame(3.65).ball;
  assert.ok(release.y>rim.height+release.radius && through.y<rim.height);
  assert.ok(Math.hypot(through.x-rim.x,through.z-rim.z)<.25);
  assert.ok(handGap(3.68,1)>4);
  for(let i=756;i<=800;i++) assert.ok(handGap(i/100,0)<2.05,"floating pickup at "+i/100);
  assert.ok(frame(8).ball.y>9);
});

test("the outside plant holds through the crossover and both sets of feet stay continuous",()=>{
  const frame=courtProbe();
  const plant=frame(2.21).shooter.shoes[0];
  assert.ok(Math.abs(plant.y)<.05);
  for(let i=214;i<=228;i++)assert.ok(distance(frame(i/100).shooter.shoes[0],plant)<1e-5);
  let last=frame(0);
  for(let i=1;i<=dunkDuration*120;i++){
    const next=frame(i/120);
    for(const role of ["defender","shooter"])for(const side of [0,1]){
      const step=distance(next[role].shoes[side],last[role].shoes[side]);
      assert.ok(step<.82,role+" foot jumped at "+i/120);
    }
    last=next;
  }
});

test("Kiko starts the banter after Jun falls, Jun answers as he gets up, then both reset",()=>{
  assert.equal(dunkLine(3.57),null);
  assert.ok(dunkMotion(4.3).defender.fall>.95);
  assert.equal(dunkLine(5).speaker,"Kiko");
  assert.ok(dunkMotion(5).shooter.talk>0 && dunkMotion(5).defender.sit>.95);
  assert.equal(dunkLine(6.75),null);
  assert.equal(dunkLine(7.25).speaker,"Jun");
  assert.ok(dunkMotion(7.25).defender.talk>0);
  assert.equal(dunkLine(8.5),null);
  const {defender}=dunkMotion(9);
  assert.ok(defender.hip>8 && defender.fall===0 && defender.sit===0);
  assert.deepEqual(dunkMotion(dunkDuration),dunkMotion(0));
});
