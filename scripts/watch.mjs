import { createWatch } from '../src/watch.js';

// The portable club includes its own copy of the story feed and portrait
// renderer. Bind the hosted edition to the same Watch behavior as town.
export function installWatch(replaceOnce) {
  replaceOnce('u=V5(t,e),f,p,m,g,y,b=0', `u=V5(t,e),
    watch=(${createWatch})(c,Et("pulsePortrait"),(canvas,person,mood)=>
      bi(canvas,person,mood,clubOutfit(person))),f,p,m,g,y,b=0`);
  replaceOnce('V(J)?e(J.personId):U(J)', 'V(J)?e(watch.target(J)):U(J)');
  replaceOnce('let oe=c(J.personId),ee=Et("pulsePortrait");o.dataset.speaker="",ee.hidden=!oe,oe&&bi(ee,oe,J.mood),', '');
  replaceOnce('if(Kr(Et("pulseTitle"),_e?', 'Kr(Et("pulseTitle"),_e?');
  replaceOnce('I&&o.dataset.speaker!==I.speaker){o.dataset.speaker=I.speaker;let P=c(_e.speaking?te.personId:te.otherId);P&&bi(Et("pulsePortrait"),P,te.mood)}',
    'watch.render(te,I&&_e);');

  // Resolve clothes independently of the idle portrait pose. Keep the
  // default wardrobe on historical entries and outside the club.
  replaceOnce('function bi(t,e,n=null){if(!t||!e)return;let i=Ri(e),o=[e.id,i.role,i.scale,n]',
    `function clubOutfit(person){return person.locationId===nn && person.danceSpot!=null}
    function bi(t,e,n=null,club=false){if(!t||!e)return;let i=Ri(e,club),o=[e.id,i.role,i.scale,n,club]`);
  replaceOnce('fv(a,e,i);let l=a.finish()', 'fv(a,e,i,n);let l=a.finish()');
  replaceOnce('function fv(t,e,n=null){', 'function fv(t,e,n=null,look){');
  replaceOnce('i,o,0,0,1,null,null,!0,n)}function Df(t,e,n,i,o,r,s,a,l,c,d){',
    'i,o,0,0,1,null,null,!0,n,look)}function Df(t,e,n,i,o,r,s,a,l,c,d,portraitLook){');
  replaceOnce('_=f?Cd:Ri(n,x||M||y&&g&&!i.vehicle)', '_=f?Cd:portraitLook??Ri(n,x||M||y&&g&&!i.vehicle)');
  replaceOnce('if(!r)return m2(t,e,n);', 'if(!r)return m2(t,e,n,i);');
  replaceOnce('function m2(t,e,n=null){let i=t.getContext("2d"),o=Ri(e);',
    'function m2(t,e,n=null,o=Ri(e)){let i=t.getContext("2d");');

  replaceOnce('p.dataset.person!==u.id&&(bi(p,u),p.dataset.person=u.id);',
    `const club=clubOutfit(u);
    if(p.dataset.person!==u.id || p.dataset.outfit!==(club?"club":"town")){
      bi(p,u,null,club);
      p.dataset.person=u.id;
      p.dataset.outfit=club?"club":"town";
    }`);
}
