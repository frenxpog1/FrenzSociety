import { boothSlot, shortHeight } from '../src/booth-slot.js';
export { boothSlot };

// Patch only the hosted flat renderer. All positions pass through its existing
// collision check and shared paint/tap rectangle. Keep ordinary bubbles on
// close zoom, during travel, in the Journal or when another reaction takes over.
export function installBoothDialogue(replaceOnce, scene) {
  // The same compact controls leave the lower left open in landscape.
  const compact = '@media(max-width:540px) and (max-height:570px) {';
  const end = '  .game-shell:has(#followCard:not([hidden])) #townNotice {display:none}';
  const rules = scene.split(compact)[1]?.split(end)[0];
  if (!rules || !rules.includes('#walkPace') || rules.includes('</style>'))
    throw new Error('Missing compact Moonrise Follow styles');
  // Keep the pace toggle and the move button in one touch-height row.
  replaceOnce('>Walking pace · 0.3×</button>',
    ' aria-label="Walking pace · 0.3×"><span><span class="paceLabel">Walking pace · </span>0.3×</span></button>');
  replaceOnce(compact, `@media(max-width:540px) and (max-height:${shortHeight}px),
    (min-width:541px) and (max-height:540px) {
    #followCard.booth {${rules.replaceAll('#followCard ', '& ').replace('#followCard.sign', '&.sign')}
    }
    #followCard.booth.sign {padding-block:1px}
    #followCard.booth :is(#followAction,#followFeeling) {line-height:1.2}
    #followCard.booth #walkPace {container:pace / inline-size}
    #followCard.booth.sign:has(#changeMove[hidden]) {
      grid-template-columns:fit-content(60%) minmax(0,1fr)
    }
    #followCard.booth:has(#changeMove:not([hidden])) {
      & #followAction {grid-column:1/-1}
      & #changeMove {min-height:44px}
    }
    @container pace (width < 13em) {
      .paceLabel {display:none}
    }
  }
  /* Leave the DJ's headphone hand clear of the clock. The speed menu
     is wider than this station, so open it from the dial's edge. */
  @media(min-width:541px) and (max-width:650px) and (max-height:540px) {
    .game-shell:has(#followCard.booth:not([hidden])) .station {
      & h1 {position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
      & .timepiece {padding-inline:3px 4px}
      & .clock {flex-direction:column;gap:1px;margin-top:0;min-width:48px}
      & .clock svg {display:none!important}
      & #dayLabel {letter-spacing:.04em;max-width:55px;overflow:hidden;text-overflow:ellipsis}
      & .time-jump>summary {padding-inline:2px}
      & .jump-menu {left:-1px;right:auto}
    }
  }
  ` + compact);
  // The frame loop normally refreshes Follow after painting. Reuse its
  // renderer on selection so the first pan measures the incoming resident.
  const card = scene.match(/let n=document\.querySelector\("#followCard"\);[^]*?(?=gc\.refreshStories\?\.\(t\);)/);
  if (!card) throw new Error('Expected the Moonrise Follow renderer');
  replaceOnce(card[0], 'refreshFollowCard();');
  replaceOnce('function ww(t,e){', `function refreshFollowCard(){${card[0]}}
    function ww(t,e){`);
  const cardUpdate = 'if(n.hidden=!u,u){let f=u.locationId===nn';
  replaceOnce(cardUpdate, `n.classList.toggle("booth", !!u && !$e && u.locationId===nn &&
    (se.motion[u.id]?.pose==="lounge" || se.motion[u.id]?.pose==="dance") && fi(se,u));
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
      // Short landscape hides the navigation rail while following. Use
      // the opposite corner from Follow, leaving room for a second line.
      if (state.followId && !sheet && h <= 540 && scale <= 2.4) {
        const card = document.getElementById("followCard");
        if (!card.hidden && card.classList.contains("booth")) {
          const {left, bottom} = card.getBoundingClientRect();
          const rightmost = Math.floor(left - width - 8);
          const y = Math.floor(bottom - Math.max(63,height));
          if (rightmost >= 8 && y >= center.y + 36*scale + 8)
            return {x:fe(Math.round(center.x - 58*scale - width/2),8,rightmost),y,side:0};
        }
      }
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
