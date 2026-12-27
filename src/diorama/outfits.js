// Clothes for the day and the hour. Uniforms, party clothes and ceremony
// clothes come first. Nothing is saved: the same day always gives the same outfit.
const everyday = [
  ["#efe3cb", "#a5764c", "#3b4a5c"], ["#7fa7a0", "#3f6c69", "#4b4038"], ["#c9574a", "#8b332d", "#33404d"],
  ["#8fa9c9", "#4c6a92", "#58503f"], ["#e6b95c", "#a67a2c", "#2f3d49"], ["#a7b989", "#657a4b", "#3f3a35"],
  ["#d99c86", "#a0604c", "#40506a"], ["#f3efe6", "#6f8792", "#5b6a58"], ["#9b7fa8", "#654c74", "#363b48"],
];
const sleepwear = [["#b9cde0", "#8fa8c4"], ["#efc9c4", "#d39d98"], ["#cfe0c8", "#a2bd9b"], ["#e9dcb8", "#c6b283"], ["#cfc4e2", "#a698c4"]];

export function dressFor(a, p, state, asleep) {
  if (a.role !== "resident" || !Number.isFinite(state.day)) return a;
  const inside = p.locationId === p.homeId && p.homeId != null && ["At home", "Sleeping"].includes(p.status);
  const night = state.hour >= 21 || state.hour < 6;
  if (asleep || (inside && night)) {
    const [shirt, shade] = sleepwear[a.seed % sleepwear.length];
    return { ...a, shirt, shirtShade: shade, trousers: shade, coat: null, jacket: false, barehanded: true };
  }
  // Wear the signature outfit every third day, and something else between.
  const turn = (state.day + a.seed) % 3;
  if (!turn) return inside ? { ...a, barehanded: true } : a;
  const [shirt, shirtShade, trousers] = everyday[((a.seed >>> 9) + state.day * 4) % everyday.length];
  return { ...a, shirt, shirtShade, trousers, coat: null, jacket: turn === 2 && !inside, barehanded: inside };
}
