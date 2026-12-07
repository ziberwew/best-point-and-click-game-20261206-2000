// Seeded RNG (mulberry32) so the same seed always paints the same shore: the same gulls,
// the same shells, the same waves — screenshots are reproducible frame for frame.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a deterministic element from `list` using `rng`. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
