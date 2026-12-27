import { buildingBounds, intersects, STREETS, toPixels } from "./layout.js";
import { WORLD } from "./spaces.js";

// The walk from the school stop runs between the bakery and the bookseller.
// All four façades belong to the square, with space for a canopy on the south.
const frontages = [[-44,72], [65,74], [133,62], [198,68]];
export const shopNames = ["BAKERY", "BOOKS", "FLOWERS", "GROCER"];
export function marketFrontages(buildings) {
  return buildings.filter(b => b.type === "square").flatMap(square => {
    const {x,y} = toPixels(square);
    return clearMarketSites(x,y,buildings).map(site => ({...site, square}));
  });
}

export function marketSites(x, y) {
  return frontages.map(([offset,width], index) => {
    const cx = x + offset, cy = y - 102, eastBay = index === 3 ? 8 : 0;
    const bounds = {
      left: cx - width/2, right: cx + width/2 + eastBay,
      top: cy - 20, bottom: cy + 32,
    };
    return { index, x:cx, y:cy, width, bounds };
  });
}

export function clearMarketSites(x, y, buildings) {
  const walls = buildings.map(b => buildingBounds(b, 3));
  return marketSites(x,y).filter(({bounds:b}) => {
    return b.left>=92 && b.right<=WORLD.width && b.top>=0 && b.bottom<=WORLD.height &&
      STREETS.horizontal.every(v => v+STREETS.pavement/2<=b.top || v-STREETS.pavement/2>=b.bottom) &&
      STREETS.vertical.every(v => v+STREETS.pavement/2<=b.left || v-STREETS.pavement/2>=b.right) &&
      !walls.some(wall=>intersects(wall,b));
  });
}
