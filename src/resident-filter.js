const $ = selector => document.querySelector(selector);

// Story updates address residents by index, so filter in place even on a
// new simulation tick. Never detach or reorder the matching portraits.
export function filterResidents() {
  const value = $("#residentSearch").value;
  const terms = value.toLowerCase().split(/\s+/).filter(Boolean);
  let matches = 0;
  for (const card of $("#peopleList").children) {
    card.hidden = !terms.every(term => card.dataset.search.includes(term));
    if (!card.hidden) matches++;
  }
  $("#clearResidentSearch").hidden = !value;
  $("#residentEmpty").hidden = matches > 0;
  const count = $("#residentCount");
  if (count.textContent !== String(matches)) {
    count.textContent = String(matches);
    count.setAttribute("aria-label", matches === 1 ? "1 resident" : matches + " residents");
  }
}

export function initResidentSearch() {
  const input = $("#residentSearch");
  function refresh() {
    filterResidents();
    $("#drawer").scrollTop = 0;
  }
  function clear() {
    input.value = "";
    refresh();
    input.focus({preventScroll:true});
  }
  input.addEventListener("input", refresh);
  $("#clearResidentSearch").addEventListener("click", clear);
  input.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (event.isComposing || event.repeat) return event.stopPropagation();
    if (!input.value) return; // A second Escape closes the drawer.
    event.stopPropagation();
    event.preventDefault();
    clear();
  });
}
