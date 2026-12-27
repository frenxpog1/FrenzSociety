import { handkerchief, mourningHands } from "./grief.js";
// Ceremony clothes keep each neighbor's build, face and hair. Clothing is a
// view of the occasion, never a permanent change to a job or a saved outfit.
import { detail, fold, uniformBelt } from "./anatomy.js";
import { toPixels } from "../layout.js";
import { buildings } from "../constants.js";
import { dressUp } from "./finery.js";

const silk="#fff5db", leaf="#396854", gold="#dfa34b";
export function occasion(p,appearance) {
  const wedding=p.status==="Getting Married", mourner=p.status==="Mourning";
  if (!(wedding || mourner || p.status==="Attending Wedding")) return null;
  const dress=!mourner && p.gender==="Female" && (wedding || !p.isChild);
  // Grooms and half of the men wear a barong over dark trousers.
  const barong=!mourner && p.gender!=="Female" && (wedding || appearance.seed%2===0);
  const cloth=mourner ? ["#313d49","#26313d","#4c4959"] : wedding ? [silk,dress?"#efdcb8":"#1a3444"] :
    ["#b46752","#2b6464","#486485","#925972","#a8783a","#6f7f4c"];
  const color=cloth[appearance.seed%cloth.length];
  const pina=wedding ? "#fbf4df" : ["#f3e7c8","#e6dcc4","#dfe3d6"][appearance.seed%3];
  return {...appearance,role:"resident",coat:null,shirt:wedding || barong?silk:mourner?"#a9b2b6":"#f5dcc2",
    shirtShade:barong?pina:wedding?cloth[1]:color,trousers:dress?wedding?silk:appearance.skin:"#232a33",
    jacket:true,dress,barong,gown:wedding?silk:color,wedding,mourner};
}

export function flowers(k,x,y,z,n,white=false) {
  for(let i=0;i<n;i++) {
    const theta=i*2.4, r=.29*Math.sqrt(i);
    const u=x+Math.sin(theta)*r, v=y+.32-r*.52, w=z+Math.cos(theta)*r;
    k.beam(x,y-1.51,z,u,v,w,.083,leaf);
    k.model(detail,u,v-.31,w,.41,.7,.27,leaf,theta,1.17);
    k.model(detail,u,v,w,.41,.38,.43,i%3 || white?silk:"#ec896b",theta);
    k.ball(u,v+.29,w,.15,.16,.16,gold);
  }
}
export function formalDetails(k,a,close,seated=false) {
  if (dressUp(k,a,close,seated)) return;
  if (a.dress) {
    // The skirt is fixed at the waistband. Narrow flutes break up the hem.
    k.cylinder(0,-3.94,0,1.92,3.38,8.74,silk,20);
    k.model(uniformBelt,0,.31,0,1.025,1,1.06,gold);
    if (close) for(let j=0;j<14;j++) {
      const t=j*Math.PI/7;
      k.beam(1.81*Math.cos(t),-.11,1.81*Math.sin(t),3.36*Math.cos(t),-8.16,3.36*Math.sin(t),.13,"#e9d6b2");
    }
  } else if (a.wedding) {
    for(const s of [-1,1]) k.model(fold,s*.286,5.87,1.272,.291,.3,.18,leaf,0,.03,s*1.52);
    k.model(detail,.06,5.87,1.39,.18,.16,.13,gold);
    flowers(k,1.39,4.87,1.32,2);
  } else if (a.mourner) {
    k.model(fold,1.2,4.9,1.39,.162,.58,.11,silk,.41,0,.31);
    k.model(fold,1.2,4.9,1.4,.162,.58,.11,silk,.41,0,-.31);
  }
}
export function ritualPose(k,a,h,t,grief,head,size) {
  if (grief) {
    const hands = mourningHands(a,h,head,grief,size);
    const cloth = grief.side > 0 ? hands.right : hands.left;
    const [x,y,z] = (grief.side > 0 ? hands.left : hands.right).at;
    handkerchief(k,cloth.at,grief);
    flowers(k,x,y+1.36,z,2 + a.seed % 3,true);
    return hands;
  }
  if(a.wedding) {
    const y=h-3.3+.097*Math.cos(2*t);
    if (a.dress) flowers(k,0,y+1.34,2.86,11);
    return {left:{at:[-.38,y,2.86]},right:{at:[.38,y-.29,2.69]}};
  }
  // Claps are offset across the seated guests.
  const pulse=Math.sin(5.85*t)**2, clap=.38+1.56*pulse;
  return {left:{at:[-clap,h-1.32,3.79]},right:{at:[clap,h-1.56,3.77]}};
}

// A garland of sampaguita hangs beneath the cross. The brass plate, wax
// remnants and red glass votives sit on the same slab where guests leave flowers.
function memorialOfferings(k,t) {
  k.box(0,.13,-4,7.55,.25,4,"#796252");
  k.box(0,.29,-4,7.12,.11,3.55,"#cfa05b");
  k.box(0,.36,-4,6.66,.06,3.16,"#625046");
  for (const s of [-1,1]) {
    for (const z of [-5.29,-2.73]) k.ball(3.04*s,.41,z,.12,.08,.12,gold);
    const x=s*4.82, z=s>0 ? -4.89 : -5.45;
    const flicker=.08*Math.sin(8*t+s)+.06*Math.sin(15*t-s);
    k.cylinder(x,1.04,z,.95,.84,2.08,"#8f312a");
    k.cylinder(x,2.14,z,.97,.97,.21,"#b74734");
    k.cylinder(x,2.23,z,.82,.82,.11,"#f1cc91");
    k.cylinder(x,2.42,z,.07,.06,.3,"#583a26",6);
    k.model(detail,x,2.94,z,.235,.57+flicker,.25,"#ffb451",0,0,flicker);
    k.model(detail,x+.04,2.78,z+.1,.17,.34,.19,"#fff2bc");
    k.halo(x,2.95,z,5+flicker*5,"#ff993a");
    flowers(k,s*1.43,1.51,-1.18,9,true);
    // An arch of waxy leaves at the feet of the stone cross.
    for(let i=0;i<=11;i++) {
      const a=(i+.24)*.127;
      const u=s*(4.02-.15*Math.sin(a))*Math.cos(a), v=8.56-4.29*Math.sin(a);
      k.model(detail,u,v,-7.15,.46,.69,.19,i%2?"#3c6247":"#547449",0,0,-s*(a+.52));
      k.model(detail,u,v,-6.91,.305,.32,.258,i%3 ? silk : "#eadac8");
      if(i%2===0)k.ball(u,v,-6.68,.093,.1,.07,"#e8ae57");
    }
  }
  k.model(fold,-.43,3.79,-6.89,.34,1.29,.135,"#393443",0,0,-.29);
  k.model(fold,.38,4.03,-6.9,.32,1.13,.14,"#4b4757",0,0,.34);
  k.model(detail,0,4.36,-6.76,.42,.39,.24,"#e9ddc0");
}

export function dressVenue(k,state,rooms,visible) {
  for(const event of state.gatherings || []) {
    if(event.kind==="memorial") {
      const grave=buildings.find(b=>b.id===event.placeId);
      if(!grave)continue;
      const p=toPixels(grave);
      if(!visible(p.x,p.y,90))continue;
      k.at(p.x-27,1.84,p.y-3);
      memorialOfferings(k,state.activitySeconds || 0);
    } else {
      const room=rooms.find(r=>r.b.id===event.placeId);
      if(!room?.open || !visible(room.x,room.z,115))continue;
      k.at(room.x,2,room.z);
      for(const s of [-1,1]) {
        k.cylinder(17*s,11.5,-26,.34,.34,23,gold,8);
        for(let i=0;i<8;i++) {
          const a=i*Math.PI/16,b=a+Math.PI/16;
          const arc=u=>[s*17*Math.cos(u),23+9*Math.sin(u),-26];
          k.beam(...arc(a),...arc(b),.78,leaf);
          if(i%2===0)flowers(k,...arc(a),7);
        }
        for(const z of [-7,17,41]) {
          k.cylinder(s*17,3,z,1.13,.95,6,gold,8);
          flowers(k,s*17,7.33,z,7);
        }
      }
    }
  }
}
