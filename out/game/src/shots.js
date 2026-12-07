// The screenshot scenes behind ?shot=play|dialogue|puzzle|end. Each one stages the real game
// state (the same flags, inventory and render path a player reaches) so the frame is what a
// real playthrough looks like, and the same seed always gives the same frame.

import { addItem } from './inventory.js';
import { openBramDialogue, logEcho } from './dialogue.js';

/** Put `world` into the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  const f = world.flags;
  f.startTime = 0;
  if (name === 'dialogue') {
    // Bram recognises the key Mara just found — his memory with a visible consequence.
    f.talkedBram = true;
    f.hasKey = true;
    f.hasShells = true;
    addItem(world.inventory, 'key');
    addItem(world.inventory, 'shells');
    world.player.x = 640;
    openBramDialogue(world);
    f.stepsDone = 2;
    logEcho(world, 'Bram: “The wick burned down to nothing and the oil ran dry the same night.”');
    world.toast = '';
    return { screen: 'play' };
  }
  if (name === 'puzzle') {
    // Lantern lit, all three clues found, dial open one turn from solved: crescent, 2 shells, middle.
    f.talkedBram = true;
    f.hasKey = true;
    f.hutOpen = true;
    f.hasOil = false;
    f.oilFilled = true;
    f.wickFitted = true;
    f.readChart = true;
    f.lanternLit = true;
    f.stepsDone = 7;
    world.clues.moon = true;
    world.clues.shells = true;
    world.clues.tide = true;
    addItem(world.inventory, 'flint');
    addItem(world.inventory, 'conch');
    world.scene = 'lantern';
    world.player.x = 640;
    world.dial.open = true;
    world.dial.moon = 1; // crescent
    world.dial.shells = 2; // one turn from 3
    world.dial.wave = 1; // middle
    world.dial.message = 'Three voices: the moon above, the shells below, the tide itself.';
    return { screen: 'play' };
  }
  if (name === 'end') {
    // The tide is home: full end screen with score and rank.
    f.talkedBram = true;
    f.hasKey = true;
    f.hutOpen = true;
    f.oilFilled = true;
    f.wickFitted = true;
    f.lanternLit = true;
    f.readChart = true;
    f.dialSolved = true;
    f.tideReturned = true;
    f.gameWon = true;
    f.stepsDone = 9;
    f.dialoguesFound = 5;
    f.endTime = 420; // 7 minutes of play
    world.tideLevel = 3;
    world.won = true;
    world.scene = 'shore';
    // Mara left of the results card, Bram right (drawBram moves to 960 when tideReturned).
    world.player.x = 320;
    addItem(world.inventory, 'conch');
    return { screen: 'play' };
  }
  // play (the cover): an ACTION caught mid-flight — Mara at the hut door the moment the
  // rusty key turns it open. Mara SPEAKS the dialogue line herself; hotspots show only
  // their faint dashed outlines (labels appear on hover / Tide Sense), so the scene leads.
  f.talkedBram = true;
  f.hasKey = false;
  f.hasShells = true;
  f.hutOpen = true;
  addItem(world.inventory, 'conch');
  addItem(world.inventory, 'shells');
  world.player.x = 1100;
  f.stepsDone = 4;
  world.toast = 'Mara: “The lock finally gives. The sea is still waiting.”';
  world.toastUntil = 999999;
  logEcho(world, 'Bram: “The key is in the tide pools, among the pale shells.”');
  return { screen: 'play' };
}
