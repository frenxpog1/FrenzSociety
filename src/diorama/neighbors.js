// These are pickup players and neighborhood extras, like the door attendant.
// A retired parcel takes its actors with it, including on a restored layout.
import { drawBasketball } from "./dunk.js";
import { drawFootball } from "./football.js";
import { drawBarangay } from "./barangay.js";

export const sites={
  showCourt:    {x:1259,z:305},
  showFootball: {x:1560,z:316},
  showBarangay: {x:1976,z:316},
};
export function drawNeighbors(k,landmarks,visible,time,hour,scale) {
  for (const {id,x,z} of landmarks) {
    if(!Object.hasOwn(sites,id) || !visible(x,z,135)) continue;
    const daylight=hour>=6 && hour<20;
    if (id==="showCourt") drawBasketball(k,x,z,time,scale,hour>=6&&hour<22);
    if (id==="showFootball") drawFootball(k,x,z,time,scale,daylight);
    if (id==="showBarangay" && hour>=6 && hour<21) drawBarangay(k,x,z,time,scale);
  }
}
