import { buildingBounds, intersects } from "./layout.js";

// These secondary streets are pedestrian-only. They link front gates to
// one another and to the pavements, without adding lanes to the bus route.
const lanes = [
  [[104,219],[330,219],[596,219],[710,219]],
  [[330,219],[330,425]],
  [[810,215],[970,215],[1250,215],[1350,215]],
  [[1450,404],[1660,404],[1870,404],[1870,425]],
  [[1870,404],[1870,236],[2004,236]],
  [[302,520],[302,750],[430,750],[516,750],[516,883]],
  [[1450,750],[1730,750],[1870,750],[1920,750]],
  [[1870,520],[1870,750],[1870,882]],
  [[104,1240],[290,1240],[430,1240],[650,1240],[710,1240]],
  [[812,1196],[970,1196],[1080,1196],[1210,1196],[1350,1196]],
  [[970,1196],[970,1390],[1070,1390],[1180,1390],[1350,1390]],
  [[1180,1390],[1180,1196]],
  [[1450,1240],[1660,1240],[1770,1240],[1970,1240],[2080,1240]],
  [[1770,1240],[1770,974]],
];

// Omit only the occupied sections when the player builds across a lane.
// The planner, minimap, and both renderers share the remaining geometry.
export function publicWalks(buildings) {
  const lots = buildings.map(b => buildingBounds(b,3)), walks = [];
  for (const route of lanes) {
    let current = null;
    for (let i=1;i<route.length;i++) {
      const [x,z] = route[i-1], [u,v] = route[i];
      const segment = {left:Math.min(x,u)-9,right:Math.max(x,u)+9,
        top:Math.min(z,v)-9,bottom:Math.max(z,v)+9};
      if (lots.some(r => intersects(segment,r))) {
        current = null;
        continue;
      }
      if (!current) {
        current = [route[i-1]];
        walks.push(current);
      }
      current.push(route[i]);
    }
  }
  return walks;
}
