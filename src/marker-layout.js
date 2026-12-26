// Same CSS pixels as the canvas hit regions and .live-marker in modern.css.
// Keep speech attached to its speaker. Move the whole button, including its
// transparent tap padding, without measuring or reflowing the DOM.
const width = 76, height = 44, gap = 8;
export function placeMarker(point, occupied, previousSide) {
  const { x, y, width:w, height:h } = point;
  if (x < 0 || x > w || y < 13 || y > h || w < width + 12) return null;
  const left = Math.max(6, Math.min(w-width-6, Math.round(x-width/2)));
  const top = Math.max(72, Math.min(h-height-8, Math.round(y-height-4)));
  const fits = (a,b) => a >= 6 && a+width <= w-6 && b >= 72 && b+height <= h-8 &&
    !occupied.some(r=> a < r.x+r.width+gap && a+width+gap > r.x &&
                        b < r.y+r.height+gap && b+height+gap > r.y);
  const box = (x,y,side) => ({x,y,width,height,side});
  if (fits(left,top)) return box(left,top,'anchor');

  // Keep the pin above the line during a glide. Only move sideways if the
  // clock leaves too little headroom. Break ties with the last valid side.
  let best = null, cost = Infinity;
  function tryAt(a,b,side) {
    if (!fits(a,b)) return;
    const d = Math.abs(a-left)+Math.abs(b-top) + (side==='above'?0:32)
      + (previousSide && previousSide!==side ? 12 : 0);
    if (d < cost) { best = box(a,b,side); cost = d; }
  }
  for (const r of occupied) {
    tryAt(left, r.y-gap-height,'above');
    tryAt(r.x+r.width+gap,top,'right');
    tryAt(r.x-gap-width,top,'left');
  }
  // Near the top on phones neither side may fit. Leave room for the
  // speaker's head and point back up toward the scene.
  if (!best) {
    for (const r of occupied) tryAt(left, Math.max(Math.round(y)+30,r.y+r.height+gap),'below');
  }
  return best;
}
