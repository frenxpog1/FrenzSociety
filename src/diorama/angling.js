import { biteAt } from "../fishing.js";
const clamp = n => Math.min(1,Math.max(0,n));
const smooth = n => {const u=clamp(n);return u*u*(3-2*u);};

// Used by the 2D map. The rod pivots through the hands, bends at the tip and pulls the physical
// end of the line up out of the water. The catch roll belongs to the visit.
export function castAt(trip,scale=1) {
  const t=trip.elapsed, cast=smooth((t-.25)/.94), pull=smooth((t-biteAt)/2.55);
  const dip=Math.sin(t*2.2);
  const bend=(1-cast)*.29+pull*.57;
  const pitch=1.34-1.09*cast+.97*pull+.045*dip;
  const handle = [.69,12.17+.31*dip+1.38*pull,3.67];
  function rod(n) {
    const theta=pitch-bend*Math.max(0,n)**2;
    return [handle[0],handle[1]+Math.sin(theta)*n*21,handle[2]+Math.cos(theta)*n*21];
  }
  const tip=rod(1), travel=smooth((t-.51)/1.33);
  const lineDepth=(1-travel)*6+travel*(tip[1]+2.28/scale);
  const end=[handle[0]+.55*Math.sin(t*1.6),tip[1]-lineDepth*(1-pull)-pull*(tip[1]-11.2),
    tip[2]+(1-pull)*travel*8.65-pull*10.18];
  const knot=[handle[0]-.5,(tip[1]+end[1])/2-.71,(tip[2]+end[2])/2];
  return {rod,cast,pull,handle,tip,travel,end,knot};
}

// The 3D view performs a longer version of the same visit.
export { anglerBody, anglingPose } from "./fishing-motion.js";
