import { placeMarker } from "./marker-layout.js";
import { liveIncidents } from "./incidents.js";
import { buildings } from "./constants.js";
import { frameIncident, incidentPoint, rememberIncidentFollow } from "./world.js";
import { formatHour } from "./utils.js";

const warning = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 1.8 21h20.4ZM12 9v5m0 3v.5"/></svg>Live';

// The alert, marker and Journal are three views of the same active case.
// Only the marker needs updating at camera speed.
export function incidentUI(state, selectPerson, openStory) {
  const get = id=>document.querySelector("#"+id);
  const layer = get("incidentMarkers"), journal = get("liveList"), alert = get("incidentAlert");
  const dismissed = new Set();
  let entries = [], markers = [], featured = null;

  // This belongs to a particular automatic stop, not to a saved town or
  // every manual pause that happens to coincide with an active incident.
  const prompt = get("followIncident");
  let pausedCase = null;
  function clearPause() {
    if (!pausedCase) return;
    pausedCase = null;
    prompt.hidden = true;
    get("runStatus").textContent = state.running ? "Running" : "Paused";
  }
  function explainPause(fresh, result) {
    if (state.running || !state.followId) return;
    // Resolve a live threat first even if a newer result arrived this frame.
    const scene = entries.find(c=>fresh.some(m=>m.outcome==="threat" && m.incidentId===c.id));
    if (!scene && !result) return;
    pausedCase = scene ? { incidentId:scene.id } : { story:result, day:state.day, hour:state.hour };
    prompt.dataset.kind = scene ? "crime" : "casino";
    get("followPauseTitle").textContent = scene ? "Paused for a robbery" : "Paused · Casino";
    get("followIncidentText").textContent = scene ? scene.detail : result.title + ".";
    get("showFollowIncident").textContent = scene ? "Show on map" : "Read in Journal";
    prompt.hidden = false;
  }
  get("resumeFollowIncident").addEventListener("click",()=>{
    if (!pausedCase || state.running) return;
    get("toggleRun").click();
    get("worldCanvas")?.focus();
  });
  get("showFollowIncident").addEventListener("click",()=>{
    if (!pausedCase || state.running) return;
    if (pausedCase.story) {
      if (state.moments.includes(pausedCase.story)) openStory(pausedCase.story);
      else clearPause();
      return;
    }
    const scene = liveIncidents(state, buildings).find(c=>c.id===pausedCase.incidentId);
    clearPause();
    if (scene) frameIncident(scene);
  });

  function reset() {
    clearPause();
    dismissed.clear();
    entries = markers = [];
    featured = null;
    layer.replaceChildren();
    journal.replaceChildren();
    alert.replaceChildren();
    alert.hidden = true;
  }
  function card(c, floating) {
    const box = document.createElement("article");
    box.className = "live-case";
    box.dataset.incident = c.id;
    box.innerHTML = '<div class="case-stamp">' + warning + '<time></time></div><p></p>' +
      '<div class="live-actions"><button class="show-incident">Show on map</button><button class="track-incident"></button></div>';
    box.querySelector("time").textContent = "Day " + c.day + " · " + formatHour(c.hour);
    box.querySelector("p").textContent = c.detail;
    box.querySelector(".show-incident").addEventListener("click",()=>{
      get("closeDrawer").click();
      frameIncident(c);
    });
    const follow = box.querySelector(".track-incident");
    follow.textContent = "Follow " + state.people.find(p=>p.id===c.victimId).name;
    follow.addEventListener("click",()=>{
      dismissed.add(c.id);
      rememberIncidentFollow();
      selectPerson(c.victimId);
      get("worldCanvas")?.focus();
    });
    if (floating) {
      box.querySelector("p").setAttribute("role","status");
      const close = document.createElement("button");
      close.className = "live-dismiss";
      close.setAttribute("aria-label","Dismiss incident");
      close.textContent = "×";
      close.addEventListener("click",()=>{ dismissed.add(c.id); alert.hidden = true; });
      box.appendChild(close);
    }
    return box;
  }
  function marker(c) {
    const button = document.createElement("button");
    button.className = "live-marker";
    button.dataset.incident = c.id;
    button.innerHTML = "<span>" + warning + "</span>";
    button.setAttribute("aria-label", "Live · " + c.detail);
    button.addEventListener("click",()=>{
      get("closeDrawer").click();
      dismissed.delete(c.id);
      featured = null;
      entries = [c,...entries.filter(item=>item.id!==c.id)];
      frameIncident(c);
    });
    return { c, button };
  }
  function update() {
    const active = state.crimeEncounters?.length ? liveIncidents(state, buildings) : [];
    if (entries.length !== active.length || entries.some(c=>!active.some(a=>a.id===c.id))) {
      entries = active;
      for (const id of dismissed) if (!entries.some(c=>c.id===id)) dismissed.delete(id);
      markers = entries.map(marker);
      layer.replaceChildren(...markers.map(m=>m.button));
      journal.replaceChildren(...entries.map(c=>card(c,false)));
    }
    if (pausedCase) {
      const { story, incidentId } = pausedCase;
      const valid = story ? pausedCase.day===state.day && pausedCase.hour===state.hour && state.moments.includes(story)
        : entries.some(c=>c.id===incidentId);
      if (state.running || !state.followId || !valid) clearPause();
    }
    const main = entries.find(c=>!dismissed.has(c.id) && state.followId!==c.victimId);
    if (featured !== main) {
      featured = main;
      alert.replaceChildren(...(main ? [card(main,true)] : []));
    }
    const blocked = state.cinematic || state.buildMode || !get("eventModal").hidden || !get("friendModal").hidden;
    alert.hidden = !main || !!state.followId || !!blocked || !get("drawer").hidden;
    layer.hidden = !!blocked || !entries.length;
    let occupied;
    if (!blocked) for (const marker of markers) {
      const { c, button } = marker;
      const q = incidentPoint(c);
      occupied ??= q.bubbles.slice();
      const rect = placeMarker(q, occupied, marker.side);
      if (button.hidden !== !rect) button.hidden = !rect;
      if (!rect) continue;
      occupied.push(rect);
      const { x, y, side } = rect;
      if (marker.side !== side) marker.side = button.dataset.side = side;
      const transform = 'translate(' + x + 'px,' + y + 'px)';
      if (button.style.transform !== transform) button.style.transform = transform;
    }
    return entries.length > 0;
  }
  return {reset,update,explainPause,clearPause};
}
