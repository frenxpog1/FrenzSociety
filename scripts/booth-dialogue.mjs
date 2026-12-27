// Embedded in Moonrise. Work in CSS pixels, using the same projected venue
// as the dance floor. Reserve two lines even on a short opening question.
export function boothSlot(center, speakerX, scale, w, h, width, height, sheet, cardTop) {
  const left = speakerX < center.x;
  const space = Math.max(63, height);
  if (sheet) {
    // Aim at the table, not the changing speaker. The brass floor ends at
    // +62.65 and the circular DJ light reaches -84 in venue coordinates.
    const table = center.x + (left ? -58 : 58) * scale;
    const x = Math.max(8, Math.min(w - width - 8, Math.round(table - width / 2)));
    const below = Math.ceil(center.y + 62.65 * scale) + 11;
    const above = Math.floor(center.y - 84 * scale) - 10 - space;
    if (width > w - 16) return;
    for (const y of [below, above]) {
      if (y >= 128 && y + space <= cardTop - 6) return {x, y, side:0};
    }
  } else {
    // Align the tail with the outside edge of the booth at shoulder height.
    const offset = Math.ceil(86.65 * scale) + 14;
    const x = Math.round(center.x) + (left ? -offset - width : offset);
    const y = Math.round(center.y - space / 2);
    const floor = x + width > w - 392 ? h - 210 : h - 98;
    if (x >= 8 && x + width <= w - 8 && y >= 160 && y + space <= floor)
      return {x, y, side:left ? 1 : -1};
  }
}

// Patch only the hosted flat renderer. All positions pass through its existing
// collision check and shared paint/tap rectangle. Keep ordinary bubbles on
// close zoom, during travel, in the Journal or when another reaction takes over.
export function installBoothDialogue(replaceOnce, scene) {
  // Use the existing split-screen layout for short portrait booths too.
  // Keep the regular card for walkers, 3D and roomy screens.
  const shortHeight = 740;
  const compact = '@media(max-width:540px) and (max-height:570px) {';
  const end = '  .game-shell:has(#followCard:not([hidden])) #townNotice {display:none}';
  const rules = scene.split(compact)[1]?.split(end)[0];
  if (!rules || !rules.includes('#walkPace') || rules.includes('</style>'))
    throw new Error('Missing compact Moonrise Follow styles');
  // Keep the pace toggle and the move button in one touch-height row.
  replaceOnce('>Walking pace · 0.3×</button>',
    ' aria-label="Walking pace · 0.3×"><span><span class="paceLabel">Walking pace · </span>0.3×</span></button>');
  replaceOnce(compact, `@media(max-width:540px) and (max-height:${shortHeight}px) {
    #followCard.booth {${rules.replaceAll('#followCard ', '& ').replace('#followCard.sign', '&.sign')}
    }
    #followCard.booth.sign {padding-block:1px}
    #followCard.booth :is(#followAction,#followFeeling) {line-height:1.2}
    #followCard.booth:has(#changeMove:not([hidden])) {
      & #followAction {grid-column:1/-1}
      & #walkPace {container:pace / inline-size}
      & #changeMove {min-height:44px}
    }
    @container pace (width < 13em) {
      .paceLabel {display:none}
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
