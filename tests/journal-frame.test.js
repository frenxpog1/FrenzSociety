import { test } from 'node:test';
import assert from 'node:assert/strict';
import { journalFrame } from '../scripts/journal-frame.mjs';

function setup(width = 390, height = 844) {
  const camera = { x: 1240, y: -746, zoom: 8 };
  const drawer = { hidden: false, dataset: { open: 'journal' }, reads: 0,
    getBoundingClientRect() { this.reads++; return { top: height * .44 - 10 }; } };
  const state = { activeChat: { personId: 'a', otherId: 'b' },
    motion: { a: { x: 108, y: 459 }, b: { x: 126, y: 476 } } };
  const frame = journalFrame(camera, drawer);
  function draw(focused = true) {
    frame.draw(state, focused, width, height, 1.36,
      (x,y) => ({ x, y: y + camera.y + 746 }), 100, 100);
  }
  return { camera, drawer, state, frame, draw };
}

test('Moonrise Journal clears the phone sheet once and stays steady through replies and completion', () => {
  const { camera, drawer, state, draw } = setup();
  for (let i = 0; i < 2; i++) {
    const chat = state.activeChat;
    drawer.hidden = false;
    draw();
    const dy = camera.y + 746;
    assert.ok(459 + dy - 36 * 1.36 - 90 >= 76);
    assert.ok(476 + dy < 361 - 14);
    state.activeChat = null;
    draw(false);
    assert.equal(camera.y, -746 + dy);
    assert.equal(drawer.reads, i + 1);
    drawer.hidden = true;
    draw(false);
    assert.deepEqual(camera, { x: 1240, y: -746, zoom: 8 });
    state.activeChat = chat;
  }
});

test('manual camera input wins, while Follow bookmarks and resize use the original composition', () => {
  for (const key of ['x','y','zoom']) {
    const { camera, drawer, draw } = setup();
    draw();
    camera[key] += 1;
    const manual = { ...camera };
    draw();
    drawer.hidden = true;
    draw();
    assert.deepEqual(camera, manual);
  }
  for (const action of ['restore','resize']) {
    const { camera, frame, draw } = setup();
    draw();
    frame[action]();
    assert.equal(camera.y, -746);
  }
});

test('keep desktop, unfocused, historical, offscreen, unobstructed and Follow views intact', () => {
  for (const mode of ['desktop','unfocused','history','offscreen','clear','follow']) {
    const { state, draw, camera } = mode === 'desktop' ? setup(1280,720) : setup();
    if (mode === 'history') state.activeChat = null;
    if (mode === 'offscreen') state.motion.a.x = -20;
    if (mode === 'clear') state.motion.a.y = state.motion.b.y = 290;
    if (mode === 'follow') state.followId = 'other';
    draw(mode !== 'unfocused');
    assert.equal(camera.y, -746, mode);
  }
});

test('moving back from the sheet edge never snaps to the usual map bound', () => {
  const { camera, frame, draw, drawer } = setup();
  draw();
  const start = camera.y;
  camera.y += 30;
  assert.equal(Math.max(frame.lowerLimit(-790), camera.y), start + 30);
  draw();
  drawer.hidden = true;
  draw();
  assert.equal(camera.y, start + 30);
  camera.y = -760;
  assert.equal(frame.lowerLimit(-790), -790);
  camera.y = -900;
  assert.equal(frame.lowerLimit(-790), -790);
});
