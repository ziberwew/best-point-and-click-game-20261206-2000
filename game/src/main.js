// TIDEBOUND — main loop. Boots straight into gameplay (no title screen to click past):
// Mara stands on the shore at dusk, the tide out, Old Bram waiting. Click to walk, click a
// glowing hotspot to use it, talk to Bram, solve the tide dial, bring the sea home.

import { FIELD, STEP } from './config.js';
import { makeWorld, step, hotspotsFor } from './world.js';
import { draw } from './render.js';
import { makeInput, toLogical, updateHover, handleClick, handleKey } from './input.js';
import { chooseOption, currentNode } from './dialogue.js';
import { turnDial } from './world.js';
import { stageShot } from './shots.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const world = makeWorld(seed);
const input = makeInput();
// Exposed for play-testing and debugging only; the game never reads it back.
window.__tidebound = world;
window.__tideboundInput = input;
let shot = null;

if (params.get('shot')) {
  shot = stageShot(params.get('shot'), world);
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

/** Dialogue option boxes, matching render.js drawDialogue layout. */
function dialogueOptionAt(x, y) {
  if (!world.dialogue.open) return -1;
  const node = currentNode(world);
  for (let i = 0; i < node.options.length; i += 1) {
    const oy = 542 + i * 28;
    if (oy > 622) continue;
    if (x >= 150 && x <= 1130 && y >= oy && y <= oy + 24) return i;
  }
  return -1;
}

/** Dial columns, matching render.js drawDial layout. */
function dialAt(x, y) {
  if (!world.dial.open) return -1;
  if (y < 300 || y > 438) return -1;
  if (x >= 400 && x <= 540) return 0;
  if (x >= 570 && x <= 710) return 1;
  if (x >= 740 && x <= 880) return 2;
  return -1;
}

canvas.addEventListener('mousemove', (e) => {
  const p = toLogical(canvas, e.clientX, e.clientY);
  updateHover(world, input, p.x, p.y);
  canvas.style.cursor = input.hover ? 'pointer' : 'default';
});

canvas.addEventListener('click', (e) => {
  ensureAudio();
  const p = toLogical(canvas, e.clientX, e.clientY);
  if (world.dialogue.open) {
    const opt = dialogueOptionAt(p.x, p.y);
    if (opt >= 0) {
      sfx.click();
      chooseOption(world, opt);
    }
    return;
  }
  if (world.dial.open) {
    const d = dialAt(p.x, p.y);
    if (d >= 0) {
      sfx.dial();
      turnDial(world, d);
      if (world.flags.dialSolved) sfx.solve();
    }
    return;
  }
  if (world.won && world.tideLevel >= 3) return; // end screen: R restarts.
  const used = handleClick(world, input, p.x, p.y);
  if (used) sfx.click();
});

window.addEventListener('keydown', (e) => {
  if (world.dialogue.open && ['1', '2', '3'].includes(e.key)) {
    const i = Number(e.key) - 1;
    if (currentNode(world).options[i]) {
      sfx.click();
      chooseOption(world, i);
    }
    return;
  }
  if (e.key.toLowerCase() === 'r' && world.won) {
    location.reload();
    return;
  }
  if (e.key.toLowerCase() === 'm') {
    import('./audio.js').then((a) => a.toggleMute());
    return;
  }
  handleKey(world, e.key);
});

// Status line for screen readers, updated on the objective.
function announce() {
  const obj = world.scene === 'shore' ? 'The Shore' : world.scene === 'hut' ? 'Keeper’s Hut' : 'Lantern Room';
  statusEl.textContent = `Tidebound: ${obj}. ${world.flags.tideReturned ? 'The tide is home.' : 'The tide has stopped. Restore the Moon Lantern.'}`;
}
announce();

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    step(world, STEP);
    acc -= STEP;
  }
  draw(ctx, world, input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
