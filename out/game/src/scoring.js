// Scoring: the final score and rank, with every term shown on the end screen so the player
// can see exactly what the number means. Dialogue is counted once per unique topic, and the
// dialogue bonus outweighs the minutes spent finding it — reading is never punished.

import { SCORE } from './config.js';

/** Rank thresholds, in the same order the end screen shows them. */
export function rankThresholds() {
  return [
    ['S', SCORE.rankS],
    ['A', SCORE.rankA],
    ['B', SCORE.rankB],
    ['C', 0],
  ];
}

/** Full breakdown: each term, so the end screen can list them. */
export function calculateFinalScore(state) {
  const f = state.flags;
  // The score clock stops while dialogues and panels are open, so reading never costs rank.
  const minutes = Math.max(0, (state.scoreTime || 0) / 60);
  const timeCost = Math.round(minutes * SCORE.perMinute);
  const hintCost = f.hintsUsed * SCORE.perHint;
  const dialogueBonus = f.dialoguesFound * SCORE.perDialogue;
  const total = Math.max(0, SCORE.base - timeCost - hintCost + dialogueBonus);
  const rank = total >= SCORE.rankS ? 'S' : total >= SCORE.rankA ? 'A' : total >= SCORE.rankB ? 'B' : 'C';
  return {
    score: total,
    rank,
    minutes: minutes.toFixed(1),
    terms: [
      { label: 'Base', value: SCORE.base },
      { label: `Time −${timeCost}`, value: -timeCost },
      { label: `Hints −${hintCost}`, value: -hintCost },
      { label: `Dialogues +${dialogueBonus}`, value: dialogueBonus },
    ],
  };
}
