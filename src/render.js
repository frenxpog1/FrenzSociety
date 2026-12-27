import { journal } from './journal.js';
import { canFish, goFishing, atPier } from "./fishing.js";
import { reactionFor } from './moments.js';
import { feelings, speakerFor } from './dialogue.js';
import { drawResidentPortrait as drawPortrait } from "./diorama/portrait.js";
import { renderResidentHistory } from "./resident-history.js";
import { filterResidents } from "./resident-filter.js";
import { urgentNeed } from "./ledger.js";
import { followResident, locateResident } from './world.js';
import { personTargets } from './spaces.js';
import { residentActivity } from './activities.js';
import { mountWorld } from './world.js';
// Rendering and UI updates
import { buildings, gameConfig, jobs } from './constants.js';
import { clamp, stationTime } from './utils.js';
import { getPerson } from './people.js';
import { relationshipSummary, getRelationshipEntries } from './relationships.js';
import { buildingOccupancy, homeOccupancy } from './simulation.js';

export function getBuilding(id) {
  return buildings.find((building) => building.id === id);
}

export function renderStats(state, els) {
  const alive = state.people.filter((person) => person.alive);
  const averageMoney = alive.length
    ? Math.round(alive.reduce((total, person) => total + person.money, 0) / alive.length)
    : 0;
  const averageHappiness = alive.length
    ? Math.round(alive.reduce((total, person) => total + person.happiness, 0) / alive.length)
    : 0;
  const couples = Object.values(state.relationships).filter((relation) => relation.couple).length;
  const night = state.hour >= 18 || state.hour < 6;
  document.querySelector('body').classList.toggle('town-night', night);
  document.querySelector('#sunIcon').style.display = night ? 'none' : '';
  document.querySelector('#moonIcon').style.display = night ? 'block' : 'none';
  document.querySelector('#hudResidents').textContent = alive.length;
  document.querySelector('#hudMood').textContent = averageHappiness + '%';
  document.querySelector('#hudTreasury').textContent = '$' + Math.floor(state.townTreasury).toLocaleString("en-US");
  els.dayLabel.textContent = `Day ${state.day}`;
  els.timeLabel.textContent = stationTime(state).label;
  els.aliveStat.textContent = alive.length;
  els.housedStat.textContent = alive.filter((person) => person.homeId).length;
  els.employedStat.textContent = alive.filter((person) => person.job).length;
  els.hungryStat.textContent = alive.filter((person) => person.hunger >= 62).length;
  els.moneyStat.textContent = `${averageMoney}`;
  els.happinessStat.textContent = `${averageHappiness}%`;
  els.couplesStat.textContent = couples;
  els.graveyardStat.textContent = (state.deaths || 0) + state.people.filter(p => !p.alive).length;
  
  if (els.kidsStat) els.kidsStat.textContent = alive.filter((person) => person.isChild).length;
  if (els.treasuryStat) els.treasuryStat.textContent = `$${Math.floor(state.townTreasury)}`;
  if (els.casinoStat) els.casinoStat.textContent = `$${Math.floor(state.casinoBankroll)}`;
  if (els.jailStat) els.jailStat.textContent = alive.filter((person) => person.jailHoursRemaining > 0).length;
}

export function renderMap(state, els, selectPersonFn, handlers) {
  mountWorld(els.townMap, state, selectPersonFn, handlers);
  const targets = getPersonTargets(state, els);
  for (const person of state.people) {
    const t = targets[person.id];
    if (!t) continue;
    const motion = state.motion[person.id] ?? { x: t.x, y: t.y, finalX:t.x, finalY:t.y, locationId:person.locationId, pose:t.pose, stationFacing:t.facing, route:[], wanderAt: 0 };
    motion.targetX ??= t.x;
    motion.targetY ??= t.y;
    state.motion[person.id] = motion;
  }
}

export function getPersonTargets(state) {
  return personTargets(state, buildings);
}

// Hidden drawers can hold hundreds of residents. Render only portraits that
// actually enter the viewport, and disconnect observations when the list changes.
let portraitObserver;
const faces = new WeakMap();
function showPortrait(canvas, person, mood) {
  if (!canvas) return;
  if (typeof IntersectionObserver === "undefined") return drawPortrait(canvas, person, mood);
  portraitObserver ??= new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting || !target.isConnected) continue;
      const face = faces.get(target);
      if (face) drawPortrait(target, face.person, target.dataset.mood);
      portraitObserver.unobserve(target);
      faces.delete(target);
    }
  });
  canvas.dataset.mood = mood || "";
  faces.set(canvas, {person});
  portraitObserver.observe(canvas);
}

const jobName = p => p.job?.title === "Bus Driver" ? "Jeepney driver" : p.job?.title;
export function renderPeopleList(state, els, selectPersonFn) {
  portraitObserver?.disconnect();
  els.peopleList.innerHTML = "";
  for (const person of state.people) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `person-card ${person.id === state.selectedId ? "selected" : ""} ${person.alive ? "" : "dead"}`;
    card.innerHTML = `
      <canvas class="resident-avatar" aria-hidden="true"></canvas>
      <span class="resident-identity"><strong></strong>
        <span class="resident-action"></span>
        <small></small>
      </span>`;
    const job = person.isChild ? "Child" : jobName(person) ?? "Job seeker";
    card.dataset.search = (person.name + " " + (person.alive ? job + " " + (person.job?.title || "") : "Deceased")).toLowerCase();
    const need = person.jailHoursRemaining > 0 ? (person.status==="Arrested" ? "In custody" : "In jail") : urgentNeed(person);
    card.querySelector("strong").textContent = person.name;
    card.querySelector(".resident-action").textContent = residentActivity(state,person);
    card.querySelector("small").textContent = person.alive ? job + " · " + need : "Deceased";
    showPortrait(card.querySelector(".resident-avatar"),person,
      reactionFor(state,person.id)?.mood || speakerFor(state,person.id)?.mood);
    card.addEventListener("click", () => selectPersonFn(person.id));
    els.peopleList.appendChild(card);
  }
  filterResidents();
}

export function renderDetails(state, els, openFriendModalFn) {
  const person = state.people.find((candidate) => candidate.id === state.selectedId);
  if (!person) {
    els.personDetails.className = "person-details empty";
    els.personDetails.textContent = "Select a person on the map or in the list.";
    return;
  }

  const home = getBuilding(person.homeId);
  const location = getBuilding(person.locationId);
  const summary = relationshipSummary(state.people, state.relationships, person);
  const ageYears = Math.floor(person.ageDays / 365);
  
  const parents = [person.parentAId,person.parentBId].map(id => state.people.find(p=>p.id===id)?.name).filter(Boolean);
  const mood = reactionFor(state,person.id)?.mood || speakerFor(state,person.id)?.mood ||
    (person.status === "Mourning" ? "sad" : person.status === "Getting Married" ? "happy" : null);
  const role = person.isChild ? "Child" : jobName(person) ?? "Job seeker";
  const field = (name,value) => `<div class="detail-line"><span>${name}</span><strong>${value}</strong></div>`;
  const needs = [["hunger","Hunger"],["energy","Energy"],["happiness","Happiness"]].map(([key,name]) =>
    `<div><span>${name}</span><strong>${Math.round(person[key])}%</strong>
      <div class="meter ${key}"><span style="width:${person[key]}%"></span></div></div>`).join("");
  const job = !person.isChild && person.job;
  const required = job && jobs.find(j=>j.name===job.title)?.daysToPromote;
  const fishingButton = `<button class="fish-trip" id="goFishing" type="button">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16Q7 4 18 9l4-3-1 5 1 5-5-2Q9 20 3 16Zm6-4h.1M11 9q3 2 2 6M3 20q3 2 6 0t6 0 6 0"/></svg>
      Go fishing at the mill</button>`;
  els.personDetails.className = "person-details";
  els.personDetails.innerHTML = `
    <div class="profile-identity">
      <canvas class="profile-portrait" aria-hidden="true"></canvas>
      <div><div class="detail-name">${person.name}</div><p>${role} · ${ageYears}</p>
        <strong id="liveActivity">${residentActivity(state,person)}</strong></div>
    </div>
    ${person.alive ? `
      <div class="profile-actions"><button id="followResident">Follow resident</button><button id="locateResident">Find on map</button></div>
      ${canFish(state,person,buildings) ? fishingButton : ""}
      <div class="profile-needs">${needs}</div>
      <div class="detail-line" id="liveMoodRow" ${mood?'':'hidden'}><span>Feeling</span><strong id="liveMood">${feelings[mood] || ''}</strong></div>
      ${field("Destination",atPier(person) ? "Mill pond" : location?.name ?? "Unknown")}
      ${person.sick ? field("Health",`Sick for ${person.sickHours} hours`) : ""}
      ${person.jailHoursRemaining > 0 ? field("Jail time",person.jailHoursRemaining+" hours left") : ""}` : ""}
    <div id="residentHistory" hidden></div>
    <h3>Home and friends</h3>
    ${field("Home",home?.name ?? "None")}
    ${parents.length ? field("Parents",parents.join(" &amp; ")) : ""}
    ${person.isChild ? "" : field("Partner",summary.partner?.name ?? "None")}
    ${field("Best friend",summary.bestFriend ? `${summary.bestFriend.person.name} · ${summary.bestFriend.relation.friendship}` : "None")}
    ${!person.isChild ? `<button id="openFriendModal" class="wide-button" type="button">View friends (${summary.friendCount})</button>` : ''}
    <h3>About ${person.name}</h3>
    ${field("Gender",person.gender)}
    ${field("Trait",person.trait)}
    ${field("Skill",person.skill)}
    ${person.alive && !person.sick ? field("Health","Healthy") : ""}
    ${person.depressedHours ? field("Hours feeling low",person.depressedHours) : ""}
    ${person.robberyConfidence ? field("Robbery confidence",person.robberyConfidence+"/20") : ""}
    ${!person.isChild ? `<h3>Work and money</h3>
      ${field("Money","$"+Math.floor(person.money))}
      ${job ? field("Shift",job.starts+":00 – "+job.ends+":00") + field("Wage","$"+job.wage+"/hour") : ""}
      ${job && job.nextPromotion ? field("Next role",job.nextPromotion) + field("Days worked",(person.daysWorked || 0)+" / "+(required ?? "—")) : job ? field("Rank","Highest rank") : ""}` : ""}
  `;

  renderResidentHistory(els.personDetails.querySelector("#residentHistory"),state,person);
  showPortrait(els.personDetails.querySelector(".profile-portrait"),person,mood);
  els.personDetails.querySelector('#goFishing')?.addEventListener('click',()=>{
    if (!goFishing(state,person,buildings)) return;
    document.querySelector('#closeDrawer').click();
    followResident(person.id);
    state.walkAlong = false;
    if (!state.running) els.toggleRun.click();
  });
  document.querySelector('#followResident')?.addEventListener('click',()=>{followResident(person.id);document.querySelector('#closeDrawer').click();});
  document.querySelector('#locateResident')?.addEventListener('click',()=>{locateResident(person.id);document.querySelector('#closeDrawer').click();});
  if (!person.isChild) {
    document
      .querySelector("#openFriendModal")
      ?.addEventListener("click", () => openFriendModalFn(person.id));
  }
}

export function renderConversations(state, els) {
  journal.chats(state, els.conversationList);
}

export function renderLog(state, els) {
  els.eventLog.innerHTML = "";
  state.eventLog.forEach((event) => {
    const item = document.createElement("li");
    item.innerHTML = `<strong>${event.stamp}</strong> ${event.message}`;
    els.eventLog.appendChild(item);
  });
}

export function buildRelationshipRow(other, relation, modal) {
  const tags = [
    relation.enemy ? "Enemy" : null,
    relation.couple ? "Couple" : null,
    relation.crush && !relation.couple ? "Crush" : null,
    relation.close ? "Close friend" : null,
    relation.friendship >= gameConfig.friendThreshold && !relation.close && !relation.enemy ? "Friend" : null,
    relation.friendship < gameConfig.friendThreshold && !relation.enemy ? "Acquaintance" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const rowTag = modal ? "button" : "div";
  const actionAttrs = modal ? `type="button" data-select-person="${other.id}"` : "";

  return `
    <${rowTag} class="relation-row ${modal ? "clickable" : ""}" ${actionAttrs}>
      <div>
        <strong>${other.name}</strong>
        <small>${other.gender} · ${tags}</small>
      </div>
      <span>Status: ${other.status}</span>
      <span>Friendship ${relation.friendship}/100</span>
      <div class="mini-meter"><i style="width: ${relation.friendship}%"></i></div>
      <span>Romance ${relation.romance}/100</span>
      <div class="mini-meter romance"><i style="width: ${relation.romance}%"></i></div>
      <span>Conflict ${relation.conflict}/100</span>
      <div class="mini-meter conflict"><i style="width: ${relation.conflict}%"></i></div>
    </${rowTag}>
  `;
}
