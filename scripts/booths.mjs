// Offsets in the club's local x/z plane. Opposite ends of each table
// leave the floor edge (59.5) and the sofa fronts (71.3) clear.
export const guests = [[-63, -20], [-68, 0], [69, 17], [63, 37]];

// Inlined in the standalone renderer, so keep this function self-contained.
export function tableGesture(seat, seconds, lineLength, chat, memory = {}, id = seat) {
  const inChat = chat?.elapsed != null;
  const turn = inChat ? chat.elapsed / lineLength : seconds / lineLength + (seat >= 2 ? .57 : 0);
  const line = Math.floor(turn);
  const speaking = chat?.speaking ?? (line % 2 === seat % 2);
  const lineStart = seconds - (turn - line) * lineLength;
  const fresh = memory.id !== id || seconds < memory.time || seconds - memory.time > 2 * lineLength;

  // Only remember the current motion at each of the four places. A new
  // occupant or a rewind must never inherit the previous guest's raised cup.
  if (fresh) {
    memory.id = id;
    memory.sipStart = -Infinity;
    memory.time = lineStart;
    memory.speaking = speaking;
    memory.weight = +speaking;
    memory.from = +speaking;
    memory.change = -Infinity;
  }
  // The cup follows a single trajectory, even if the dialogue clock changes.
  // Accept a new lift only as its cue passes, never halfway to the mouth.
  const cue = lineStart + .08 * lineLength;
  if (!speaking && (Math.floor(line / 2) + seat) % 3 !== 2 &&
      memory.time < cue && cue <= seconds && cue - memory.sipStart >= lineLength - 1e-6) {
    memory.sipStart = cue;
  }
  const phase = (seconds - memory.sipStart) / lineLength;
  const t = Math.max(0, Math.min(1, phase / .31, (.8 - phase) / .34));
  const sip = t * t * (3 - 2 * t);

  // Retire the outgoing gesture first. Stagger each guest's next accent
  // without delaying their line or advancing anything while paused.
  if (memory.speaking !== speaking) {
    memory.from = memory.weight;
    memory.change = seconds;
    memory.speaking = speaking;
  }
  const delay = speaking ? .08 + seat * .035 : 0;
  const u = Math.max(0, Math.min(1, (seconds - memory.change - delay) / (speaking ? .62 : .56)));
  memory.weight = memory.from + (+speaking - memory.from) * u * u * (3 - 2 * u);
  memory.time = seconds;
  return { speaking, sip, gesture: memory.weight };
}

// Blend the free wrist before elbow placement. The other hand and glass use
// the same lift parameter, so the glass stays attached through interruptions.
export function loungeArms(pose, time, weight, sip, side, paired) {
  const nod = Math.max(0, Math.sin(time * 3.19)) ** 3;
  const accent = Math.max(0, Math.sin(time * 5.4)) ** 3;
  const pulse = paired ? (nod + (accent - nod) * weight) * (1 - sip) : 0;
  pose.headPitch = -.14 * sip + (.21 - .12 * weight) * pulse;
  pose.nod = -.12 * pulse;
  pose.pitch += .055 * pulse;
  const rest = pose.arm;
  pose.arm = hand => {
    if (hand === -side) {
      const tilt = Math.max(0, Math.min(1, (sip - .56) / .44));
      return {
        x: 2.83 - 2.01 * sip, y: -2.98 + 4.24 * sip + .14 * pulse,
        z: 4.09 - 1.16 * sip + 2 * sip * (1 - sip), glass: tilt * tilt * (3 - 2 * tilt)
      };
    }
    const p = rest(hand);
    p.x += (3.32 + .96 * pulse - p.x) * weight;
    p.y += (-3.06 + 2.83 * pulse - p.y) * weight;
    p.z += (3.32 + 1.6 * pulse - p.z) * weight;
    return p;
  };
}

// The flat view projects the two guests almost directly above one another.
// Prefer a torso hit over the edge of a nearer guest's sprite.
export function boothHit(people, x, y) {
  let best = null, distance = 9;
  for (const guest of people) {
    if (guest.m.pose !== 'lounge' || guest.m.vehicle) continue;
    const d = Math.hypot(x - guest.x, (y - guest.z + 13) * .65);
    if (d < distance) {
      best = guest.p;
      distance = d;
    }
  }
  return best;
}

export function stageBooths(replaceOnce) {
  replaceOnce('Ja=[-1,1].flatMap(t=>[[t*64,17],[t*51,30]])', 'Ja=' + JSON.stringify(guests));
  replaceOnce('text:o.text,index:i,mood:n.mood', 'text:o.text,index:i,mood:n.mood,elapsed:(t.activitySeconds||0)-n.startedAt');
  replaceOnce('function bh(t,e,n){let i=t.danceSpot-Go,o=e/Ei+(i>=2?.57:0);n??=Math.floor(o)%2===i%2;let r=o%1,s=!n&&(Math.floor(o/2)+i)%3!==2,a=Math.max(0,Math.min(1,(r-.08)/.77)),l=s&&a>0&&a<1?Math.min(1,1.45*Math.sin(Math.PI*a)**2):0;return{speaking:n,sip:l}}',
    `const seatMotion=Array.from({length:4},()=>({}));
    ${tableGesture}
    function bh(t,e,n){const seat=t.danceSpot-Go;return tableGesture(seat,e,Ei,n,seatMotion[seat],t.id)}`);
  // Give the lounge its own continuous wrist targets instead of letting
  // ordinary conversation and mood gestures override them a second time.
  replaceOnce('ride:!!l,chat:V,mood:A,pose:v', 'ride:!!l,chat:v==="lounge"?null:V,mood:A,pose:v');
  replaceOnce('Q.pass):!x&&de?', 'Q.pass):v==="lounge"?void 0:!x&&de?');
  replaceOnce('{speaking:a,sip:l}=bh(n,e.activitySeconds||0,i?.speaking)',
    '{speaking:a,sip:l,gesture:weight}=bh(n,e.activitySeconds||0,i)');
  replaceOnce('let u=s?Math.max(0,Math.sin(o*(c?5.4:3.19)))**3*(1-l):0;t.headPitch=-.14*l+(c?.09:.21)*u,t.nod=-.12*u,t.pitch+=.055*u,t.speaking=c;let f=t.arm;t.arm=p=>{if(p===-d){let m=xa((l-.56)/.44);return{x:2.83-2.01*l,y:-2.98+4.24*l+.14*u,z:4.09-1.16*l+2*l*(1-l),glass:m}}return c?{x:3.32+.96*u,y:-3.06+2.83*u,z:3.32+1.6*u}:f(p)}}',
    `t.speaking=!!c&&l<.45;loungeArms(t,o,s?weight:0,l,d,s)}
    ${loungeArms}
    `);
  replaceOnce('{speaking:M,sip:_}=b?bh(e,l,o.chat?.speaking)', '{speaking:M,sip:_,gesture:blend}=b?bh(e,l,o.chat)');
  replaceOnce('Math.sin(l*(M?7:3))', '((1-blend)*Math.sin(l*3)+blend*Math.sin(l*7))');
  replaceOnce('M?[T*(7+re),R+1.4+re*1.8]:[T,D]', '[T*(1+(6+re)*blend),D+(R+1.4+re*1.8-D)*blend]');
  replaceOnce('if(M){K(t,T*2.38', 'if(M&&_<.45){K(t,T*2.38');
  replaceOnce('!ln(se,p.id)?.speaking', '!ln(se,p.id)');

  // Place the fallback artwork under the same guests as the 3D tables.
  replaceOnce('H(t,i-8,-16,16,45,4,"#8c564f",zn,.75);for(let o of[-6,18])H(t,i-6,o-8,12,16,3,',
    'H(t,i-4,-25,8,68,4,"#8c564f",zn,.75);for(let o of[-10,28])H(t,i-4,o-14,8,28,3,');
  replaceOnce('K(t,i-4*n,o+1,7,6,"#452d37"),K(t,i-4*n,o,7,6,zn),K(t,i-4*n,o,6.4,5.4,Zp),K(t,i-4*n,o,1.8,1.8,e?Zs:zn)',
    'K(t,i-8*n,o+1,6,6,"#452d37"),K(t,i-8*n,o,6,6,zn),K(t,i-8*n,o,5.5,5.5,Zp),K(t,i-8*n,o,1.8,1.8,e?Zs:zn)');

  replaceOnce('return[...se.people].filter(i=>se.motion[i.id]).sort((i,o)=>se.motion[o.id].y-se.motion[i.id].y)',
    `return (${boothHit})(Jr,t.x,t.y)||[...se.people].filter(i=>se.motion[i.id]).sort((i,o)=>se.motion[o.id].y-se.motion[i.id].y)`);

  // In the close camera, the middle palm used to cover the rear guest.
  replaceOnce('[[-48,42],[9,27],[54,19]]', '[[-48,42],[9,12],[54,14]]');

  // Limit the two animated lights without adding lights or shadow passes.
  replaceOnce('new Ur(v,0,81,2)', 'new Ur(v,0,40,2)');
  replaceOnce('12+25*Math.sin(.73*C+U)', '12+15*Math.sin(.73*C+U)');
  replaceOnce('o.halo(66*B,12.5,A,13,"#ff9e45")', 'o.halo(66*B,12.5,A,B*A>0?20:11,"#ffad54")');
}
