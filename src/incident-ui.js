import { incidentMarkerPosition, liveIncidents } from "./incidents.js";
import { buildings } from "./constants.js";
import { frameIncident, incidentPoint } from "./world.js";
import { formatHour } from "./utils.js";

const warning = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 1.8 21h20.4ZM12 9v5m0 3v.5"/></svg>Live';

// The alert, marker and Journal are three views of the same active case.
// Only the marker needs updating at camera speed.
export function incidentUI(state, selectPerson) {
  const get = id=>document.querySelector("#"+id);
  const layer = get("incidentMarkers"), journal = get("liveList"), alert = get("incidentAlert");
  const dismissed = new Set();
  let entries = [], markers = [], featured = null;

  function reset() {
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
    } else {
      // Keep focus on the same action as a call becomes a response.
      for (const {c,button} of markers) {
        const next = active.find(item=>item.id===c.id);
        if (next.detail===c.detail) continue;
        Object.assign(c,next);
        button.setAttribute('aria-label','Live · '+c.detail);
        const row = journal.querySelector('[data-incident="'+c.id+'"] p');
        if (row) row.textContent = c.detail;
        if (c===featured) alert.querySelector("p").textContent = c.detail;
      }
    }
    const main = entries.find(c=>!dismissed.has(c.id) && state.followId!==c.victimId);
    if (featured !== main) {
      featured = main;
      alert.replaceChildren(...(main ? [card(main,true)] : []));
    }
    const blocked = state.cinematic || state.buildMode || !get("eventModal").hidden || !get("friendModal").hidden;
    alert.hidden = !main || !!state.followId || !!blocked || !get("drawer").hidden;
    layer.hidden = !!blocked || !entries.length;
    if (!blocked) for (const {c,button} of markers) {
      const q = incidentPoint(c);
      const { x, y, hidden } = incidentMarkerPosition(q);
      button.hidden = hidden;
      const transform = 'translate(' + x + 'px,' + y + 'px)';
      if (button.style.transform !== transform) button.style.transform = transform;
    }
    return entries.length > 0;
  }
  return {reset,update};
}
