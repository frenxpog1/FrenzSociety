import test from 'node:test';
import assert from 'node:assert/strict';
import { drawLighting } from '../src/lighting.js';

test('home lamp waits for arrival, dims for sleepers and disappears under roofs and in daylight', () => {
  const home = {id:'home-1', type:'home', x:50, y:50};
  function lamps(occupants, hour = 1) {
    const result = [];
    const ctx = {
      save(){}, restore(){}, beginPath(){}, fillRect(){}, ellipse(){}, fill(){},
      createRadialGradient(){return {addColorStop(){}};},
      roundRect(){result.push(this.globalAlpha);},
    };
    drawLighting(ctx, {people:[], hour}, [home], occupants && new Map([[home.id, occupants]]));
    return result;
  }
  const sleeper = {person:{alive:true}, pose:'sleeping', atStation:true};
  const awake = {...sleeper, pose:'idle'};
  assert.deepEqual(lamps(null), []);
  assert.deepEqual(lamps([]), []);
  assert.deepEqual(lamps([{...awake, atStation:false}]), []);
  assert.deepEqual(lamps([sleeper], 12), []);
  assert.deepEqual(lamps([sleeper, awake]), [1]);
  const [dim] = lamps([sleeper]);
  assert.ok(dim > 0 && dim < 1);
});
