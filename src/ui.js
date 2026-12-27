import { drawResidentPortrait } from "./diorama/portrait.js";
import { createPeople } from "./people.js";
import {
  refitInspection, zoomWorld, resetCamera, visitDistrict, toggleLabels, toggleInteriors,
  focusBuilding, stopFollowing, cancelConstruction, returnView
} from "./world.js";
import { viewSpeed } from "./observation.js";
import { renderCatalog } from "./diorama/catalog.js";
import { initResidentSearch } from "./resident-filter.js";

const $ = selector => document.querySelector(selector);
const panels = {scenes:"Scenes",person:"Profile", building:"Building", residents:"Residents", town:"Town", build:"Build", journal:"Journal", settings:"Settings"};
let previousFocus;

export function openPanel(name) {
  const drawer = $("#drawer");
  if (drawer.hidden) previousFocus = document.activeElement;
  drawer.hidden = false;
  $(".time-jump").open = false;
  $(".map-options").open = false;
  document.querySelectorAll("[data-content]").forEach(el => el.hidden = el.dataset.content !== name);
  const tool = ({ person:"residents", building:"town" })[name] ?? name;
  document.querySelectorAll("[data-panel]").forEach(el => {
    el.classList.toggle("active", el.dataset.panel === tool);
    el.setAttribute("aria-expanded", String(el.dataset.panel === tool));
  });
  $("#drawerTitle").textContent = panels[name];
  $("#backResidents").hidden = name !== "person";
  drawer.dataset.open = name;
  if (name === "build") renderCatalog();
  drawer.scrollTop = 0;
  $("#closeDrawer").focus({preventScroll:true});
}

export function exitCinema(state) {
  state.cinematic = false;
  document.body?.classList.remove("cinematic");
}
export function initUI(state) {
  initResidentSearch();
  const drawer = $("#drawer"), jump = $(".time-jump"), layers = $(".map-options");
  function close() {
    if (drawer.hidden) return;
    const refit = drawer.dataset.open === "building";
    drawer.hidden = true;
    if (refit) refitInspection();
    document.querySelectorAll("[data-panel]").forEach(el => {
      el.classList.remove("active");
      el.setAttribute("aria-expanded","false");
    });
    if (previousFocus?.isConnected && previousFocus.getClientRects().length)
      previousFocus.focus({preventScroll:true});
    else $("#worldCanvas")?.focus();
    previousFocus = null;
  }
  document.querySelectorAll("[data-panel]").forEach(button =>
    button.addEventListener("click", () => {
      cancelConstruction();
      if (!drawer.hidden && drawer.dataset.open === button.dataset.panel) close();
      else openPanel(button.dataset.panel);
    })
  );
  // The cast belongs to the practice scenes. A long-running town may have
  // different names, different jobs or no surviving founding residents.
  let cast;
  $('[data-panel="scenes"]').addEventListener("click",()=>{
    if (cast || drawer.hidden) return;
    cast = createPeople(15);
    document.querySelectorAll("[data-cast]").forEach(link=>{
      const person = cast[Number(link.dataset.cast)-1];
      const key = new URL(link.href).searchParams.get("scene");
      const status = {patrol:"On Patrol",transport:"On Patrol",kitchen:"Working",memorial:"Mourning",wedding:"Getting Married"}[key];
      drawResidentPortrait(link.querySelector("canvas"),{...person,status:status || "At home",
        ageDays:key==="memorial" ? 76*365 : person.ageDays},key==="call" ? "nervous" : null);
    });
  });
  $("#closeDrawer").addEventListener("click",close);
  $("#backResidents").addEventListener("click",()=>openPanel("residents"));
  $("#zoomIn").addEventListener("click",()=>zoomWorld(1.2));
  $("#zoomOut").addEventListener("click",()=>zoomWorld(1/1.2));
  function closeMap() {
    layers.open = false;
    layers.querySelector("summary")?.focus({preventScroll:true});
  }
  $("#closeMap").addEventListener("click",closeMap);
  function home() {
    close();
    layers.open = false;
    resetCamera();
    $("#worldCanvas")?.focus();
  }
  for (const id of ["showTown","showQuay","showGarden","showMill","showHomes","showMarket","showCourt","showFootball","showBarangay"]) {
    $("#"+id).addEventListener("click",()=>{
      cancelConstruction();
      close();
      layers.open = false;
      visitDistrict(id);
    });
  }
  $("#resetCamera").addEventListener("click",home);
  $("#backToTown").addEventListener("click",home);
  $("#returnView").addEventListener("click",()=>{ close(); returnView(); });
  $("#toggleLabels").addEventListener("click", e=>e.currentTarget.setAttribute("aria-pressed", String(toggleLabels())));
  $("#toggleInteriors").addEventListener("click", e=>e.currentTarget.setAttribute("aria-pressed",String(toggleInteriors())));
  document.querySelectorAll("[data-visit]").forEach(button =>
    button.addEventListener("click",()=>{
      cancelConstruction();
      close();
      layers.open = false;
      focusBuilding(button.dataset.visit);
    })
  );
  $("#stopFollowing").addEventListener("click",stopFollowing);
  document.addEventListener("pointerdown",e=>{
    if (!jump.contains(e.target)) jump.open = false;
    if (!layers.contains(e.target)) layers.open = false;
  });
  document.querySelectorAll(".jump-menu button").forEach(button=>button.addEventListener("click",()=>{
    jump.open = false;
    jump.querySelector("summary").focus();
  }));
  layers.addEventListener("toggle",()=>{
    if (!layers.open) return;
    close();
    jump.open = false;
    $(".map-options-panel").scrollTop = 0;
  });
  jump.addEventListener("toggle",()=>{if(jump.open) layers.open=false;});
  const speed = $("#speedSelect");
  document.querySelectorAll("[data-speed]").forEach(button=>{
    button.addEventListener("click",()=>{
      speed.value = button.dataset.speed;
      speed.dispatchEvent(new Event("change"));
      if (!state.running) $("#toggleRun").click();
      update();
    });
  });
  function cinema(on) {
    if (state.buildMode) return;
    close();
    layers.open = jump.open = false;
    state.cinematic = on;
    document.body?.classList.toggle("cinematic",on);
    $("#worldCanvas")?.focus();
  }
  $("#cinematic").addEventListener("click",()=>cinema(true));
  document.addEventListener("keydown",e=>{
    const modal = !$("#eventModal").hidden ? $("#eventModal") : !$("#friendModal").hidden ? $("#friendModal") : null;
    if (modal) {
      if (e.key==="Tab") {
        const buttons = [...modal.querySelectorAll("button:enabled")];
        if (!buttons.length) return e.preventDefault();
        if (e.shiftKey && document.activeElement===buttons[0] || !e.shiftKey && document.activeElement===buttons.at(-1)) {
          e.preventDefault();
          buttons[e.shiftKey ? buttons.length-1 : 0].focus();
        }
      }
      return;
    }
    if (e.key==="Escape") {
      if (state.cinematic) cinema(false);
      else if (layers.open || jump.open) {
        const menu = layers.open ? layers : jump;
        menu.open = false;
        menu.querySelector("summary").focus();
      } else if (!$("#newTownConfirm").hidden) $("#cancelNewTown").click();
      else if (state.buildMode) cancelConstruction();
      else if (!drawer.hidden) close();
      else stopFollowing();
      return;
    }
    if (e.target.closest("input,select,textarea") || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.code==="KeyM" && !e.repeat && !state.cinematic) {
      if (layers.open) closeMap();
      else {
        close();
        layers.open = true;
        $("#miniMap").focus({preventScroll:true});
      }
    }
    if (e.code==="KeyC" && !e.repeat) cinema(!state.cinematic);
    if (e.key==="Home" && !state.buildMode && !drawer.contains(e.target)) {
      e.preventDefault();
      home();
    }
    if (e.code==="Space" && !e.target.closest("button,summary") && !e.repeat) {
      e.preventDefault();
      $("#toggleRun").click();
    }
  });
  function update() {
    const toggle = $("#toggleRun");
    toggle.dataset.paused = String(!state.running);
    toggle.title = state.running ? "Pause (Space)" : "Resume (Space)";
    toggle.setAttribute("aria-label",state.running ? "Pause" : "Resume");
    $("#runStatus").textContent = state.running ? "Running" : "Paused";
    $("#currentSpeed").textContent = viewSpeed(state) + "×";
    document.querySelectorAll("[data-speed]").forEach(button=>
      button.setAttribute("aria-pressed",String(Number(button.dataset.speed)===viewSpeed(state))));
  }
  speed.addEventListener("change",()=>queueMicrotask(update));
  new MutationObserver(update).observe($("#toggleRun"),{childList:true});
  update();
}
