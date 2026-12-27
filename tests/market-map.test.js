import test from "node:test";
import assert from "node:assert/strict";
import { buildings } from "../src/constants.js";
import { placementIssue, toPercent } from "../src/layout.js";
import { marketFrontages } from "../src/market-plan.js";
import { pedestrianPath } from "../src/navigation.js";
import { makeKit, release } from "../src/diorama/kit.js";
import { buildLandscape } from "../src/diorama/landscape.js";
import { buildPaths } from "../src/diorama/terrain.js";
import { replacesMarket } from "../src/diorama/market.js";
import { buildCountryRoads } from "../src/diorama/country-roads.js";

function market(map) {
  const landscape = makeKit({}), shops = makeKit({}), signs = [];
  landscape.sign = () => {};
  shops.sign = (x, y, z, w, h, label) => signs.push(label);
  buildLandscape(landscape, map, buildPaths(landscape, map), landscape, shops);
  const group = shops.finish();
  const { bays } = group.userData;
  assert.deepEqual(bays, marketFrontages(map).map(site => site.bounds));
  assert.ok(group.children.length);
  for (const part of group.children) {
    assert.ok(part.instanceMatrix.array.every(Number.isFinite));
    assert.ok(part.instanceColor.array.every(Number.isFinite));
  }
  release(group);
  return {bays, signs};
}

test("a new house on the market corner leaves the bakery and bookshop intact", () => {
  const {bays, signs} = market(buildings);
  assert.deepEqual(signs, ["BAKERY", "BOOKS", "FLOWERS", "GROCER"]);
  const house = {id:"corner", type:"home", ...toPercent(1260,610)};
  assert.equal(placementIssue(house, buildings), null);
  assert.ok(replacesMarket(house, bays));
  assert.equal(replacesMarket({...house, issue:"building"}, bays), false);
  assert.deepEqual(market([...buildings, house]).signs, ["BAKERY", "BOOKS"]);
});

test("walkers use the alley from the school and skirt the shops when going across", () => {
  const alley = pedestrianPath({x:1090,y:510},{x:1090,y:570},buildings);
  assert.ok(alley.every(p => p.x === 1090));
  const path = pedestrianPath({x:970,y:550},{x:1350,y:550},buildings);
  for (let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i];
    for (const {bounds:r} of marketFrontages(buildings)) {
      assert.ok(Math.min(a.x,b.x)>=r.right || Math.max(a.x,b.x)<=r.left ||
        Math.max(a.y,b.y)<=r.top || Math.min(a.y,b.y)>=r.bottom-12);
    }
  }
});

test("all country road bends keep their texture coordinates and face upwards", () => {
  const batches = {};
  buildCountryRoads({box(){}, beam(){}}, id => batches[id] ??= {points:[], uv:[], indices:[]});
  for (const id of ["road", "stone", "brick"]) {
    const {points:p,uv,indices} = batches[id];
    assert.equal(uv.length, p.length/3*2);
    assert.ok(uv.every(Number.isFinite));
    assert.ok(indices.length);
    for (let i=0;i<indices.length;i+=3) {
      const a=3*indices[i], b=3*indices[i+1], c=3*indices[i+2];
      const normalY=(p[b+2]-p[a+2])*(p[c]-p[a]) - (p[b]-p[a])*(p[c+2]-p[a+2]);
      assert.ok(normalY>0, id+" face "+i/3);
    }
  }
});
