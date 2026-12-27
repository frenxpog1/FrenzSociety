// These helpers run inside the hosted Moonrise bundle. Its motion coordinates
// are percentages, so average the two positions before projecting to pixels.
export function boothPartner(state, guest, isGuest, arrived, partnerOf) {
  if (!guest || !isGuest(guest) || !arrived(state, guest)) return null;
  const other = partnerOf(guest, state.people);
  return other && arrived(state, other) ? state.motion[other.id] : null;
}

export function followAnchor(self, other, width, height) {
  const x = other ? (self.x + other.x) / 2 : self.x;
  const y = other ? (self.y + other.y) / 2 : self.y;
  return [x * width / 100, y * height / 100];
}

export function installBoothCamera(replaceOnce) {
  // Tf is shared by the Three camera, overlays and inverse hit testing.
  // Use the wide-view yaw on the left and clear the lamp post on the right.
  replaceOnce('function Tf(t){return nr+', `
    let boothView = null;
    ${boothPartner}
    ${followAnchor}
    function setBoothView(angle) {
      if (boothView === angle) return;
      // The pan offsets were projected at the previous angle.
      const center = hr(He/2, ze/2);
      boothView = angle;
      ro(center.x, center.y);
    }
    function boothTarget(guest) {
      const other = $e && boothPartner(se, guest, co, fi, os);
      setBoothView(other ? (guest.danceSpot >= Cg ? 11*wf : nr) : null);
      return other;
    }
    function Tf(t){return boothView ?? nr+`);
  // The street occlusion mask follows one resident, so it erased the table
  // whenever the rear guest was selected. The paired shot clears both faces.
  replaceOnce('he.focus.value.set(ve?.x??0,ve?.y??0,ve&&ie>2?1:0)',
    'he.focus.value.set(ve?.x??0,ve?.y??0,ve&&ie>2&&!boothView?1:0)');
  replaceOnce('Q,markerHover,L.cinematic]', 'Q,markerHover,L.cinematic,boothView]');
  replaceOnce('let i=se.motion[t];i&&(ro(i.x*Rt/100,i.y*Tt/100),Si())',
    'let i=se.motion[t];if(i){const other=boothTarget(se.people.find(p=>p.id===t));ro(...followAnchor(i,other,Rt,Tt)),Si()}');
  replaceOnce('function qn(){se&&', 'function qn(){setBoothView(null);se&&');
  replaceOnce('if($0=M5(!!o&&Rn(se.hour)),se.followId)',
    'const partnerMotion=boothTarget(i);if($0=M5(!!o&&Rn(se.hour)),se.followId)');
  replaceOnce('let a=Q0(s.x*Rt/100,s.y*Tt/100,10)',
    'let a=partnerMotion?Q0(...followAnchor(s,partnerMotion,Rt,Tt),10):Q0(s.x*Rt/100,s.y*Tt/100,10)');
}
