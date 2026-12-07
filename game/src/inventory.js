// Inventory: what Mara carries, what each item can be used on, and the combine/use rules.
// The chain is story-driven on purpose: every use has exactly one sensible target, so the
// puzzle is reading the story, not trying every item on every hotspot.

import { ITEMS } from './config.js';

/** A fresh, empty inventory. */
export function makeInventory() {
  return { items: [], selected: null };
}

export function hasItem(inv, id) {
  return inv.items.includes(id);
}

export function addItem(inv, id) {
  if (!hasItem(inv, id)) inv.items.push(id);
}

export function removeItem(inv, id) {
  inv.items = inv.items.filter((x) => x !== id);
}

export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}

/**
 * Try to use `itemId` on `hotspotId` in `state`. Returns { ok, message } and mutates state
 * on success. The only valid pairs are the story's own: key→hut door, oil→lantern,
 * wick→lantern, flint→lantern (only with oil + wick fitted).
 */
export function useItemOn(state, itemId, hotspotId) {
  const f = state.flags;
  if (itemId === 'key' && hotspotId === 'hutDoor') {
    if (f.hutOpen) return { ok: false, message: 'The hut door is already open.' };
    f.hutOpen = true;
    removeItem(state.inventory, 'key');
    return { ok: true, message: 'The rusty key turns with a salty groan. The hut door swings open.' };
  }
  if (itemId === 'oil' && hotspotId === 'lantern') {
    if (f.oilFilled) return { ok: false, message: 'The lantern reservoir is already full of oil.' };
    f.oilFilled = true;
    removeItem(state.inventory, 'oil');
    return { ok: true, message: 'You pour the whale oil into the reservoir. It glints, ready.' };
  }
  if (itemId === 'wick' && hotspotId === 'lantern') {
    if (f.wickFitted) return { ok: false, message: 'A fresh wick is already fitted.' };
    f.wickFitted = true;
    removeItem(state.inventory, 'wick');
    return { ok: true, message: 'You thread the clean wick through the burner and trim it neat.' };
  }
  if (itemId === 'flint' && hotspotId === 'lantern') {
    if (f.lanternLit) return { ok: false, message: 'The lantern already burns bright.' };
    if (!f.oilFilled) return { ok: false, message: 'No oil in the reservoir — a spark would find nothing to drink.' };
    if (!f.wickFitted) return { ok: false, message: 'No wick fitted — the spark has nothing to catch.' };
    f.lanternLit = true;
    return { ok: true, message: 'The flint strikes — a spark catches the wick, and the Moon Lantern wakes. Light floods the room!' };
  }
  if (itemId === 'conch' && hotspotId === 'bram') {
    return { ok: true, message: 'You hold the conch to Bram’s ear. He chuckles: “It remembers my voice better than I do.”', echo: true };
  }
  if (itemId === 'shells' && hotspotId === 'tideMark') {
    return { ok: true, message: 'You hold the three shells against the post’s notches. Three shells. Three notches. Someone cared about that number.' };
  }
  if (itemId === 'shells' && hotspotId === 'tideDial') {
    return { ok: true, message: 'Three shells in your palm. The shore keeps its count in threes.' };
  }
  return { ok: false, message: `The ${itemName(itemId).toLowerCase()} does nothing here.` };
}

/** Items the player can still find, for the objective line. */
export function missingQuestItems(state) {
  const f = state.flags;
  const need = [];
  if (!f.hasOil && !f.oilFilled) need.push('lamp oil');
  if (!f.hasWick && !f.wickFitted) need.push('a spare wick');
  if (!f.hasFlint) need.push('flint & steel');
  return need;
}
