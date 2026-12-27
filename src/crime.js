import { WORLD } from './spaces.js';
import { buildingBounds, toPixels } from './layout.js';
import { marketFrontages } from './market-plan.js';
import { isGatheringGuest } from './gatherings.js';
import { buildings as town, gameConfig } from './constants.js';
import { react, recordMoment } from './moments.js';
import { incidentLocation } from './incidents.js';
import { newTransport, restoreTransport } from './police-transport.js';
import { clamp, formatHour } from './utils.js';

export const CRIME_RADIUS = 180, RESPONSE_RADIUS = 220;
const WITNESS_RADIUS = 150, CALL_SECONDS = 1.6, RETURN_FIRE = .52;
const phases = new Set(['approach','threat','respond','confront','aftermath','escort']);
const outcomes = new Set(['escaped','arrested','surrendered','robber-down','officer-down','victim-down']);
const personById = (state,id) => state.people.find(p=>p.id===id);
export const crimeDistance = (a,b) => Math.hypot((a.x-b.x)*WORLD.width/100,(a.y-b.y)*WORLD.height/100);
// A nearby pedestrian can still be around a blind corner. Test the whole
// sight line, including the shops on the edge of the otherwise open plaza.
function clearView(a,b,buildings) {
  const start=toPixels(a), end=toPixels(b);
  function blocks(rect) {
    let near=0, far=1;
    for(const [from,to,min,max] of [[start.x,end.x,rect.left,rect.right],[start.y,end.y,rect.top,rect.bottom]]) {
      const length=to-from;
      if(Math.abs(length)<.00001) {
        if(from<=min||from>=max)return false;
      } else {
        const first=(min-from)/length, last=(max-from)/length;
        near=Math.max(near,Math.min(first,last));
        far=Math.min(far,Math.max(first,last));
        if(near>=far)return false;
      }
    }
    return true;
  }
  return !buildings.some(b=>!['square','graveyard'].includes(b.type)&&blocks(buildingBounds(b))) &&
    !marketFrontages(buildings).some(({bounds})=>blocks({...bounds,bottom:bounds.bottom-12}));
}
function outdoor(m,buildings) {
  const p=toPixels(m);
  return !buildings.some(b=>!['square','graveyard'].includes(b.type)&&(()=>{
    const r=buildingBounds(b);return p.x>r.left&&p.x<r.right&&p.y>r.top&&p.y<r.bottom;
  })());
}
export function encounterFor(state,id) {
  return id && (state.crimeEncounters||[]).find(c=>[c.robberId,c.victimId,c.officerId,c.witnessId].includes(id));
}
const unavailable = (state, p) => p.casinoVisit || p.fishing || p.danceSpot!=null || isGatheringGuest(p) || state.motion?.[p.id]?.vehicle ||
  state.motion?.[p.id]?.mode === 'driver' ||
  p.status === 'Driving the town bus';
export function nearbyVictim(state,robber,victim,buildings) {
  const a=state.motion?.[robber.id],b=state.motion?.[victim.id];
  return !!(a&&b&&robber.alive&&victim.alive&&!robber.isChild&&!victim.isChild&&robber.id!==victim.id&&
    !robber.jailHoursRemaining&&!victim.jailHoursRemaining&&!robber.mealOrder&&!victim.mealOrder&&
    !unavailable(state,robber)&&!unavailable(state,victim)&&
    !victim.job?.title?.includes('Police')&&!encounterFor(state,robber.id)&&!encounterFor(state,victim.id)&&
    crimeDistance(a,b)<=CRIME_RADIUS&&outdoor(a,buildings)&&outdoor(b,buildings)&&clearView(a,b,buildings));
}
export function startRobbery(state,robberId,victimId,buildings,rng=Math.random) {
  return stageRobbery(state,personById(state,robberId),personById(state,victimId),buildings,rng);
}

export function stageRobbery(state, robber, victim, buildings, rng = Math.random) {
  state.crimeEncounters ??= [];
  if(!robber||!victim||state.crimeEncounters.length>=4||!nearbyVictim(state,robber,victim,buildings))return false;
  const {id:robberId}=robber, {id:victimId}=victim;
  const m=state.motion[victimId];
  const preferred=state.motion[robberId].x<m.x?-1:1;
  const side=[preferred,-preferred].find(side=>[18,30].every(offset=>clearView(m,{
    x:m.x+side*offset/WORLD.width*100,y:m.y+(offset===30?3:0)/WORLD.height*100
  },buildings)));
  if(!side)return false;
  const key = `crime-${state.day}-${state.hour}-${Math.floor((state.activitySeconds||0)*1000)}-${robberId}`;
  const log = state.eventLog ??= [];
  let id = key, suffix = 1;
  while (log.some(e => e.incidentId === id)) id = key + '-' + ++suffix;
  const c={id,
    startedDay:state.day,startedHour:state.hour,
    robberId,victimId,officerId:null,phase:'approach',elapsed:0,age:0,
    weapon:robber.isSerialKiller?'knife':rng()<.35?'pistol':'knife',
    x:m.x,y:m.y,side,outcome:null,amount:0,
    shotBy:null,shotTarget:null,exchange:false,confiscated:false,witnessId:null,called:false,before:{}};
  for(const p of [robber,victim]) {
    c.before[p.id]={status:p.status,locationId:p.locationId};
  }
  state.crimeEncounters.push(c);
  // Hourly decisions and between-hour encounters must both record the same
  // case identifier, even if a later attempt involves the same residents.
  log.unshift({
    stamp: 'Day ' + state.day + ', ' + formatHour(state.hour), incidentId: id,
    message: robber.name + ' is approaching ' + victim.name + ' for a robbery.',
  });
  if (log.length > 40) log.length = 40;
  robber.status='Approaching a robbery target';victim.status='Being approached';
  return true;
}
function onDuty(p,hour) {
  if(!p.alive||p.isChild||p.sick||p.jailHoursRemaining||p.mealOrder||!p.job?.title?.includes('Police'))return false;
  const {starts,ends}=p.job;
  return starts>ends?hour>=starts||hour<ends:hour>=starts&&hour<ends;
}
export function respondingOfficer(state,c,buildings) {
  const origin=state.motion[c.robberId];
  if(!origin)return null;
  return state.people.filter(p=>{
    const m=state.motion[p.id];
    if(!m||!onDuty(p,state.hour)||unavailable(state,p)||encounterFor(state,p.id))return false;
    // Only a phone report can alert a distant patrol or the station desk.
    if(c.called)return outdoor(m,buildings)||buildings.some(b=>b.type==='police'&&!outdoor(m,[b]));
    return crimeDistance(origin,m)<=RESPONSE_RADIUS&&clearView(m,origin,buildings);
  })
    .sort((a,b)=>crimeDistance(origin,state.motion[a.id])-crimeDistance(origin,state.motion[b.id]))[0]||null;
}

function findWitness(state,c,buildings) {
  const robber=state.motion[c.robberId];
  let nearest=null, range=WITNESS_RADIUS;
  for(const p of state.people) {
    const m=state.motion[p.id];
    if(!m||!p.alive||p.isChild||p.jailHoursRemaining||p.mealOrder||p.isSerialKiller||
       p.job?.title?.includes('Police')||unavailable(state,p)||encounterFor(state,p.id))continue;
    const distance=crimeDistance(c,m);
    if(distance>range||!clearView(m,c,buildings)||!clearView(m,robber,buildings))continue;
    nearest=p;
    range=distance;
  }
  if(!nearest)return;
  c.witnessId=nearest.id;
  c.before[nearest.id]={status:nearest.status,locationId:nearest.locationId};
  nearest.status='Calling the police';
  if([state.activeChat?.personId,state.activeChat?.otherId].includes(nearest.id))state.activeChat=null;
  react(state,nearest.id,'scared','Police? Someone’s being robbed!', 'crime', CALL_SECONDS);
}

function reportCall(state,c,buildings) {
  const witness=personById(state,c.witnessId);
  if(!witness||c.called)return;
  c.called=true;
  witness.status='Waiting for police';
  const {near}=incidentLocation(c,buildings);
  const report=state.moments?.find(m=>m.incidentId===c.id&&m.outcome==='threat');
  if(report) {
    report.title='Robbery reported';
    report.detail+=' '+witness.name+' called the police.';
    report.lines=[{speaker:witness.name,text:'Someone’s being robbed '+near+'. They have a '+c.weapon+'!'}];
  }
  react(state,witness.id,'scared','I called the police!', 'crime', 3);
}
// The encounter position is on the street. Home and job IDs describe where
// people were headed, so report the nearest landmark and the actual coordinates.
function street(c,buildings) {
  const { placeId } = incidentLocation(c,buildings);
  return { kind:'crime', incidentId:c.id, x:c.x, y:c.y, placeId, officerId:c.officerId,
    personId:c.victimId, otherId:c.robberId };
}
function threat(state,c,robber,victim,buildings) {
  const location = street(c,buildings);
  const { near } = incidentLocation(c,buildings);
  recordMoment(state,{
    ...location, outcome:'threat', urgent:true,
    title:'Robbery in progress',
    detail:robber.name+' threatened '+victim.name+' with a '+c.weapon+
      ' '+near+'.',
    mood:'scared', line:'Help! I’m being robbed!',
  });
  react(state,robber.id,'nervous','Hand it over!', 'crime');
  findWitness(state,c,buildings);
}

function resolution(state,c,r,v,o,title,detail,buildings) {
  const caught = c.outcome==='arrested'||c.outcome==='surrendered';
  const fatal = c.outcome.endsWith('-down');
  const line = !v.alive ? '' : caught ? 'I’m safe. Thank you!' : fatal ? 'We need help!' :
    c.amount ? 'They took my $'+c.amount+'!' : 'I’m shaken up.';
  const location=street(c,buildings);
  // The active threat is filtered out of Highlights. Preserve the actual
  // caller's exchange on its single, resolved journal card.
  const report=c.called&&state.moments?.find(m=>m.incidentId===c.id&&m.outcome==='threat');
  recordMoment(state,{
    ...location, title, detail, amount:-c.amount || 0, outcome:c.outcome,
    urgent:fatal, mood:caught?'relieved':'scared', line,
    ...(report?.lines ? {lines:report.lines} : {}),
  });
  if(!v.alive) delete state.reactions?.[v.id];
  if(r.alive) react(state,r.id,caught?'nervous':'scared',
    caught ? 'I’m going to jail.' : 'I need to get out of here!', 'crime');
  else delete state.reactions[r.id];
  if(o?.alive) react(state,o.id,fatal?'sad':'relieved',
    fatal ? 'Send medical help.' : 'Suspect in custody.', 'crime');
  else if(o) delete state.reactions[o.id];
}
function facing(a,b) {
  const dx=(b.x-a.x)*WORLD.width,dy=(b.y-a.y)*WORLD.height;
  return Math.abs(dx)>Math.abs(dy)?dx>0?'east':'west':dy>0?'south':'north';
}
export function crimeDirective(state,p) {
  const c=encounterFor(state,p.id),m=state.motion[p.id];
  // The escort uses one trip for both residents.
  if(!c||!m||c.phase==='escort')return null;
  const robber=state.motion[c.robberId],victim={x:c.x,y:c.y};
  let target={x:m.x,y:m.y},look=robber||victim,pose='frightened',weapon=null,masked=false;
  if(p.id===c.robberId) {
    target={x:c.x+c.side*18/WORLD.width*100,y:c.y};
    look=c.officerId&&['confront','aftermath'].includes(c.phase)?state.motion[c.officerId]||victim:victim;
    const unarmed=c.outcome==='surrendered'||(c.outcome==='arrested'&&!c.shotBy);
    pose=!p.alive?'down':c.confiscated?'cuffed':c.phase==='approach'?'idle':unarmed?'surrender':'threaten';
    weapon=pose==='threaten'?c.weapon:null;
    masked=!c.confiscated;
  } else if(p.id===c.officerId) {
    target={x:c.x+c.side*30/WORLD.width*100,y:c.y+3/WORLD.height*100};
    look=robber||victim;
    pose=!p.alive?'down':c.confiscated?'arrest':c.shotBy&&c.phase==='confront'?'aim':'idle';
    weapon=pose==='aim'?'pistol':null;
  } else if(p.id===c.witnessId) {
    pose=!c.called&&c.phase==='threat'?'calling':'frightened';
  } else {target=victim;look=robber||victim;pose=c.phase==='approach'?'idle':'frightened';}
  if(['confront','aftermath'].includes(c.phase))target={x:m.x,y:m.y};
  // Only approach for cuffs after the weapon is lowered. A direct step along
  // the already clear sight line avoids a detour back to a pathfinding cell.
  const secure=p.id===c.officerId&&((c.phase==='confront'&&!c.shotBy)||c.phase==='aftermath')&&
    ['surrendered','arrested'].includes(c.outcome)&&!!robber;
  if(secure) {
    const f=Math.min(1,9/Math.max(1,crimeDistance(m,robber)));
    target={x:robber.x+(m.x-robber.x)*f,y:robber.y+(m.y-robber.y)*f};
  }
  if(!p.alive)pose='down';
  const leaveStation=p.id===c.officerId&&c.phase==='respond'&&c.called;
  return {key:`crime:${c.id}:${p.id}:${c.phase}`,target:{...target,facing:facing(m,look),pose},weapon,masked,leaveStation,secure,encounter:c};
}
function release(state,c,cancelled=false) {
  for(const id of [c.robberId,c.victimId,c.officerId,c.witnessId]) {
    if(!id)continue;
    const p=personById(state,id),before=c.before[id];
    if(cancelled && state.reactions?.[id]?.kind==='crime') delete state.reactions[id];
    if(!p||!p.alive||p.jailHoursRemaining||!before)continue;
    p.locationId=before.locationId;
    p.status=cancelled||id===c.officerId||id===c.witnessId?before.status:id===c.victimId?'Shaken after robbery':'Fleeing after robbery';
    if(!cancelled&&id===c.robberId)p.locationId=p.homeId||'town-square';
  }
}

// Keep only the pair reserved. The journal retains the original incident.
function beginEscort(state,c,r,o) {
  const {id,startedDay,startedHour,robberId,officerId}=c;
  const side=state.motion[officerId].x<state.motion[robberId].x ? -1 : 1;
  o.status='Escorting '+r.name+' to Town Jail';
  o.locationId=r.locationId;
  return {id,startedDay,startedHour,phase:'escort',robberId,officerId,side,
    transport:c.transport ?? newTransport(state.motion[robberId]),
    before:{[officerId]:c.before[officerId]}};
}
// Confidence changes the odds, but even experienced robbers can lose their nerve.
export function surrenderChance(robber) {
  return clamp((robber.isSerialKiller ? .08 : .68) - (robber.robberyConfidence || 0) * .02,
    robber.isSerialKiller ? .03 : .22, .8);
}
// The encounter clock freezes with the town and survives a save. The pulse,
// recoil and smoke for a return shot each start at the second report.
export function shotAge(c) {
  if(c?.phase!=='confront'||!c.shotBy)return Infinity;
  return c.elapsed-(c.exchange&&c.elapsed>=RETURN_FIRE?RETURN_FIRE:0);
}
function chooseOutcome(state,c,rng) {
  const robber=personById(state,c.robberId);
  if(!c.officerId) {
    c.outcome=rng()<.05?'victim-down':'escaped';
    if(c.outcome==='victim-down'&&c.weapon==='pistol'){c.shotBy=c.robberId;c.shotTarget=c.victimId;}
    return;
  }
  if(rng()<surrenderChance(robber)) {
    c.outcome='surrendered';robber.status='Surrendering to police';
    return;
  }
  const dangerous=!!robber.isSerialKiller;
  const fight = dangerous ? .8 : c.weapon === 'pistol' ? .38 : .1;
  if(rng()>=fight){c.outcome='arrested';return;}
  const result=rng();
  c.outcome = result < (dangerous ? .55 : .16) ? 'officer-down' :
    result < (dangerous ? .8 : .42) ? 'robber-down' : 'arrested';
  if(c.weapon==='pistol') {
    c.exchange=true;
    c.shotBy=c.robberId;
    c.shotTarget=c.officerId;
  } else if(c.outcome==='robber-down'){
    c.shotBy=c.officerId;
    c.shotTarget=c.robberId;
  }
}
function settle(state,c,rng,buildings=town) {
  const r=personById(state,c.robberId),v=personById(state,c.victimId),o=personById(state,c.officerId);
  const fatal=c.outcome==='victim-down'?v:c.outcome==='officer-down'?o:c.outcome==='robber-down'?r:null;
  if(fatal){fatal.alive=false;fatal.deathDay=state.day;fatal.status=c.outcome==='officer-down'?'Killed in the line of duty':c.outcome==='robber-down'?'Killed by Police':'Murdered during robbery';}
  if(['escaped','officer-down','victim-down'].includes(c.outcome)) {
    const desired=Math.floor(rng()*(gameConfig.robberyMaxSteal-gameConfig.robberyMinSteal+1))+gameConfig.robberyMinSteal;
    c.amount=Math.min(Math.max(0,v.money),desired);
    v.money-=c.amount;r.money+=c.amount;
    v.happiness=clamp(v.happiness-25,0,100);r.happiness=clamp(r.happiness+30,0,100);
    r.robberyConfidence=Math.min(20,(r.robberyConfidence||0)+2);r.depressedHours=0;
  } else {
    r.robberyConfidence=Math.max(0,(r.robberyConfidence||0)-3);
    if(r.alive){r.locationId='jail-1';r.jailHoursRemaining=r.isSerialKiller?240:c.shotBy?120:72;r.status='Arrested';r.isSerialKiller=false;r.happiness=clamp(r.happiness-30,0,100);}
  }
  c.confiscated=!!o?.alive&&['surrendered','arrested','robber-down'].includes(c.outcome);
  if(c.confiscated&&r.alive)c.transport=newTransport(state.motion[r.id]);
  if(fatal) {
    fatal.partnerId ??= state.people.find(p=>p.partnerId===fatal.id)?.id ?? null;
    for(const p of state.people)if(p.partnerId===fatal.id)p.partnerId=null;
    for(const [key,relation]of Object.entries(state.relationships||{}))if(key.split('|').includes(fatal.id))relation.couple=false;
    state.pendingCrimeDeaths=[...(state.pendingCrimeDeaths||[]),fatal.id];
  }
  const title=c.outcome==='surrendered'?'Robber surrendered':c.outcome==='arrested'?'Robbery stopped':c.outcome==='escaped'?'Robbery':'Armed confrontation';
  const outcome=c.outcome==='surrendered'?`${r.name} lowered their weapon and surrendered to Officer ${o.name}. ${v.name} kept their money.`:c.outcome==='arrested'?`Officer ${o.name} reached the scene and arrested ${r.name}. ${v.name} kept their money.`:
    c.outcome==='escaped'?`${r.name} robbed ${v.name} of $${c.amount}. No available officer reached the scene.`:
    c.outcome==='robber-down'?`Officer ${o.name} fired during the robbery. ${r.name} died at the scene.`:
    c.outcome==='officer-down'?`${r.name} killed Officer ${o.name} during the confrontation and escaped with $${c.amount}.`:
    `${v.name} died during ${r.name}'s robbery. $${c.amount} was stolen.`;
  const witness=c.called&&personById(state,c.witnessId);
  const message=[
    witness && witness.name+' called the police '+incidentLocation(c,buildings).near+'.',
    c.exchange && r.name+' opened fire and Officer '+o.name+' returned fire.',
    outcome,
    c.confiscated && 'Officer '+o.name+' secured the '+c.weapon+' as evidence.',
    r.jailHoursRemaining && r.name+' will serve '+r.jailHoursRemaining/24+' days in jail.',
  ].filter(Boolean).join(' ');
  if (v.alive) v.status = c.amount ? 'Robbed of $'+c.amount : 'Safe after the robbery';
  if (o?.alive) o.status = c.confiscated ? 'Securing the '+c.weapon+' as evidence' : 'Securing the scene';
  if (r.alive && !r.jailHoursRemaining) r.status = 'Fleeing after robbery';
  resolution(state,c,r,v,o,title,message,buildings);
  return {title,message,kind:'crime',incidentId:c.id};
}
// A skipped or invalidated threat still needs an ending in the journal.
// Never apply a roll retroactively or invent an arrest or a transfer of money.
function interrupt(state,c,buildings,events) {
  release(state,c,true);
  if(c.phase==='approach')return;
  const victim=personById(state,c.victimId);
  const title='Robbery interrupted';
  const message='The attempt to rob '+(victim?.name || 'a resident')+' ended before any money changed hands.';
  recordMoment(state,{...street(c,buildings),title,detail:message,outcome:'interrupted',amount:0});
  events.push({title,message,kind:'crime',incidentId:c.id});
}
export function advanceCrimes(state,seconds,buildings,rng=Math.random) {
  if(!state.running||seconds<=0)return [];
  const events=[],keep=[];
  for(const c of state.crimeEncounters||[]) {
    const r=personById(state,c.robberId);
    if(c.phase==='escort') {
      // Only movement through the jail door ends custody, never a scene timer.
      const detained=state.motion[c.robberId], officer=state.motion[c.officerId];
      if(c.transport.stage==='handoff' && detained?.mode==='escort' && !detained.route.length &&
         officer?.mode==='escort' && !officer.route.length && detained.locationId==='jail-1' &&
         crimeDistance(detained,{x:detained.finalX,y:detained.finalY})<1) {
        r.status='In Jail ('+r.jailHoursRemaining+'h left)';
        detained.mode='walk';
        detained.pose='idle';
        officer.mode='walk';
        release(state,c);
      } else keep.push(c);
      continue;
    }
    const v=personById(state,c.victimId);
    c.age+=seconds;c.elapsed+=seconds;
    if(c.phase==='aftermath') {
      if(c.elapsed<3)keep.push(c);
      else {
        release(state,c);
        const o=personById(state,c.officerId);
        if(r?.alive && r.jailHoursRemaining && o?.alive && ['arrested','surrendered'].includes(c.outcome))
          keep.push(beginEscort(state,c,r,o));
      }
      continue;
    }
    if(!r?.alive||!v?.alive||r.jailHoursRemaining||v.jailHoursRemaining||!state.motion[r.id]||!state.motion[v.id]||c.age>25&&c.phase!=='confront'){interrupt(state,c,buildings,events);continue;}
    if(c.phase==='approach') {
      if(crimeDistance(state.motion[r.id],c)<=24&&clearView(state.motion[r.id],c,buildings)){
        c.phase='threat';c.elapsed=0;r.status='Threatening a robbery victim';v.status='Being robbed';
        threat(state,c,r,v,buildings);
      }
    } else if(c.phase==='threat') {
      if(!c.witnessId&&c.elapsed<3&&Math.floor(c.elapsed*2)>Math.floor((c.elapsed-seconds)*2)) {
        findWitness(state,c,buildings);
        if(c.witnessId)c.elapsed=0;
      }
      if(c.witnessId&&!c.called) {
        const witness=personById(state,c.witnessId);
        const m=state.motion[c.witnessId];
        if(!witness?.alive||!m||unavailable(state,witness)||!clearView(m,c,buildings)) {
          if(witness?.alive)Object.assign(witness,c.before[c.witnessId]);
          delete c.before[c.witnessId];
          c.witnessId=null;
        } else if(c.elapsed>=CALL_SECONDS)reportCall(state,c,buildings);
      }
      const cop=c.elapsed>=.6?respondingOfficer(state,c,buildings):null;
      if(cop){
        c.officerId=cop.id;
        c.before[cop.id]={status:cop.status,locationId:cop.locationId};
        cop.status='Responding to a robbery';
        c.phase='respond';c.elapsed=0;
        if(c.witnessId&&!c.called)reportCall(state,c,buildings);
        const report=c.called&&state.moments?.find(m=>m.incidentId===c.id&&m.outcome==='threat');
        if(report?.lines?.length<10)report.lines.push({speaker:'Dispatch',text:'Officer '+cop.name+' is on the way.'});
        react(state,cop.id,'nervous','I’m on my way!', 'crime');
      }
      else if(c.elapsed>=4){chooseOutcome(state,c,rng);c.phase='confront';c.elapsed=0;}
    } else if(c.phase==='respond') {
      const cop=personById(state,c.officerId),m=state.motion[c.officerId];
      if(!cop||!onDuty(cop,state.hour)||!m||unavailable(state,cop)){if(cop?.alive)Object.assign(cop,c.before[cop.id]);delete c.before[c.officerId];c.officerId=null;c.phase='threat';c.elapsed=0;}
      else if(crimeDistance(m,state.motion[r.id])<45&&clearView(m,state.motion[r.id],buildings)){chooseOutcome(state,c,rng);c.phase='confront';c.elapsed=0;cop.status='Intervening in a robbery';
        react(state,cop.id,'angry','Drop the weapon!', 'crime');
        if(c.outcome==='surrendered') react(state,r.id,'nervous','I give up!', 'crime');
      }
      else if(c.elapsed>=(c.called?17:5)||c.age>=23){Object.assign(cop,c.before[cop.id]);delete c.before[cop.id];c.officerId=null;chooseOutcome(state,c,rng);c.phase='confront';c.elapsed=0;}
    } else if(c.phase==='confront') {
      if(c.exchange&&c.elapsed>=RETURN_FIRE) {
        c.shotBy=c.officerId;
        c.shotTarget=c.robberId;
      }
      if(c.elapsed>=(c.exchange?1.5:1)) {
        events.push(settle(state,c,rng,buildings));
        c.phase='aftermath';c.elapsed=0;
      }
    }
    keep.push(c);
  }
  state.crimeEncounters=keep;
  return events;
}

// Explicit hour/day skips dismiss unfinished approaches. An already decided
// confrontation still applies once; a settled aftermath only releases its actors.
export function skipCrimeScenes(state,rng=Math.random) {
  const events=[];
  for(const c of state.crimeEncounters||[]) {
    if(c.phase==='confront'&&personById(state,c.robberId)?.alive&&personById(state,c.victimId)?.alive) {
      events.push(settle(state,c,rng));
      release(state,c);
    } else if(c.phase==='aftermath'||c.phase==='escort')release(state,c);
    else interrupt(state,c,town,events);
  }
  state.crimeEncounters=[];
  return events;
}

export function decodeCrimeEncounters(input,people,places,townBuildings=town) {
  if(input===undefined)return [];
  const bad=()=>{throw new Error('Invalid crime encounter in save.');};
  if(!Array.isArray(input)||input.length>4)bad();
  const residents=new Map(people.map(p=>[p.id,p])),used=new Set(),ids=new Set();
  return input.map(c=>{
    if(!c||typeof c!=='object'||Array.isArray(c)||typeof c.id!=='string'||!/^[-a-zA-Z0-9_]{1,200}$/.test(c.id)||ids.has(c.id)||!phases.has(c.phase))bad();
    ids.add(c.id);
    const escort=c.phase==='escort';
    const participants=escort?[c.robberId]:[c.robberId,c.victimId];
    if(c.officerId!=null)participants.push(c.officerId);
    if(c.witnessId!=null)participants.push(c.witnessId);
    for(const id of participants){if(!residents.has(id)||used.has(id))bad();used.add(id);}
    if(residents.get(c.robberId).isChild || (!escort && residents.get(c.victimId).isChild))bad();
    if(c.startedDay !== undefined || c.startedHour !== undefined) {
      if(!Number.isInteger(c.startedDay)||c.startedDay<1||c.startedDay>1e8||
         !Number.isInteger(c.startedHour)||c.startedHour<0||c.startedHour>23)bad();
    }
    const before={};
    for(const id of participants){
      if(escort&&id===c.robberId)continue;
      const b=c.before?.[id];if(!b||typeof b.status!=='string'||!places.has(b.locationId))bad();
      before[id]={status:b.status.replace(/[<>&\u0000-\u001f]/g,'').slice(0,120),locationId:b.locationId};
    }
    const transport=c.transport===undefined?undefined:restoreTransport(c.transport,townBuildings);
    if(transport && !escort && (c.phase!=='aftermath'||transport.stage!=='pickup'||
       !['surrendered','arrested'].includes(c.outcome)))bad();
    if(escort) {
      const r=residents.get(c.robberId),o=residents.get(c.officerId);
      if(c.victimId!=null||c.witnessId!=null||![-1,1].includes(c.side)||
         !r.alive||!r.jailHoursRemaining||r.locationId!=='jail-1'||!o?.alive||o.isChild||
         o.jailHoursRemaining||!o.job?.title?.includes('Police')||o.locationId!==r.locationId)bad();
      return {id:c.id,startedDay:c.startedDay,startedHour:c.startedHour,phase:'escort',
        robberId:r.id,officerId:o.id,side:c.side,before,transport};
    }
    if(!['knife','pistol'].includes(c.weapon))bad();
    for(const [key,min,max]of [['x',0,100],['y',0,100],['elapsed',0,60],['age',0,60],['amount',0,1e12]])if(typeof c[key]!=='number'||!Number.isFinite(c[key])||c[key]<min||c[key]>max)bad();
    if(![-1,1].includes(c.side)||c.officerId!==null&&(typeof c.officerId!=='string'||!residents.has(c.officerId)))bad();
    if(['confront','aftermath'].includes(c.phase)?!outcomes.has(c.outcome):c.outcome!==null)bad();
    if((c.outcome==='surrendered'||c.outcome==='arrested'||c.outcome==='officer-down'||c.outcome==='robber-down'||c.phase==='respond')&&!c.officerId)bad();
    if(c.shotBy!==null&&![c.robberId,c.officerId].includes(c.shotBy)||c.shotTarget!==null&&![c.robberId,c.victimId,c.officerId].includes(c.shotTarget))bad();
    if(!!c.shotBy!==!!c.shotTarget||c.shotBy===c.shotTarget&&c.shotBy)bad();
    if(c.shotBy===c.robberId&&c.weapon!=='pistol'||c.outcome==='surrendered'&&c.shotBy)bad();
    if(!['confront','aftermath'].includes(c.phase)&&c.shotBy||c.phase!=='aftermath'&&c.amount!==0)bad();
    if(c.officerId&&(residents.get(c.officerId).isChild||!residents.get(c.officerId).job?.title?.includes('Police')))bad();
    for(const flag of ['exchange','called','confiscated'])if(c[flag]!==undefined&&typeof c[flag]!=='boolean')bad();
    if(c.witnessId&&(residents.get(c.witnessId).isChild||c.phase==='approach'))bad();
    if(c.called&&!c.witnessId)bad();
    if(c.exchange) {
      if(c.weapon!=='pistol'||!c.officerId||!['robber-down','officer-down','arrested'].includes(c.outcome))bad();
      const returned=c.phase==='aftermath'||c.elapsed>=RETURN_FIRE;
      if(c.shotBy!==(returned?c.officerId:c.robberId)||c.shotTarget!==(returned?c.robberId:c.officerId))bad();
    }
    const confiscated=c.phase==='aftermath'&&['surrendered','arrested','robber-down'].includes(c.outcome);
    if(c.confiscated!==undefined&&c.confiscated!==confiscated)bad();
    return {id:c.id,startedDay:c.startedDay,startedHour:c.startedHour,robberId:c.robberId,victimId:c.victimId,officerId:c.officerId,transport,
      witnessId:c.witnessId??null,called:!!c.called,exchange:!!c.exchange,confiscated,
      phase:c.phase,elapsed:c.elapsed,age:c.age,weapon:c.weapon,x:c.x,y:c.y,side:c.side,outcome:c.outcome,amount:c.amount,shotBy:c.shotBy,shotTarget:c.shotTarget,before};
  });
}
