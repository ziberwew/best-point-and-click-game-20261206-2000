// TIDEBOUND — every tuning number, colour, item, dialogue line and puzzle answer in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'tidebound.best';

export const PLAYER = {
  width: 46,
  height: 96,
  speed: 260,
  startX: 620,
  startY: 600,
};

export const PALETTE = {
  skyTop: '#1d3a4d',
  skyMid: '#3f6b7a',
  skyLow: '#e8a35c',
  seaDeep: '#14424f',
  sea: '#1f6a72',
  seaLight: '#7fc4b2',
  sand: '#d9b380',
  sandDark: '#b98f5e',
  rock: '#5d5a52',
  wood: '#6b4a2f',
  woodLight: '#8a6238',
  hutWall: '#7a5230',
  brass: '#d9a441',
  lanternGlass: '#ffe9a8',
  beam: 'rgba(255, 233, 168, 0.28)',
  maraCloak: '#c0392b',
  maraHood: '#a93226',
  bramCoat: '#3d5a73',
  panel: 'rgba(16, 28, 36, 0.92)',
  panelEdge: '#d9a441',
  text: '#f4ead2',
  muted: '#a8b8a0',
  hotspot: '#ffd76a',
  hotspotBad: '#e5534b',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** The six inventory items, in the order they are found. */
export const ITEMS = {
  key: { id: 'key', name: 'Rusty Key', blurb: 'Cold iron, crusted with salt. Fits the hut door.' },
  conch: { id: 'conch', name: 'Echo Conch', blurb: 'Hold it to your ear: it replays words already spoken.' },
  shells: { id: 'shells', name: 'Three Shells', blurb: 'Three pale shells from the tide pool. The chart counts them.' },
  oil: { id: 'oil', name: 'Lamp Oil', blurb: 'A full can of whale oil, thick and clear.' },
  wick: { id: 'wick', name: 'Spare Wick', blurb: 'Clean cotton wick, wound tight.' },
  flint: { id: 'flint', name: 'Flint & Steel', blurb: 'Strike it and a spark jumps.' },
};

/** The answer to the Tide Dial, and where each part of the clue lives. */
export const DIAL = {
  moon: ['new', 'crescent', 'half', 'full'],
  moonAnswer: 'crescent',
  shellsAnswer: 3,
  wave: ['low', 'middle', 'high'],
  waveAnswer: 'middle',
};

/**
 * The three tide clues, each found in a different place — never printed together.
 * The chart explains the RELATIONSHIP (sky/shore/sea → dial), not the combination.
 */
export const CLUES = {
  moon: {
    id: 'moon',
    where: 'the dusk sky',
    quote: 'A thin crescent hangs over the bay — the moon the tide listens to.',
  },
  shells: {
    id: 'shells',
    where: 'the tide pool',
    quote: 'Three pale shells lie in the pool — the shore’s own count.',
  },
  tide: {
    id: 'tide',
    where: 'the tide-mark post',
    quote: '“The water stood at the mark where the gulls rest.” — the middle notch wears a white feather.',
  },
};

/** The tide-mark post: three notches, and the one the gulls rest on. */
export const TIDE_MARK = {
  notches: ['low', 'middle', 'high'],
  gullNotch: 'middle',
};

/** Scoring: start at 1000, lose points for time and hints, gain for dialogue found. */
export const SCORE = {
  base: 1000,
  perMinute: 12,
  perHint: 40,
  perDialogue: 25,
  rankS: 900,
  rankA: 750,
  rankB: 600,
};

/** How many Tide Sense hints the player gets for the whole game. */
export const HINTS = 3;

/** Bram's dialogue tree. Each node: text, memory tag, and options (label, next node, condition, effect). */
export const DIALOGUE = {
  start: {
    speaker: 'Old Bram',
    text: 'The tide stopped, Mara. Three days now, and the boats sit on dry sand. The Moon Lantern went dark — and when the lantern sleeps, the sea forgets to come home.',
    options: [
      { label: 'Why did the lantern go dark?', next: 'why', tag: 'why' },
      { label: 'What do we need to relight it?', next: 'need', tag: 'need' },
      { label: 'Bram — I want to swear something first.', next: 'promise', tag: 'promise' },
      { label: 'I will fix it. (Leave)', next: null, tag: 'leave' },
    ],
  },
  why: {
    speaker: 'Old Bram',
    text: 'The wick burned down to nothing and the oil ran dry the same night. A lantern is like a heart, girl — it needs both blood and breath. Oil is the blood. The wick is the breath.',
    options: [
      { label: 'Where do I find oil and a wick?', next: 'where', tag: 'where' },
      { label: 'What about the tide dial?', next: 'dial', tag: 'dial' },
      { label: 'Understood. (Leave)', next: null, tag: 'leave' },
    ],
  },
  need: {
    speaker: 'Old Bram',
    text: 'Three things: lamp oil, a spare wick, and a spark. The oil and wick are in my hut — the door is locked and the key is somewhere in the tide pools. Flint sleeps under the old boat’s bench.',
    options: [
      { label: 'Tell me about the tide dial.', next: 'dial', tag: 'dial' },
      { label: 'I will find the key. (Leave)', next: null, tag: 'leave' },
    ],
  },
  where: {
    speaker: 'Old Bram',
    text: 'My hut, behind me — locked tight. The key fell in the tide pools when the last wave ran out. Look for the pale shells. The sea always leaves a clue where it took something.',
    options: [
      { label: 'What about the tide dial?', next: 'dial', tag: 'dial' },
      { label: 'I will find the key. (Leave)', next: null, tag: 'leave' },
    ],
  },
  dial: {
    speaker: 'Old Bram',
    text: 'Ah — the dial. Lighting the lamp is only half the job. The dial upstairs listens to three voices: the moon above, the shells below, and the tide itself. As for the tide — when it left us, the water stood at the mark where the gulls rest. Go look at the old tide-mark post by the water, and you will see which mark that is.',
    options: [
      { label: 'The mark where the gulls rest. I will look. (Leave)', next: null, tag: 'leave' },
    ],
  },
  promise: {
    speaker: 'Old Bram',
    text: 'Then swear it to me, girl — not to the sea, to me. What do you promise?',
    options: [
      { label: '“I will bring the tide home before dawn.”', next: 'promise_dawn', tag: 'promise_dawn' },
      { label: '“I will do what I can, Bram. That is all I can swear.”', next: 'promise_best', tag: 'promise_best' },
    ],
  },
  promise_dawn: {
    speaker: 'Old Bram',
    text: 'Before dawn. I will hold you to it — and the sea will too. Go on, then. The tide is waiting on your word.',
    options: [{ label: 'I swear it. (Leave)', next: null, tag: 'leave' }],
  },
  promise_best: {
    speaker: 'Old Bram',
    text: 'An honest promise. Better than a grand one you cannot keep. Go on, then — do what you can, and let that be enough.',
    options: [{ label: 'I will. (Leave)', next: null, tag: 'leave' }],
  },
  sees_key: {
    speaker: 'Old Bram',
    text: 'Is that… my key? You found it — in the tide pools, just as I hoped. You have good eyes, Mara. The hut is yours now: oil, wick, and the chart on the wall. Read it well.',
    options: [{ label: 'I found it among the pale shells. (Leave)', next: null, tag: 'leave' }],
  },
  progress_oil: {
    speaker: 'Old Bram',
    text: 'You found the oil — good hands, Mara. A wick and a spark and the dark will have to move out.',
    options: [{ label: 'On my way. (Leave)', next: null, tag: 'leave' }],
  },
  progress_wick: {
    speaker: 'Old Bram',
    text: 'A fresh wick! I remember winding that one myself, years back. The lantern will drink the oil gladly now.',
    options: [{ label: 'Almost there. (Leave)', next: null, tag: 'leave' }],
  },
  progress_flint: {
    speaker: 'Old Bram',
    text: 'Flint and steel — the spark. You have everything now. Up the lighthouse, girl. Light it, set the dial, and bring my sea home.',
    options: [{ label: 'For Saltwhistle. (Leave)', next: null, tag: 'leave' }],
  },
  dial_failed: {
    speaker: 'Old Bram',
    text: 'The dial resisted you, did it? Then you are listening to the wrong voice. Go back to the three of them — the sky, the shells, and the mark where the gulls rest. One of them you have not truly looked at yet.',
    options: [{ label: 'The sky, the shells, the mark. I will look again. (Leave)', next: null, tag: 'leave' }],
  },
  done: {
    speaker: 'Old Bram',
    text: 'Listen… do you hear it? The water is coming back. You did it, Mara. The tide remembers its keeper.',
    options: [{ label: '(Smile) The sea came home. (Leave)', next: null, tag: 'leave' }],
  },
};

/** Bram's one-line greeting when talked to again — it changes with what he remembers. */
export function bramGreeting(state) {
  if (state.flags.tideReturned) {
    if (state.dialogue.promise === 'dawn') return 'Before dawn, just as you swore. You kept your word, Mara — the sea knows it.';
    if (state.dialogue.promise === 'best') return 'You did what you could — and it was enough. The tide is home, Mara.';
    return 'The tide is home, Mara. You are the keeper now — never doubt it.';
  }
  if (state.flags.lanternLit) {
    if (state.dialogue.promise === 'dawn') return 'The lamp burns! Dawn is coming, girl — and so is your promise. The dial, now.';
    return 'The lamp burns! Now the dial, girl — the chart on my wall. Moon, shells, tide.';
  }
  if (state.flags.hasFlint) return 'You carry the spark. Up the lighthouse — oil, wick, flame, in that order.';
  if (state.flags.hasWick && state.flags.hasOil) return 'Oil and wick both. Only the spark is missing — check under the old boat’s bench.';
  if (state.flags.hasOil) return 'Oil in hand. The wick is in the hut too — did you look on the shelf?';
  if (state.flags.hutOpen) return 'The hut is open. Oil on the table, wick on the shelf, chart on the wall. Read the chart, Mara.';
  if (state.flags.hasKey) return 'That key opens my hut. Oil, wick, and the tide chart on the wall — read it well.';
  if (state.flags.talkedBram) return 'Back again? The key is in the tide pools, among the pale shells. The sea leaves clues.';
  return null; // first meeting uses DIALOGUE.start
}
