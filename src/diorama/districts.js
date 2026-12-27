import { marketHall } from "./farmstead.js";
import { formalGarden, glasshouse } from "./conservatory.js";

// The market lane and the eastern winter garden share cast-iron details,
// but their massing, circulation, and skyline are distinct.
// Selection volumes are registered only after the parcel is allocated.
// A new lot naturally removes the corresponding map target on rebuild.
export function landmark(k,id,name,x,z,w,d,h) {
  (k.group.userData.landmarks ??= []).push({id,name,x,z,w,d,h,district:true});
}

export function orchardExchange(k,parcel) {
  // A pair of open sheds serve the western allotments and the orchard.
  for(const [x,east] of [[579,false],[661,true]]) {
    parcel(x,691,80,50,(u,v)=>{
      marketHall(k,u,v,east);
      parcel.trail([u,714],[u,724]);
      landmark(k,"showExchange","Farm market",u,691,78,46,32);
    });
  }
  parcel.trail([516,724],[708,724]);
}

export function botanicalGarden(k,parcel) {
  // This park is replaced as a unit if a building or its entry occupies it.
  return parcel(2049,701,236,303,()=>{
    landmark(k,"showGarden","Botanic Gardens",2049,617,204,100,58);
    landmark(k,"showGarden","Botanic Gardens",2049,748,232,148,3);
    glasshouse(k,2049,617);
    formalGarden(k,2049,748);
    parcel.trail([1918,750],[1934,750]);
    parcel.trail([2049,823],[2049,877]);
    parcel.trail([2049,824],[2103,845],[2188,845],[2216,811],[2216,570],[2186,541],[2049,541],[2049,524]);
  });
}
