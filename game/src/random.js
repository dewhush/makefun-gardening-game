// Seeded RNG (mulberry32) plus noise helpers. Same seed, same garden, same visuals.

/** Hash one seed integer into a stable 32-bit unsigned seed. */
function mixSeed(seed) {
  let h = seed >>> 0;
  h ^= 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
  h = (h ^ (h >>> 15)) >>> 0;
  return h || 0x1a2b3c4d;
}

/** mulberry32: returns typeof() -> a float in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded RNG with a few conveniences. Pure: consumes no state for int/range beyond one roll. */
export class Rng {
  constructor(seed) {
    this.seed = mixSeed(seed >>> 0);
    this.next = mulberry32(this.seed);
  }

  float() {
    return this.next();
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  chance(p) {
    return this.next() < p;
  }
}

/** Stable 0..1 noise from a seed and two integers: no RNG state, so draw order never matters. */
export function noise2(seed, a, b) {
  let h = Math.imul((seed >>> 0) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (a | 0), 0xc2b2ae35);
  h = Math.imul(h ^ (b | 0), 0x27d4eb2f);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Read ?seed= from a query string; anything not a positive integer falls back to 1. */
export function readSeed(search) {
  const value = new URLSearchParams(search ?? '').get('seed');
  if (value === null || value === '') return 1;
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.floor(Math.abs(n)));
}
