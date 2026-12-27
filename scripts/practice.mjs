// Moonrise is a self-contained practice build. Keep its offline copy portable.
// Fail on bundle drift instead of shipping partial instructions about saves.
import { createDanceTransition } from './dance-transition.mjs';
import { createLoungeGesture } from './lounge-gesture.mjs';
import { journalFrame } from './journal-frame.mjs';
import { installBoothDialogue } from './booth-dialogue.mjs';
import { installWatch } from './watch.mjs';
import { createJournal } from '../src/journal.js';

export function hostedPractice(scene) {
  function replaceOnce(marker, replacement) {
    if (scene.split(marker).length !== 2) throw new Error('Expected one Moonrise marker: ' + marker);
    scene = scene.replace(marker, () => replacement);
  }
  const map = '<div class="map-index">';
  replaceOnce(map, map + '<a href="town.html" style="display:inline-block;padding:8px 0;color:var(--brass)">Open my town</a>');
  replaceOnce('</head>', `<style>
    #practiceToggle {
      position:absolute;left:var(--left);top:var(--top);z-index:9;
      width:var(--dial);height:var(--dial);padding:0;border:0;
      background:none;align-items:end;
    }
    #practiceToggle span {
      color:#261c11;background:linear-gradient(#ffe1ac,#d9ac6b);
      border:1px solid #593d21;border-radius:3px;padding:1px 5px;
      flex:none;white-space:nowrap;font:700 12px/1.3 var(--sans);box-shadow:0 2px 3px #0009;
      transform:translateY(4px)
    }
    #practiceToggle:is(:hover,:focus-visible) span {background:#ffebc7}
    #practiceVisit {
      position:absolute;left:var(--left);top:var(--below);z-index:6;
      width:min(340px,100% - var(--left) - var(--right));
      padding:13px 16px 9px;background:var(--enamel);color:var(--ivory);
      border:1px solid #d5b67b;border-radius:8px;box-shadow:var(--mount)
    }
    #practiceVisit h2 {font:500 22px/1.2 var(--serif);color:var(--hud-brass)}
    #practiceVisit p {color:inherit;font-size:14px;margin:4px 0 9px}
    #practiceVisit div {display:flex;gap:10px;align-items:center;border-top:1px solid var(--hud-line);padding-top:8px}
    #practiceVisit a {
      display:grid;place-items:center;flex:1;min-height:44px;background:var(--hud-brass);
      color:var(--hud-ink);border-radius:4px;font-weight:650;text-decoration:none
    }
    #practiceVisit a:is(:hover,:focus-visible) {background:#ffe6b8}
    #practiceVisit button {border:0;background:transparent;padding-inline:6px}
    #practiceVisit button:hover {color:var(--hud-brass)}
    .game-shell:has(#practiceVisit:not([hidden])) :is(#placeFocus,#returnView) {visibility:hidden}
  </style></head>`);
  const header = '<header class="station sign"';
  replaceOnce(header, `<button id="practiceToggle" aria-expanded="true" aria-controls="practiceVisit">
        <span>Practice</span>
      </button>
      <aside id="practiceVisit" aria-labelledby="practiceTitle">
        <h2 id="practiceTitle">Practice · Autosave off</h2>
        <p>Reloading resets this visit. Your saved town stays untouched.</p>
        <div><a href="town.html">Open my town</a><button id="stayHere">Stay here</button></div>
      </aside>
      ` + header);
  replaceOnce('</body>', `<script>
    (() => {
      const toggle = document.querySelector('#practiceToggle');
      const visit = document.querySelector('#practiceVisit');
      function showVisit(open) {
        visit.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
      }
      // Confirm before the original importer reads or replaces the running town.
      document.querySelector('#saveFile').addEventListener('change', event => {
        const input = event.target;
        if (input.files.length && !confirm('Replace this practice session with a temporary copy? Autosave is off. Your saved town will not change.')) {
          input.value = '';
          event.stopImmediatePropagation();
        }
      }, true);
      toggle.onclick = () => showVisit(visit.hidden);
      document.querySelector('#stayHere').onclick = () => {
        showVisit(false);
        toggle.focus({preventScroll:true});
      };
      function outside(event) {
        if (!visit.hidden && !visit.contains(event.target) && !toggle.contains(event.target)) showVisit(false);
      }
      document.addEventListener('pointerdown', outside, true);
      document.addEventListener('focusin', outside);
      document.addEventListener('keydown', event => {
        if (visit.hidden || ['Tab','Shift','Control','Meta','Alt'].includes(event.key)) return;
        if (event.key === 'Escape') {
          showVisit(false);
          toggle.focus({preventScroll:true});
          event.stopPropagation();
        } else outside(event);
      }, true);
    })();
  </script></body>`);

  replaceOnce('>Download save</button', '>Download practice copy</button');
  replaceOnce('Willow-Creek-Day-', 'Moonrise-Practice-Day-');
  replaceOnce('>Load save</button>', '>Open temporary copy</button>');
  replaceOnce('Reloading starts another town. Download a save to keep this one.',
    'Opening a copy replaces this practice session. Download a copy to keep your changes. Reopen Moonrise copies here. The regular town cannot load the club.');
  replaceOnce('Town save downloaded. Use Load save to restore it.', 'Practice copy downloaded. Reopen it here at Moonrise.');
  replaceOnce('Town loaded. Time is paused.', 'Temporary copy opened. Time is paused. Autosave is off.');
  // Share the turn clock and transcript renderer with the regular town.
  const chats = scene.match(/function bx\(t,e\)\{if\(e\.conversationList[\s\S]*?(?=function vx\()/);
  if (!chats) throw new Error('Expected the Moonrise Chats renderer');
  replaceOnce(chats[0], `const liveJournal=(${createJournal})(Ei);
    function bx(t,e){liveJournal.chats(t,e.conversationList)}`);
  replaceOnce('for(let P of J.lines){let $=wi(I,"p");wi($,"strong",P.speaker),wi($,"span",P.text)}',
    'liveJournal.exchange(t,J,I,te.firstElementChild);');
  replaceOnce('function de(J){let pe=u.update();', 'function de(J){liveJournal.update(t);let pe=u.update();');
  installWatch(replaceOnce);
  installBoothDialogue(replaceOnce, scene);

  // Use the same beat and seed as the bundled choreography in both views.
  const blend = scene.match(/function Ah\(t,e,n,i\)\{[^]*?(?=function \$g\(t,e,n\))/);
  if (!blend) throw new Error('Expected the Moonrise dance blend');
  replaceOnce(blend[0], `const Ah=(${createDanceTransition})($g,gr);`);
  replaceOnce('return{angle:c,lean:d,compression:h,twist:u', 'return{phase:i,angle:c,lean:d,compression:h,twist:u');
  replaceOnce('e.danceChange=Number.isFinite(n)?{from:i,at:n}:null',
    'e.danceChange=Number.isFinite(n)?Ah.begin(i,(i+1)%Za.length,n,m4(t.id),e.danceChange):null');

  // Change only the far arm. The near wrist still anchors the sip and glass.
  const resident = 'function Fh(t,e,n,i,o={}){';
  replaceOnce(resident, `const loungeGesture=(${createLoungeGesture})();
    ` + resident);
  replaceOnce('let re=Math.sin(l*5+S.seed%11);ee=[M?[T*(7+re),R+1.4+re*1.8]:[T,D],[T*(6.8-1.34*_),R+5.8-6.5*_]],te=[[T*1.5,R+7],[T*(3.2+1.1*_),R+7.4-1.9*_]]',
    `loungeGesture(e,M,l,T,R,S.seed,ee[0],te[0]);
     ee[1]=[T*(6.8-1.34*_),R+5.8-6.5*_];
     te[1]=[T*(3.2+1.1*_),R+7.4-1.9*_]`);

  // The Follow card already gives the activity. Guard both selection and
  // hover before the card refresh, including the first frame after switching.
  const activityTag = '(S||p.id===Wa)&&!ln(se,p.id)?.speaking&&!hn(se,p.id)';
  replaceOnce(activityTag, 'p.id!==se.followId&&' + activityTag);

  // Flat Moonrise only. Compose after camera travel and before drawing the
  // world and bubbles. Bookmarks must store the view before the sheet opened.
  const bookmark = 'function rp(){ja||!tt';
  replaceOnce(bookmark, `const clubFrame=(${journalFrame})(Le,document.querySelector("#drawer"));
    function rp(){clubFrame.restore();ja||!tt`);
  // The profile keeps the last inspected resident. A camera bookmark instead
  // remembers the floor as it looked before the first Follow, even if unmarked.
  // undefined means ordinary selection, null is a deliberately empty floor.
  replaceOnce('var ja=null;', `var ja=null;
    let restoredMarker;
    function floorMarker() {
      return restoredMarker === undefined ? se.selectedId : restoredMarker;
    }`);
  replaceOnce('Zn(),N.selectedId=t,e.alive?', 'Zn(),!$e&&e.alive&&!ja&&rp(),N.selectedId=t,e.alive?');
  replaceOnce('ja={...Xa(),focusedBuilding:Cn', 'ja={...Xa(),marker:floorMarker(),focusedBuilding:Cn');
  replaceOnce('rp(),se.followId=t', 'rp(),restoredMarker=undefined,se.followId=t');
  replaceOnce('ro(t.x,t.y),ja=null', 'ro(t.x,t.y),!$e&&(restoredMarker=t.marker),ja=null');
  replaceOnce('function Lo(){if(ja=null', 'function Lo(){restoredMarker=undefined;if(ja=null');
  replaceOnce('let S=p.id===se.selectedId,w=ye.find', 'let S=p.id===floorMarker(),w=ye.find');

  // Follow starts with an immediate pan, then tracks the same target every
  // frame. Limit that target, not the camera itself, so drag and Back stay free.
  const follow = 'function ah(t){';
  replaceOnce(follow, `function boothFollowX(motion, person) {
      const x = motion.x * Rt / 100;
      if ($e || He > 700 || (He > 540 && ze <= 540) || motion.pose !== 'lounge' ||
          person?.locationId !== nn || !fi(se, person) || !(Ne > 0)) return x;
      // The 172-unit floor has a 1.3-unit brass stroke. Keep twelve CSS
      // pixels clear at each edge whenever the current zoom allows it.
      const spare = He / 2 - 12 - Math.ceil(86.65 * Ne);
      if (spare < 0) return x;
      const club = Ga(nn);
      if (!club) return x;
      const center = club.x * Rt / 100;
      return fe(x, center - spare / Ne, center + spare / Ne);
    }
    function boothLift(motion, person, fallback) {
      if ($e || se.cinematic || He > 540 || person?.locationId !== nn ||
          (motion.pose !== "lounge" && motion.pose !== "dance") || !fi(se,person)) return fallback;
      const lift = Math.min(65,ze*.1);
      if (se.activeChat?.placeId !== nn || Ne > 1.45 || !document.querySelector("#drawer").hidden)
        return lift;
      const club = Ga(nn);
      const card = document.querySelector("#followCard");
      if (!club || card.hidden) return lift;
      // Reserve the same two lines and margins as boothSlot, including
      // the rounding of the brass edge. Leave the DJ below the top row.
      const y = ze/2 + (club.y-motion.y)*Tt/100*Ne;
      const low = 112 + 84*Ne;
      const high = Math.floor(card.getBoundingClientRect().top - 6 - 63 - 11) - 62.65*Ne - .01;
      return high >= low ? y - fe(y-lift, low, high) : lift;
    }
    ` + follow);
  // Rotation can report several landscape sizes before portrait returns.
  // Keep the default fit through intermediate resizes, but preserve manual zoom.
  const observe = 'new ResizeObserver(()=>qa(!0))';
  replaceOnce(observe, `new ResizeObserver(()=>{
      const wide=He>540 && ze<=540;
      const standard=Math.abs(Ne-Math.min(He<600?1.45:2.4,On()*8))<.001;
      qa(true);
      const nowWide=He>540 && ze<=540;
      if ((!wide && !nowWide) || $e || !se?.followId || se.cinematic ||
          se.activeChat?.placeId!==nn || !document.querySelector("#drawer").hidden) return;
      const motion=se.motion[se.followId];
      if (motion?.pose!=="lounge" && motion?.pose!=="dance") return;
      if (standard) {
        const fit=fe((He<600?1.45:2.4)/On(),1,8);
        if (Math.abs(Le.zoom-fit)>.001) {
          Le.zoom=fit;
          qa();
        }
      }
      if (wide!==nowWide) panToGuest(motion,se.followId);
    })`);
  replaceOnce('i&&(ro(i.x*Rt/100,i.y*Tt/100),Si())',
    'if(i) panToGuest(i,t)');
  replaceOnce(follow, `function panToGuest(i,t){
      const person=En(se.people,t);
      if (!$e && (He<=540 || ze<=540) && person?.locationId===nn && se.activeChat?.placeId===nn)
        refreshFollowCard();
      const lift=boothLift(i,person,0);
      ro(boothFollowX(i,person),i.y*Tt/100);
      Le.y-=lift;
      Si()
    }
    ` + follow);
  replaceOnce('let a=Q0(s.x*Rt/100,s.y*Tt/100,10),l=document.querySelector("#drawer")',
    'let a=Q0(boothFollowX(s,r),s.y*Tt/100,10),l=document.querySelector("#drawer")');

  replaceOnce('!se.cinematic&&c?Math.min(65,ze*.1):0',
    '!se.cinematic&&c?boothLift(s,r,Math.min(65,ze*.1)):0');

  // Rotation changes the canvas scale immediately. Compose the two seats
  // before projecting the residents so the speaker survives viewport culling.
  const flat = 'function G5(t){';
  replaceOnce(flat, `function frameBooth() {
      if (He <= 540 || ze > 540 || Ne > 2.4 || !se.followId || se.cinematic ||
          se.activeChat?.placeId !== nn || !document.querySelector("#drawer").hidden) return;
      const card = document.querySelector("#followCard");
      if (card.hidden || !card.classList.contains("booth")) return;
      const club = Ga(nn);
      if (!club) return;
      const center = ur(club.x*Rt/100,club.y*Tt/100);
      const bounds = card.getBoundingClientRect();
      // Reserve the DJ halo above and both guests' feet below. A single
      // composition keeps the conversation still when the speaker changes.
      const y = Math.max(84*Ne + 4, Math.min(ze/2 - 12, bounds.top - 37*Ne));
      Le.x += He/2 - center.x;
      Le.y += y - center.y;
    }
    ` + flat + 'frameBooth();');
  const resize = 'function qa(t=!1){if(!tt)return;';
  replaceOnce(resize, resize + 'clubFrame.resize();');
  replaceOnce('Le.y=fe(Le.y,-e,e)', 'Le.y=fe(Le.y,clubFrame.lowerLimit(-e),e)');
  const draw = '_5=t,xw(t);';
  replaceOnce(draw, draw + 'if(!$e)clubFrame.draw(se,Cn===nn&&!kr&&se.activeChat?.placeId===nn,He,ze,Ne,ur,Rt,Tt);');
  return scene;
}
