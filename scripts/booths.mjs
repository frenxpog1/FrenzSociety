// Offsets in the club's local x/z plane. Opposite ends of each table
// leave the floor edge (59.5) and the sofa fronts (71.3) clear.
export const guests = [[-63, -20], [-68, 0], [69, 17], [63, 37]];

// Inlined in the standalone renderer, so keep this function self-contained.
export function tableGesture(seat, seconds, lineLength, chat) {
  // Ambient pairs are out of phase. Once dialogue begins both guests
  // follow its clock, even when it starts halfway through a beat.
  const turn = chat?.elapsed != null
    ? chat.elapsed / lineLength
    : seconds / lineLength + (seat >= 2 ? .57 : 0);
  const speaking = chat?.speaking ?? (Math.floor(turn) % 2 === seat % 2);
  if (speaking || (Math.floor(turn / 2) + seat) % 3 === 2)
    return { speaking, sip: 0 };

  // Raise, briefly hold at the lips, then lower before the next reply.
  const phase = turn % 1;
  const t = Math.max(0, Math.min(1, (phase - .08) / .31, (.88 - phase) / .34));
  return { speaking, sip: t * t * (3 - 2 * t) };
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
    `function bh(t,e,n){return (${tableGesture})(t.danceSpot-Go,e,Ei,n)}`);
  replaceOnce('bh(n,e.activitySeconds||0,i?.speaking)', 'bh(n,e.activitySeconds||0,i)');
  replaceOnce('bh(e,l,o.chat?.speaking)', 'bh(e,l,o.chat)');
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
