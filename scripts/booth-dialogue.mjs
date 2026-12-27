import { boothSlot, shortHeight } from '../src/booth-slot.js';
export { boothSlot };

// Patch only the hosted flat renderer. All positions pass through its existing
// collision check and shared paint/tap rectangle. Keep ordinary bubbles on
// close zoom, during travel, in the Journal or when another reaction takes over.
export function installBoothDialogue(replaceOnce, scene) {
  // Use the existing split-screen layout for short portrait booths too.
  // Keep the regular card for walkers, dancers, 3D and roomy screens.
  const compact = '@media(max-width:540px) and (max-height:570px) {';
  const end = '  .game-shell:has(#followCard:not([hidden])) #townNotice {display:none}';
  const rules = scene.split(compact)[1]?.split(end)[0];
  if (!rules || !rules.includes('#walkPace') || rules.includes('</style>'))
    throw new Error('Missing compact Moonrise Follow styles');
  replaceOnce(compact, `@media(max-width:540px) and (max-height:${shortHeight}px) {
    #followCard.booth {${rules.replaceAll('#followCard ', '& ').replace('#followCard.sign', '&.sign')}
    }
  }
  ` + compact);
  const cardUpdate = 'if(n.hidden=!u,u){let f=u.locationId===nn';
  replaceOnce(cardUpdate, `n.classList.toggle("booth", !!u && !$e && u.locationId===nn &&
    se.motion[u.id]?.pose==="lounge" && fi(se,u));
    ` + cardUpdate);

  const renderer = 'function mv(t,e,n,i,o,r,s,a){';
  replaceOnce(renderer, `const boothSlot = (${boothSlot});
    function boothDialogue(state, person, point, project, scale, w, h, width, height, sheet) {
      if (state.activeChat?.placeId !== nn || person.locationId !== nn ||
          state.motion[person.id]?.pose !== "lounge" || !fi(state, person) ||
          !document.getElementById("drawer").hidden) return;
      const club = Ga(nn);
      if (!club) return;
      const center = project(club.x * Rt / 100, club.y * Tt / 100);
      let top = h - 154;
      if (sheet) {
        const card = document.getElementById(state.followId ? "followCard" : "storyPopup");
        if (!card.hidden) top = card.getBoundingClientRect().top;
        // Watch moves the camera one frame before showing the card.
        // Match the booth grid until the real bounds exist.
        else if (state.followId) top = h - (w <= 540 && h <= ${shortHeight} ? 202 : 252);
      }
      return boothSlot(center, point.x, scale, w, h, width, height, sheet, top);
    }
    ` + renderer);
  const adjust = 'B<R&&(p||m)&&!x&&(B=Math.round(u.y+(a?36:24)*s+14))';
  const guard = 'if(' + adjust + ',B<R||B+U>D||l.some(';
  replaceOnce(guard, `${adjust};
    const slot = a && m?.speaking && !g && !x &&
      boothDialogue(e,h,u,i,s,o,r,w+S+11,U,A);
    if (slot) { V=slot.x; B=slot.y; G=w+S+11; }
    if ((!slot && (B<R || B+U>D)) || l.some(`);
  const tail = 't.moveTo(Z-6,he),t.lineTo(Z+6,he),t.lineTo(Z,he+(B<u.y?7:-7))';
  replaceOnce(tail, `slot?.side ? (
      Z=slot.side>0?V+G:V, he=B+fe(u.y+20*s-B,12,U-12),
      t.moveTo(Z,he-6), t.lineTo(Z,he+6), t.lineTo(Z+slot.side*8,he)
    ) : (${tail})`);
}
