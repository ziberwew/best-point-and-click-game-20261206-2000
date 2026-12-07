// Tide puzzle: the dial, its three scattered clues, and the inference that joins them.
// No single source prints the combination: the moon is read from the dusk sky, the shells
// are counted in the tide pool, the tide's height comes from Bram's own words. The chart in
// the hut explains only the relationship — sky, shore, sea — never the values.

import { DIAL, CLUES } from './config.js';

/** A fresh clue record: nothing known yet. */
export function makeClues() {
  return { moon: false, shells: false, tide: false };
}

export function cluesFound(clues) {
  return (clues.moon ? 1 : 0) + (clues.shells ? 1 : 0) + (clues.tide ? 1 : 0);
}

/** Record that the player found clue `id`. Returns the clue's quote (for the toast/echo). */
export function recordTideClue(state, id) {
  const c = state.clues;
  if (c[id]) return null;
  c[id] = true;
  state.flags.stepsDone += 0; // clues are knowledge, not steps; the dial solve is the step.
  return CLUES[id].quote;
}

/** Can the dial even be turned? It answers only to a burning lantern. */
export function canTurnDial(state) {
  return state.flags.lanternLit;
}

/**
 * Turn one dial (0 moon, 1 shells, 2 wave). Returns { solved } and, on solve, sets the
 * tide-returning flags. The check is the story's own: crescent / three / middle.
 */
export function trySetTideDial(state, which) {
  const d = state.dial;
  if (which === 0) d.moon = (d.moon + 1) % DIAL.moon.length;
  if (which === 1) d.shells = (d.shells + 1) % 6;
  if (which === 2) d.wave = (d.wave + 1) % DIAL.wave.length;
  const solved =
    DIAL.moon[d.moon] === DIAL.moonAnswer &&
    d.shells === DIAL.shellsAnswer &&
    DIAL.wave[d.wave] === DIAL.waveAnswer;
  if (!solved) state.flags.dialWrongTurns += 1;
  if (solved) {
    state.flags.dialSolved = true;
    state.flags.tideReturned = true;
    state.flags.gameWon = true;
    state.flags.endTime = state.time;
    state.flags.stepsDone += 1;
    d.open = false;
    state.won = true;
    state.toast = 'The dial clicks home — crescent, three, middle. Far below, the sea turns, and comes home.';
    state.toastUntil = state.time + 6;
  }
  return { solved };
}

/** The clue lines the dial panel shows: found clues as quotes, the rest as "???". */
export function dialClueLines(state) {
  const c = state.clues;
  return [
    c.moon ? `MOON — ${CLUES.moon.quote}` : 'MOON — ??? (look at the dusk sky)',
    c.shells ? `SHELLS — ${CLUES.shells.quote}` : 'SHELLS — ??? (count them in the tide pool)',
    c.tide ? `TIDE — ${CLUES.tide.quote}` : 'TIDE — ??? (ask Old Bram, then read the mark)',
  ];
}
