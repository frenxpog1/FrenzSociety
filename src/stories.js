import { incidentUI } from "./incident-ui.js";
import { buildings } from './constants.js';
import { incidentLocation } from './incidents.js';
import { frameIncident } from './world.js';
import { highlights } from "./ledger.js";
import { drawResidentPortrait as drawPortrait } from './diorama/portrait.js';
import { reactionFor } from './moments.js';
import { speakerFor, feelings } from './dialogue.js';
import { residentActivity } from './activities.js';
import { openPanel } from './ui.js';
import { formatHour } from './utils.js';

const labels = {crime:'Public safety', casino:'Casino', ride:'On the move', chat:'Conversation', life:'Town life'};
const el = id => document.querySelector('#'+id);
function set(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
function control(label,act) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.addEventListener('click',act);
  return node;
}
function part(container,tag,content,cls) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (cls) node.className = cls;
  container.appendChild(node);
  return node;
}

// A zero net result can be a real wager. “broke” also covers arriving
// empty-handed, so only a negative amount indicates a last-dollar loss.
function casinoResult(m) {
  return m.kind==='casino' && (['win','loss','even'].includes(m.outcome) ||
    (m.outcome==='broke' && m.amount<0));
}
function canSurface(m) {
  return m.outcome!=='threat' && (m.kind!=='casino' || casinoResult(m));
}

export function initStories(state, selectPerson, notify) {
  const popup = el('storyPopup'), pulse = el('townPulse'), drawer = el('drawer');
  const list = el('storyList'), filter = el('storyFilter'), badge = el('unreadCount');
  const find = id => state.people.find(p=>p.id===id);
  const driver = () => state.people.find(p=>p.alive && p.job?.title==='Bus Driver');
  const byId = id => state.moments.find(m=>m.id===id);
  const incidents = incidentUI(state,selectPerson, m => {
    read(m);
    showStory(m);
  });
  let lastLog, last, current, until, hiddenAt, priority = 0, lastCheck = -Infinity;
  let dirty = true, inJournal = false, riderKey = '';
  let backlog = [];
  function reset() {
    incidents.reset();
    last = state.moments[0];
    list.replaceChildren();
    current = hiddenAt = null;
    dirty = true;
    priority = 0;
    backlog = [];
    popup.hidden = true;
    riderKey = '';
    filter.value = 'all';
    const active = state.moments.find(m=>!m.read && canSurface(m) && live(m));
    if (active) backlog.push(active);
    el('pauseForStories').checked = !!state.pauseForStories;
    el('busRiders').replaceChildren();
    el('busRiders').hidden = true;
    showTab('stories');
  }
  function showTab(tab) {
    for (const name of ['stories','talk','events']) el(name).hidden = name !== tab;
    document.querySelectorAll('[data-journal]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.journal===tab)));
  }
  document.querySelectorAll('[data-journal]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.journal)));
  el('pauseForStories').addEventListener('change',e=>state.pauseForStories=e.currentTarget.checked);
  function read(m) {
    m.read = true;
    dirty = true;
    if (m===current) dismiss();
  }
  function dismiss() {
    current = null;
    priority = 0;
    popup.hidden = true;
  }
  el('dismissStory').addEventListener('click',()=>{
    if (current) read(current);
  });
  const bulk = el('readStories');
  function matchesFilter(m) {
    return !filter.value || filter.value==='all' ||
      (filter.value==='unread' ? !m.read : m.kind===filter.value);
  }
  bulk.addEventListener('click',()=>{
    for (const m of highlights(state)) {
      if (!m.read && matchesFilter(m)) read(m);
    }
    backlog = backlog.filter(m=>!m.read);
  });
  filter.addEventListener('change',refreshList);
  function showStory(m) {
    filter.value = 'all';
    showTab('stories');
    openPanel('journal');
    refreshList();
    const card = list.querySelector('[data-story="'+m.id+'"]');
    if (card) {
      const transcript = card.querySelector('details');
      if (transcript) transcript.open = true;
      card.scrollIntoView({block:'nearest'});
    }
  }
  function live(m) {
    if (!find(m.personId)?.alive) return false;
    if (m.kind==='ride') return state.motion[m.personId]?.vehicle===m.vehicle;
    if (m.kind==='chat') return state.activeChat?.id===m.id;
    return reactionFor(state,m.personId)?.line===m.line && !!m.line;
  }
  pulse.addEventListener('click',()=>{
    const m = current;
    if (!m) return;
    read(m);
    if (live(m)) selectPerson(m.personId);
    else showStory(m);
  });
  function followBus() {
    const p = driver();
    document.querySelector('.map-options').open=false;
    if (p) selectPerson(p.id);
    else notify('The bus needs a driver. Check back after the next hiring round.');
  }
  el('findBus').addEventListener('click',followBus);
  el('routeCard').addEventListener('click',followBus);

  function renderStory(m) {
    const card = document.createElement('article');
    card.className = 'story-entry';
    card.dataset.story = m.id;
    card.dataset.kind = m.kind;
    card.dataset.unread = String(!m.read);
    const head = part(card,'div',null,'story-head');
    const p = find(m.personId);
    if (p) drawPortrait(part(head,'canvas'),p,m.mood);
    const info = part(head,'div');
    part(info,'small',labels[m.kind]+' · Day '+m.day+' · '+formatHour(m.hour));
    part(info,'strong',m.title);
    // The scene stays put even when everyone involved has moved away.
    // Older stories may have coordinates but no saved landmark.
    if (m.kind==='crime' && m.outcome && m.outcome!=='threat' && m.outcome!=='released' &&
        Number.isFinite(m.x) && Number.isFinite(m.y)) {
      const near = m.sceneNear || incidentLocation(m,buildings).near;
      const location = control('Show on map · '+near,()=>{
        read(m);
        el('closeDrawer').click();
        frameIncident(m);
        notify('Past incident '+near+' · Day '+m.day+' · '+formatHour(m.hour));
      });
      location.className = 'story-location';
      card.appendChild(location);
    }
    part(card,'p',m.detail);
    if (m.line) part(card,'blockquote',(feelings[m.mood] || 'Reaction')+' · “'+m.line+'”');
    if (m.lines?.length) {
      const transcript = part(card,'details',null,'exchange');
      part(transcript,'summary','Read conversation');
      for (const line of m.lines) {
        const row = part(transcript,'p');
        part(row,'strong',line.speaker);
        part(row,'span',line.text);
      }
      transcript.addEventListener('toggle',()=>{
        if (transcript.open && !m.read && filter.value!=='unread') read(m);
      });
    }
    const controls = part(card,'div',null,'story-buttons');
    const people = [...new Set([m.personId,m.otherId,m.officerId])].map(find).filter(p=>p?.alive);
    for (const person of people) controls.appendChild(control('Follow '+person.name,()=>{
      read(m);
      if (find(person.id)?.alive) selectPerson(person.id);
    }));
    if (!m.read) controls.appendChild(control('Mark read',()=>read(m)));
    return card;
  }
  // Reuse existing cards so expanding a transcript or reading an older page
  // is undisturbed when a new entry arrives.
  function refreshList() {
    const entries = highlights(state).filter(matchesFilter);
    const count = entries.filter(m=>!m.read).length;
    bulk.disabled = count===0;
    set(bulk,count ? 'Mark '+count+' read' : 'Mark read');
    const scope = filter.selectedOptions?.[0]?.textContent || 'Highlights';
    bulk.setAttribute('aria-label',bulk.textContent+' in '+scope);
    const kept = new Map(Array.from(list.children).map(n=>[n.dataset.story,n]));
    const rows = entries.map(m=>{
      const node = kept.get(m.id);
      const key = [m.title,m.detail,m.read,m.x,m.y,m.sceneNear,m.outcome,m.personId,m.otherId,m.officerId,...[m.personId,m.otherId,m.officerId].map(id=>find(id)?.alive)].join('/');
      if (node?.dataset.key===key) return node;
      const card = renderStory(m);
      card.dataset.key = key;
      if (node?.querySelector('details')?.open && card.querySelector('details')) card.querySelector('details').open = true;
      return card;
    });
    if (rows.length) {
      const focused = document.activeElement;
      const inList = focused && list.contains(focused);
      list.replaceChildren(...rows);
      if (inList && focused.isConnected) focused.focus({preventScroll:true});
    }
    else {
      list.replaceChildren();
      part(list,'p',filter.value==='unread' ? 'You’re all caught up.' :
        state.moments.some(m=>!m.read && m.outcome!=='threat')
          ? 'No entries here. Choose Unread only to see other stories.'
          : 'Nothing here yet. Let the town run to see what happens.', 'story-empty');
    }
  }
  function showPulse(m, now) {
    current = m;
    priority = importance(m);
    until = now + (priority >= 3 ? 12500 : 8500);
    const p = find(m.personId);
    const portrait = el('pulsePortrait');
    pulse.dataset.speaker='';
    portrait.hidden = !p;
    if (p) drawPortrait(portrait,p,m.mood);
    popup.dataset.kind = m.kind;
    popup.dataset.urgent = String(!!m.urgent);
    set(el('pulseKind'), labels[m.kind]+(m.mood ? ' · '+feelings[m.mood] : ''));
    set(el('pulseTitle'),m.title);
    popup.hidden = false;
  }
  const importance = m => m.kind==='crime' ? 5 : m.urgent ? 4 : m.kind==='casino' ? 3 :
    m.kind==='ride' && m.vehicle!=='passenger' ? 1 : 2;
  function updateFeed(now, activeCase) {
    if (lastLog !== state.eventLog[0]) { dirty = true; lastLog = state.eventLog[0]; }
    if (last !== state.moments[0]) {
      const idx = state.moments.indexOf(last);
      const fresh = state.moments.slice(0,idx<0 ? 60 : idx);
      last = state.moments[0];
      dirty = true;
      // A time skip may create dozens of events. Keep the full journal and
      // surface the newest few, interrupting routine updates for emergencies.
      const result = fresh.find(casinoResult);
      const pause = state.pauseForStories && state.running &&
        (result || fresh.some(m=>m.outcome==='threat'));
      if (pause) {
        el('toggleRun').click();
        incidents.explainPause(fresh, result);
      }
      backlog = [...fresh,...backlog].filter(m=>!m.read && canSurface(m) && (m.kind!=='ride' || m.lines?.length)).sort((a,b)=>importance(b)-importance(a)).slice(0,5);
      if (pause) backlog.sort((a,b)=>Number(live(b))-Number(live(a)));
      if (current && backlog.length && (pause || importance(backlog[0])>priority ||
          (backlog[0].kind==='crime' && current.kind==='crime'))) dismiss();
    }
    const obscured = activeCase || !!state.cinematic || !!state.followId || !!state.buildMode || !drawer.hidden || !el('eventModal').hidden || !el('friendModal').hidden;
    if (obscured || !state.running) hiddenAt ??= now;
    else if (hiddenAt != null) {
      until += now-hiddenAt;
      hiddenAt = null;
    }
    if (current?.kind==='ride' && (!live(current) || (state.followId && current.personId !== state.followId &&
        current.otherId !== state.followId))) dismiss();
    if (current && !live(current) && backlog.some(m=>live(m) && importance(m)>=2)) dismiss();
    if (current && (!byId(current.id) || (hiddenAt == null && now>=until))) dismiss();
    if (!current && !obscured) {
      while (backlog.length) {
        const next = backlog.shift();
        if (next.read || !byId(next.id) || (next.kind==='ride' && (!live(next) ||
            (state.followId && next.personId !== state.followId && next.otherId !== state.followId)))) continue;
        showPulse(next, now);
        if (!state.running) hiddenAt = now;
        break;
      }
    }
    popup.hidden = !current || obscured;
    if (current && !obscured) {
      const m = current;
      const active = live(m);
      const speaking = state.activeChat?.id===m.id && active && speakerFor(state,m.personId);
      const line = speaking ? m.lines[speaking.index] : null;

      set(el('pulseTitle'),speaking ? m.title.replace(/ chatted$/, ' are talking').replace(/ argued$/,' are arguing') : m.title);
      set(el('pulseLine'),line ? line.speaker+'  “'+line.text+'”' : m.line ? '“'+m.line+'”' : m.detail);
      set(el('pulseAction'),active ? 'Watch' : 'Read');
      if (line && pulse.dataset.speaker!==line.speaker) {
        pulse.dataset.speaker=line.speaker;
        const person=find(speaking.speaking ? m.personId : m.otherId);
        if (person) drawPortrait(el('pulsePortrait'),person,m.mood);
      }
    }
    const journal = !drawer.hidden && drawer.dataset.open==='journal';
    if (dirty || journal !== inJournal) {
      const unread = state.moments.filter(m=>!m.read && m.outcome!=='threat').length;
      badge.hidden = !unread;
      set(badge,String(unread));
      badge.setAttribute('aria-label',unread+' unread highlights');
      if (journal) refreshList();
      inJournal = journal;
      dirty = false;
    }
  }
  function update(now) {
    const activeCase = incidents.update();
    if (now - lastCheck < 100 && now >= lastCheck && state.moments[0] === last && !dirty) return;
    lastCheck = now;
    updateFeed(now, activeCase);
    const bus = driver();
    const route = el('routeCard');
    route.hidden = !bus;
    if (bus) set(route,'Follow '+bus.name+' · Town bus');
    const followingBus = bus && state.followId===bus.id && state.motion[bus.id]?.vehicle==='bus';
    const riders = followingBus ? state.people.filter(p=>p.alive && state.motion[p.id]?.vehicle==='passenger') : [];
    const key = riders.map(p=>p.id).join(',');
    if (key !== riderKey) {
      riderKey = key;
      const names = el('busRiders');
      names.hidden = !riders.length;
      names.replaceChildren(...riders.map(p=>control(p.name,()=>selectPerson(p.id))));
    }
    if (!drawer.hidden && drawer.dataset.open==='person') {
      const person = find(state.selectedId);
      const mood = reactionFor(state,state.selectedId)?.mood || speakerFor(state,state.selectedId)?.mood;
      const row = el('liveMoodRow');
      if (person && row && row.dataset.mood !== (mood || '')) {
        row.dataset.mood = mood || '';
        row.hidden = !mood;
        set(el('liveMood'),feelings[mood] || '');
      }
    }
    if (!drawer.hidden && drawer.dataset.open==='residents') {
      state.people.forEach((p,i)=>{
        const card = el('peopleList').children[i]?.querySelector('.resident-action');
        if (card) {
          set(card,residentActivity(state,p));
          const avatar = el('peopleList').children[i].querySelector('.resident-avatar');
          const mood = reactionFor(state,p.id)?.mood || speakerFor(state,p.id)?.mood || '';
          if (avatar && avatar.dataset.mood!==mood) {
            avatar.dataset.mood = mood;
            if (avatar.clientWidth) drawPortrait(avatar,p,mood);
          }
        }
      });
    }
  }
  return {reset,update,clearPause:incidents.clearPause};
}
