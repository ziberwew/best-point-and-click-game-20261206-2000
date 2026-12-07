// World: the game state, the three scenes and their hotspots, the puzzle chain, and the
// living tide. Every interaction goes through here; rendering only draws what this says.

import { FIELD, PLAYER } from './config.js';
import { addItem, hasItem, useItemOn, missingQuestItems } from './inventory.js';
import { openBramDialogue, logEcho } from './dialogue.js';
import { mulberry32 } from './random.js';
import { makeClues, recordTideClue, trySetTideDial } from './tide-puzzle.js';
import { calculateFinalScore } from './scoring.js';

/** All flags the story tracks, in one place. */
export function makeFlags() {
  return {
    talkedBram: false,
    hasKey: false,
    hasConch: false,
    hasShells: false,
    hutOpen: false,
    hasOil: false,
    hasWick: false,
    hasFlint: false,
    readChart: false,
    oilFilled: false,
    wickFitted: false,
    lanternLit: false,
    dialSolved: false,
    dialWrongTurns: 0, // wrong dial turns so far — Bram notices when it grows.
    tideReturned: false,
    gameWon: false,
    hintsUsed: 0,
    hintsLeft: 3,
    dialoguesFound: 0,
    stepsDone: 0,
    startTime: 0,
    endTime: 0,
  };
}

/** A fresh world: Mara on the shore at dusk, the tide out, the lantern dark. */
export function makeWorld(seed = 7) {
  const rng = mulberry32(seed);
  // Deterministic decoration: gull positions, shell sparkles, wave phases.
  const gulls = [];
  for (let i = 0; i < 5; i += 1) gulls.push({ x: 120 + rng() * 1040, y: 70 + rng() * 120, s: 0.7 + rng() * 0.6, p: rng() * 6.28 });
  const sparkles = [];
  for (let i = 0; i < 26; i += 1) sparkles.push({ x: 40 + rng() * 1200, y: 520 + rng() * 150, p: rng() * 6.28 });
  return {
    seed,
    rng,
    gulls,
    sparkles,
    scene: 'shore',
    time: 0,
    scoreTime: 0, // the clock the score reads: it stops while a dialogue or panel is open.
    tideLevel: 0, // 0 = out, 1..3 = rising, 3 = home
    tideAnim: 0,
    beamAngle: 0,
    clues: makeClues(),
    player: { x: PLAYER.startX, y: PLAYER.startY, targetX: null, walking: false, dir: 1, bob: 0 },
    flags: makeFlags(),
    inventory: { items: [], selected: null },
    dialogue: { open: false, node: null, asked: [], shown: [], echoLog: [], greeting: null, promise: null },
    dial: { moon: 0, shells: 0, wave: 0, open: false, message: '' },
    toast: '',
    toastUntil: 0,
    hintGlowUntil: 0,
    conchOpen: false,
    pendingInteract: null,
    won: false,
  };
}

/** Hotspots of the current scene: id, rect, label, and what happens on click. */
export function hotspotsFor(state) {
  const f = state.flags;
  if (state.scene === 'shore') {
    const list = [
      { id: 'tidepool', x: 90, y: 560, w: 190, h: 90, label: 'Tide Pool', verb: 'Look' },
      { id: 'boat', x: 880, y: 520, w: 230, h: 110, label: 'Old Rowboat', verb: 'Look' },
      { id: 'hutDoor', x: 1085, y: 430, w: 90, h: 130, label: f.hutOpen ? 'Keeper’s Hut (open)' : 'Keeper’s Hut (locked)', verb: f.hutOpen ? 'Enter' : 'Unlock' },
      { id: 'bram', x: 700, y: 470, w: 80, h: 130, label: 'Old Bram', verb: 'Talk' },
      { id: 'lighthouse', x: 150, y: 180, w: 110, h: 330, label: 'Lighthouse', verb: 'Climb' },
      { id: 'duskSky', x: 950, y: 270, w: 120, h: 110, label: 'Dusk Sky', verb: 'Watch' },
      { id: 'tideMark', x: 320, y: 460, w: 60, h: 120, label: 'Tide-Mark Post', verb: 'Read' },
      { id: 'conchRock', x: 420, y: 585, w: 80, h: 55, label: 'Singing Rock', verb: 'Listen' },
    ];
    return list;
  }
  if (state.scene === 'hut') {
    return [
      { id: 'oilCan', x: 480, y: 420, w: 120, h: 90, label: 'Lamp Oil', verb: 'Take' },
      { id: 'wickShelf', x: 820, y: 300, w: 150, h: 70, label: 'Shelf — Spare Wick', verb: 'Take' },
      { id: 'tideChart', x: 180, y: 220, w: 170, h: 130, label: 'Tide Chart', verb: 'Read' },
      { id: 'hutExit', x: 590, y: 480, w: 110, h: 120, label: 'Back to the Shore', verb: 'Leave' },
    ];
  }
  // lantern room
  return [
    { id: 'lantern', x: 560, y: 180, w: 160, h: 260, label: f.lanternLit ? 'Moon Lantern (burning)' : 'Moon Lantern (dark)', verb: f.lanternLit ? 'Admire' : 'Light' },
    { id: 'tideDial', x: 900, y: 300, w: 220, h: 200, label: 'Tide Dial', verb: 'Turn' },
    { id: 'lanternWindow', x: 180, y: 200, w: 220, h: 200, label: 'Window — the Sea', verb: 'Look' },
    { id: 'lanternExit', x: 590, y: 520, w: 110, h: 100, label: 'Down to the Shore', verb: 'Leave' },
  ];
}

/** Walk Mara toward x; when she arrives, run the queued interaction. */
export function walkTo(state, x) {
  state.player.targetX = Math.max(60, Math.min(FIELD.width - 60, x));
  state.player.walking = true;
}

function arrive(state) {
  state.player.walking = false;
  state.player.targetX = null;
  const job = state.pendingInteract;
  state.pendingInteract = null;
  if (job) interactNow(state, job);
}

export function step(state, dt) {
  state.time += dt;
  // The score clock stops while the player reads a dialogue or a panel — reading is
  // never punished.
  if (!state.dialogue.open && !state.dial.open && !state.won) state.scoreTime += dt;
  const p = state.player;
  if (p.walking && p.targetX !== null) {
    const dx = p.targetX - p.x;
    const stepLen = PLAYER.speed * dt;
    if (Math.abs(dx) <= stepLen) {
      p.x = p.targetX;
      p.bob = 0;
      arrive(state);
    } else {
      p.x += Math.sign(dx) * stepLen;
      p.dir = Math.sign(dx);
      p.bob += dt * 14;
    }
  }
  // The tide creeps home once the dial is solved; the beam sweeps once lit.
  if (state.flags.dialSolved && state.tideLevel < 3) {
    state.tideAnim += dt;
    if (state.tideAnim > 1.2) { state.tideAnim = 0; state.tideLevel += 1; }
  }
  if (state.flags.lanternLit) state.beamAngle += dt * 0.35;
  if (state.toast && state.time > state.toastUntil) state.toast = '';
}

/** Click a hotspot: walk there first, then interact (classic point-and-click pacing). */
export function clickHotspot(state, hotspot) {
  if (state.dialogue.open || state.dial.open) return;
  state.pendingInteract = hotspot.id;
  walkTo(state, hotspot.x + hotspot.w / 2);
}

/** The interaction itself, run when Mara arrives. Returns nothing; sets toast/dialogue. */
export function interactNow(state, id) {
  const f = state.flags;
  const say = (msg, secs = 4) => { state.toast = msg; state.toastUntil = state.time + secs; };
  const stepDone = () => { f.stepsDone += 1; };

  if (state.scene === 'shore') {
    if (id === 'bram') {
      openBramDialogue(state);
      f.dialoguesFound += 1;
      return;
    }
    if (id === 'tidepool') {
      if (!f.hasKey) {
        f.hasKey = true; f.hasShells = true; stepDone();
        addItem(state.inventory, 'key');
        addItem(state.inventory, 'shells');
        const clue = recordTideClue(state, 'shells');
        say('Among the pale shells: a rusty key! And three shells — the shore’s own count.');
        logEcho(state, 'Bram: “Look for the pale shells. The sea always leaves a clue where it took something.”');
        if (clue) logEcho(state, clue);
      } else if (!f.hasConch) {
        say('The pool is quiet now. Something glints deeper — a conch, humming faintly.');
        f.hasConch = true; stepDone();
        addItem(state.inventory, 'conch');
        say('You take the Echo Conch. It replays words already spoken — press C to listen.');
      } else {
        say('The tide pool mirrors the dusk sky. The sea will return soon, you hope.');
      }
      return;
    }
    if (id === 'boat') {
      if (!f.hasFlint) {
        f.hasFlint = true; stepDone();
        addItem(state.inventory, 'flint');
        say('Under the old boat’s bench: flint and steel, wrapped in oilcloth. The spark!');
      } else {
        say('The old rowboat waits for the tide. Soon, old friend. Soon.');
      }
      return;
    }
    if (id === 'hutDoor') {
      if (!f.hutOpen) {
        if (hasItem(state.inventory, 'key')) {
          const r = useItemOn(state, 'key', 'hutDoor');
          say(r.message); stepDone();
          state.scene = 'hut';
          state.player.x = 640; state.player.targetX = null; state.player.walking = false;
        } else say('Locked. The key must be somewhere in the tide pools — Bram said to look among the pale shells.');
      } else {
        state.scene = 'hut';
        state.player.x = 640; state.player.targetX = null; state.player.walking = false;
      }
      return;
    }
    if (id === 'lighthouse') {
      state.scene = 'lantern';
      state.player.x = 640; state.player.targetX = null; state.player.walking = false;
      say('You climb the winding stair. Salt, brass, and the smell of old oil.');
      return;
    }
    if (id === 'duskSky') {
      const clue = recordTideClue(state, 'moon');
      if (clue) {
        say('A thin crescent hangs over the bay. The moon the tide listens to — noted.', 5);
        logEcho(state, clue);
      } else {
        say('The crescent moon watches the bay. It has not moved since the tide left.');
      }
      return;
    }
    if (id === 'tideMark') {
      // The inference moment: Bram said "the mark where the gulls rest" — the post shows
      // which notch that is. Reading it IS the tide clue.
      const clue = recordTideClue(state, 'tide');
      if (clue) {
        say('A tide-mark post, three notches: low, middle, high. A white gull feather is tied to the MIDDLE notch — the mark where the gulls rest.', 6);
        logEcho(state, clue);
      } else {
        say('The tide-mark post: low, middle, high. The white feather still marks the middle notch.');
      }
      return;
    }
    if (id === 'conchRock') {
      if (f.hasConch) {
        const line = state.dialogue.echoLog[0];
        say(line ? `The conch whispers: “${line}”` : 'The conch hums, but it has nothing to replay yet.');
      } else {
        say('A rock that hums when the wind finds it. A conch lies half-buried beside it.');
        f.hasConch = true; stepDone();
        addItem(state.inventory, 'conch');
      }
      return;
    }
  }

  if (state.scene === 'hut') {
    if (id === 'oilCan') {
      if (!f.hasOil && !f.oilFilled) {
        f.hasOil = true; stepDone();
        addItem(state.inventory, 'oil');
        say('You take the lamp oil — a full can, thick and clear.');
      } else say('The oil can is empty now. The lantern drinks what you poured.');
      return;
    }
    if (id === 'wickShelf') {
      if (!f.hasWick && !f.wickFitted) {
        f.hasWick = true; stepDone();
        addItem(state.inventory, 'wick');
        say('A spare wick, wound tight. Bram wound this one himself, years ago.');
      } else say('The shelf holds jars of nails and twine. Nothing else you need.');
      return;
    }
    if (id === 'tideChart') {
      f.readChart = true; stepDone();
      logEcho(state, 'Tide chart: “The dial listens to three voices — the MOON above, the SHELLS below, the TIDE itself. Match each to its mark.”');
      say('The tide chart, in Bram’s hand: “The dial listens to three voices — the moon above, the shells below, the tide itself.” No numbers. You must listen yourself.', 6);
      return;
    }
    if (id === 'hutExit') {
      state.scene = 'shore';
      state.player.x = 1120; state.player.targetX = null; state.player.walking = false;
    }
    return;
  }

  // lantern room
  if (id === 'lantern') {
    if (f.lanternLit) { say('The Moon Lantern burns steady and gold. Its light reaches the horizon.'); return; }
    if (state.inventory.selected) {
      const r = useItemOn(state, state.inventory.selected, 'lantern');
      say(r.message, 5);
      if (r.ok) stepDone();
      state.inventory.selected = null;
      return;
    }
    if (!f.oilFilled) say('The reservoir is dry. It needs lamp oil first — then a wick, then a spark.');
    else if (!f.wickFitted) say('Oil glints in the reservoir. It needs a fresh wick before a spark means anything.');
    else say('Oil and wick, ready. It needs a spark — flint and steel.');
    return;
  }
  if (id === 'tideDial') {
    if (!f.lanternLit) { say('The dial is cold and stiff. Bram said: light the lamp first — the dial answers only to a burning lantern.'); return; }
    if (f.dialSolved) { say('The dial holds its setting: crescent, three, middle. The sea is coming home.'); return; }
    state.dial.open = true;
    state.dial.message = f.readChart
      ? 'Three voices: the moon above, the shells below, the tide itself.'
      : 'Three dials: moon, shells, tide. Something in this lighthouse knows the answer — the chart, the sky, Bram.';
    return;
  }
  if (id === 'lanternWindow') {
    if (f.tideReturned) say('From up here the sea glitters all the way home. Saltwhistle is saved.');
    else if (f.lanternLit) say('The beam sweeps the dark water. Below, the sand still waits — the dial, Mara. Set the dial.');
    else say('Below, the bay lies flat and grey, the boats stranded. The lantern must burn first.');
    return;
  }
  if (id === 'lanternExit') {
    state.scene = 'shore';
    state.player.x = 210; state.player.targetX = null; state.player.walking = false;
  }
}

/** Turn a dial (0 moon, 1 shells, 2 wave). Delegates to the tide puzzle module. */
export function turnDial(state, which) {
  return trySetTideDial(state, which);
}

/** Spend one Tide Sense hint: hotspots glow, and the hint says the explicit next step. */
export function useHint(state) {
  if (state.flags.hintsLeft <= 0) {
    state.toast = 'No Tide Sense left. Trust your eyes, Mara.';
    state.toastUntil = state.time + 3;
    return false;
  }
  state.flags.hintsLeft -= 1;
  state.flags.hintsUsed += 1;
  state.hintGlowUntil = state.time + 4;
  state.toast = `Tide Sense: ${hintGuidance(state)}`;
  state.toastUntil = state.time + 5;
  return true;
}

/** The explicit next step — only ever spoken by a spent hint, never by the objective. */
export function hintGuidance(state) {
  const f = state.flags;
  if (f.tideReturned) return 'The tide is home. Enjoy it.';
  if (f.lanternLit) {
    if (!state.clues.moon) return 'Look at the dusk sky — the moon tells one third of the dial.';
    if (!state.clues.shells) return 'Count the pale shells in the tide pool — the shore tells one third.';
    if (!state.clues.tide) return 'Read the tide-mark post by the water — the gulls mark one third.';
    return 'Set the dial: the moon, the shells, and the mark where the gulls rest.';
  }
  if (!f.oilFilled) return f.hasOil ? 'Pour the oil into the lantern, up the lighthouse.' : 'Lamp oil waits in the Keeper’s Hut.';
  if (!f.wickFitted) return f.hasWick ? 'Fit the wick into the lantern.' : 'A spare wick is on the hut shelf.';
  if (!f.hasFlint) return 'Flint sleeps under the old rowboat’s bench.';
  if (!f.hutOpen) return f.hasKey ? 'Unlock the Keeper’s Hut with the rusty key.' : 'The hut key hides in the tide pool, among the pale shells.';
  if (!f.hasOil || !f.hasWick) return 'Search the hut: oil on the table, wick on the shelf, chart on the wall.';
  if (!f.talkedBram) return 'Talk to Old Bram first — he knows why the tide stopped.';
  return 'Follow the light: the places that answer shimmer gold.';
}

/** The objective line for the HUD: the story's problem, never the explicit next step. */
export function objectiveFor(state) {
  const f = state.flags;
  if (f.tideReturned) return '★ The tide is home — Saltwhistle is saved!';
  if (f.dialSolved) return 'The sea is coming home…';
  if (f.lanternLit) return 'The lantern burns. The Tide Dial waits upstairs.';
  if (f.oilFilled && f.wickFitted) return 'The lantern is ready. It needs a spark.';
  if (f.oilFilled) return 'The lantern has oil. Something is still missing.';
  if (f.hasOil || f.hasWick) return 'Get the lighthouse burning again.';
  if (f.hutOpen) return 'The Keeper’s Hut stands open.';
  if (f.hasKey) return 'A locked hut, and a key in hand.';
  if (f.talkedBram) return 'The Moon Lantern is dark. The sea has forgotten the shore.';
  return 'The tide has stopped. Find out why.';
}

/** Final score and rank, from time, hints and dialogue found (see scoring.js). */
export function finalScore(state) {
  const r = calculateFinalScore(state);
  return { score: r.score, rank: r.rank, minutes: r.minutes, terms: r.terms };
}
