import {
  refitInspection,
  zoomWorld,
  resetCamera,
  toggleLabels,
  toggleInteriors,
  focusBuilding,
  stopFollowing,
  cancelConstruction,
} from "./world.js";
export function openPanel(name) {
  const drawer = document.querySelector("#drawer");
  drawer.hidden = false;
  document.querySelector(".time-jump").open = false;
  document.querySelector(".map-options").open = false;
  document.querySelectorAll("[data-content]").forEach((el) => (el.hidden = el.dataset.content !== name));
  document.querySelectorAll("[data-panel]").forEach((el) => {
    el.classList.toggle("active", el.dataset.panel === name);
    el.setAttribute("aria-expanded", String(el.dataset.panel === name));
  });
  document.querySelector("#drawerTitle").textContent = {
    person: "Resident profile",
    building: "Building profile",
    residents: "Residents",
    town: "Town almanac",
    build: "Expand your town",
    journal: "Town journal",
    settings: "Settings",
  }[name];
  drawer.dataset.open = name;
  drawer.scrollTop = 0;
}
export function initUI(state) {
  const drawer = document.querySelector("#drawer");
  document.querySelectorAll("[data-panel]").forEach((button) =>
    button.addEventListener("click", () => {
      cancelConstruction();
      if (!drawer.hidden && drawer.dataset.open === button.dataset.panel) close();
      else openPanel(button.dataset.panel);
    }),
  );
  function close() {
    const refit = !drawer.hidden && drawer.dataset.open === "building";
    drawer.hidden = true;
    if (refit) refitInspection();
    document.querySelectorAll("[data-panel]").forEach((el) => {
      el.classList.remove("active");
      el.setAttribute("aria-expanded", "false");
    });
  }
  document.querySelector("#closeDrawer").addEventListener("click", close);
  document.querySelector("#zoomIn").addEventListener("click", () => zoomWorld(1.2));
  document.querySelector("#zoomOut").addEventListener("click", () => zoomWorld(1 / 1.2));
  function returnToTown() {
    close();
    resetCamera();
    document.querySelector(".map-options").open = false;
    document.querySelector("#worldCanvas")?.focus();
  }
  document.querySelector("#resetCamera").addEventListener("click", returnToTown);
  document.querySelector("#backToTown").addEventListener("click", returnToTown);
  document
    .querySelector("#toggleLabels")
    .addEventListener("click", (e) => e.currentTarget.setAttribute("aria-pressed", String(toggleLabels())));
  document
    .querySelector("#toggleInteriors")
    .addEventListener("click", (e) =>
      e.currentTarget.setAttribute("aria-pressed", String(toggleInteriors())),
    );
  document.querySelectorAll("[data-visit]").forEach((button) =>
    button.addEventListener("click", () => {
      cancelConstruction();
      close();
      document.querySelector(".map-options").open = false;
      focusBuilding(button.dataset.visit);
    }),
  );
  document.querySelector("#stopFollowing").addEventListener("click", stopFollowing);
  const jump = document.querySelector(".time-jump"),
    layers = document.querySelector(".map-options");
  document.addEventListener("pointerdown", (e) => {
    if (!jump.contains(e.target)) jump.open = false;
    if (!layers.contains(e.target)) layers.open = false;
  });
  document.querySelectorAll(".jump-menu button").forEach((button) =>
    button.addEventListener("click", () => {
      jump.open = false;
    }),
  );
  layers.addEventListener("toggle", () => {
    if (layers.open) close();
  });
  const speed = document.querySelector("#speedSelect");
  document.querySelectorAll("[data-speed]").forEach((button) => {
    button.addEventListener("click", () => {
      speed.value = button.dataset.speed;
      speed.dispatchEvent(new Event("change"));
      if (!state.running) document.querySelector("#toggleRun").click();
      update();
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelector(".map-options").open = false;
      jump.open = false;
      cancelConstruction();
      close();
      stopFollowing();
    }
    if (
      e.target.closest("input,select,textarea") ||
      !document.querySelector("#eventModal").hidden ||
      !document.querySelector("#friendModal").hidden
    )
      return;
    if (e.key === "Home" && !state.buildMode) {
      e.preventDefault();
      returnToTown();
      return;
    }
    if (e.target.closest("button,summary")) return;
    if (e.code === "Space") {
      e.preventDefault();
      document.querySelector("#toggleRun").click();
    }
  });
  function update() {
    const toggle = document.querySelector("#toggleRun");
    toggle.dataset.paused = String(!state.running);
    toggle.title = state.running ? "Pause (Space)" : "Resume (Space)";
    document.querySelector("#runStatus").textContent = state.running ? "Town is alive" : "Time is paused";
    document.querySelectorAll("[data-speed]").forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(state.running && Number(button.dataset.speed) === state.speed),
      );
    });
  }
  speed.addEventListener("change", () => queueMicrotask(update));
  new MutationObserver(update).observe(document.querySelector("#toggleRun"), {
    childList: true,
  });
  update();
}
