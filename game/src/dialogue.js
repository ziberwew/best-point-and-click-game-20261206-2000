// Dialogue: Bram's branching tree, his memory of the player, and the Echo Conch log.
// Bram remembers every topic the player asked and every quest item they showed him, so his
// greeting and his lines change as the story moves — the NPC who remembers what you did.

import { DIALOGUE, bramGreeting } from './config.js';

/** A fresh dialogue memory: topics asked, items shown, lines the conch can replay. */
export function makeDialogue() {
  return {
    open: false,
    node: null,
    asked: [],
    shown: [],
    echoLog: [],
    greeting: null,
    promise: null, // 'dawn' | 'best' | null — Mara's sworn promise, remembered to the end.
  };
}

/** Open a conversation with Bram. First meeting starts the tree; later visits greet by memory. */
export function openBramDialogue(state) {
  const d = state.dialogue;
  d.open = true;
  const f = state.flags;
  // After the tide returns, Bram closes the story — his words answer Mara's promise.
  if (f.tideReturned) {
    d.greeting = null;
    d.node = 'done';
    state.flags.talkedBram = true;
    return d;
  }
  // Bram answers a failed dial, too: memory that helps mid-puzzle, not just at the end.
  if (f.lanternLit && state.flags.dialWrongTurns >= 3 && !d.shown.includes('dial_failed')) {
    d.shown.push('dial_failed');
    d.greeting = null;
    d.node = 'dial_failed';
    state.flags.talkedBram = true;
    return d;
  }
  // Bram recognises the key the moment he sees it — a memory with a consequence.
  if (f.hasKey && !f.hutOpen && !d.shown.includes('key')) {
    d.shown.push('key');
    d.greeting = null;
    d.node = 'sees_key';
    state.flags.talkedBram = true;
    return d;
  }
  const greet = bramGreeting(state);
  if (greet && state.flags.talkedBram) {
    d.greeting = greet;
    d.node = 'greet';
  } else {
    d.greeting = null;
    d.node = 'start';
  }
  state.flags.talkedBram = true;
  return d;
}

/** The node currently shown (the greeting is a pseudo-node with one option: continue). */
export function currentNode(state) {
  const d = state.dialogue;
  if (d.node === 'greet') {
    return {
      speaker: 'Old Bram',
      text: d.greeting,
      options: [{ label: 'Tell me more.', next: 'start', tag: 'again' }],
    };
  }
  if (d.node === 'done') {
    // The ending conversation answers Mara's promise directly.
    const promiseLine = d.promise === 'dawn'
      ? 'Before dawn, just as you swore. You kept your word, Mara — the sea knows it, and so do I.'
      : d.promise === 'best'
        ? 'You did what you could — and it was enough. That is the whole of it, and it is plenty.'
        : 'Listen… do you hear it? The water is coming back. You did it, Mara. The tide remembers its keeper.';
    return {
      speaker: 'Old Bram',
      text: promiseLine,
      options: [{ label: '(Smile) The sea came home. (Leave)', next: null, tag: 'leave' }],
    };
  }
  return DIALOGUE[d.node] || DIALOGUE.start;
}

/**
 * Pick a dialogue option. Records the topic in Bram's memory and in the conch's echo log,
 * applies progress-aware effects (showing him a new quest item earns a special line),
 * and returns the next node id (null closes the conversation).
 */
export function chooseOption(state, index) {
  const d = state.dialogue;
  const node = currentNode(state);
  const opt = node.options[index];
  if (!opt) return null;
  if (opt.tag && !d.asked.includes(opt.tag)) d.asked.push(opt.tag);
  if (opt.tag) logEcho(state, `Bram: ${node.text}`);
  // The dial talk points at the tide-mark post — it does NOT hand over the tide clue.
  // The player must go look at the post and read which notch the gulls rest on.
  if (opt.tag === 'dial') {
    logEcho(state, 'Bram: “When the tide left, the water stood at the mark where the gulls rest.”');
  }
  // Mara's promise is remembered — Bram and the ending both answer it.
  if (opt.tag === 'promise_dawn') d.promise = 'dawn';
  if (opt.tag === 'promise_best') d.promise = 'best';
  if (opt.next === null) {
    d.open = false;
    d.node = null;
    return null;
  }
  // Progress-aware interjections: Bram notices quest items the player carries.
  const f = state.flags;
  if (opt.next === 'start' && d.node === 'greet') {
    if (f.hasFlint && !d.shown.includes('flint')) { d.shown.push('flint'); d.node = 'progress_flint'; return d.node; }
    if (f.hasWick && !d.shown.includes('wick')) { d.shown.push('wick'); d.node = 'progress_wick'; return d.node; }
    if (f.hasOil && !d.shown.includes('oil')) { d.shown.push('oil'); d.node = 'progress_oil'; return d.node; }
  }
  d.node = opt.next;
  return d.node;
}

/** Record a line in the Echo Conch log (max 12, newest first). */
export function logEcho(state, line) {
  const log = state.dialogue.echoLog;
  if (log[0] !== line) log.unshift(line);
  if (log.length > 12) log.pop();
}

/** Play back the conch: returns the most recent remembered line, or null when empty. */
export function playConch(state) {
  const log = state.dialogue.echoLog;
  if (log.length === 0) return null;
  return log[0];
}
