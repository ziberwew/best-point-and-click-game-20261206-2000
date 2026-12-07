// Input: mouse + keyboard, with a cursor that says what answers back.
// Click a hotspot to walk there and use it; click an inventory item to select it, then click
// its target; H spends a Tide Sense hint; C listens to the Echo Conch; Esc closes panels.

import { ITEMS } from './config.js';
import { hotspotsFor, clickHotspot, useHint } from './world.js';
import { playConch, chooseOption } from './dialogue.js';
import { useItemOn } from './inventory.js';

/** Convert a client (x, y) into logical 1280x720 coordinates for the canvas. */
export function toLogical(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (clientX - r.left) * (1280 / r.width),
    y: (clientY - r.top) * (720 / r.height),
  };
}

/** The hotspot under a logical point, or null. */
export function hotspotAt(state, x, y) {
  for (const h of hotspotsFor(state)) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

/** Inventory strip geometry (shared with render.js): slot i sits here. */
export function inventorySlot(i) {
  return { x: 470 + i * 62, y: 668, w: 54, h: 44 };
}

export function inventorySlotAt(x, y) {
  for (let i = 0; i < 6; i += 1) {
    const s = inventorySlot(i);
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return i;
  }
  return -1;
}

/** Dialogue option boxes, in the same layout render.js draws. */
export function dialogueOptionAt(state, x, y) {
  if (!state.dialogue.open) return -1;
  const node = state.dialogue.node === 'greet'
    ? { options: [{ label: 'Tell me more.' }] }
    : null;
  const opts = node ? node.options : null;
  return opts ? -1 : -1; // options are resolved in main.js via currentNode; see click handling below.
}

export function makeInput() {
  return { hover: null, hoverLabel: '', mouseX: 0, mouseY: 0 };
}

/** Hover: pick the hotspot (or inventory slot) under the mouse for cursor + label. */
export function updateHover(state, input, x, y) {
  input.mouseX = x;
  input.mouseY = y;
  if (state.dialogue.open || state.dial.open || state.won) {
    input.hover = null;
    input.hoverLabel = '';
    return;
  }
  const h = hotspotAt(state, x, y);
  if (h) {
    input.hover = h;
    // The cursor says what the click WILL DO, not just what the thing is.
    input.hoverLabel = state.inventory.selected
      ? `Use ${ITEMS[state.inventory.selected].name} on ${h.label}`
      : `${h.verb} ${h.label}`;
    return;
  }
  const slot = inventorySlotAt(x, y);
  if (slot >= 0 && state.inventory.items[slot]) {
    input.hover = { id: `inv:${state.inventory.items[slot]}` };
    input.hoverLabel = state.inventory.items[slot] === state.inventory.selected
      ? 'Selected — click a hotspot to use it'
      : `Use ${state.inventory.items[slot]}`;
    return;
  }
  input.hover = null;
  input.hoverLabel = '';
}

/**
 * Handle a click at logical (x, y). Returns true when the click was consumed by UI.
 * Dialogue options and dial buttons are handled by main.js (it owns the layout); here we
 * handle hotspots, inventory selection, and walking.
 */
export function handleClick(state, input, x, y) {
  if (state.dialogue.open || state.dial.open || state.won) return false;
  const slot = inventorySlotAt(x, y);
  if (slot >= 0) {
    const id = state.inventory.items[slot];
    if (id) {
      state.inventory.selected = state.inventory.selected === id ? null : id;
      state.toast = state.inventory.selected
        ? `Holding the ${id}. Click where it belongs.`
        : '';
      state.toastUntil = state.time + 3;
    }
    return true;
  }
  const h = hotspotAt(state, x, y);
  if (h) {
    if (state.inventory.selected) {
      const r = useItemOn(state, state.inventory.selected, h.id);
      state.toast = r.message;
      state.toastUntil = state.time + 5;
      state.inventory.selected = null;
      return true;
    }
    clickHotspot(state, h);
    return true;
  }
  // Empty ground: walk there (only on the shore, where Mara can stroll).
  if (state.scene === 'shore' && y > 520 && y < 700) {
    state.pendingInteract = null;
    state.player.targetX = Math.max(60, Math.min(1220, x));
    state.player.walking = true;
    return true;
  }
  return false;
}

/** Keyboard: H hint, C conch, Esc close, 1-3 dialogue options. */
export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (k === 'escape') {
    if (state.dial.open) { state.dial.open = false; return true; }
    if (state.conchOpen) { state.conchOpen = false; return true; }
    if (state.dialogue.open) { state.dialogue.open = false; state.dialogue.node = null; return true; }
    state.inventory.selected = null;
    return true;
  }
  if (k === 'h' && !state.dialogue.open && !state.dial.open) { useHint(state); return true; }
  if (k === 'c' && !state.dialogue.open) {
    const line = playConch(state);
    state.conchOpen = true;
    state.toast = line ? `The conch whispers: “${line}”` : 'The conch is silent — no words remembered yet. Talk to Bram first.';
    state.toastUntil = state.time + 6;
    return true;
  }
  return false;
}
