import type { RandomSource } from '../resolution/templateResolutionTypes.ts';

/**
 * Deterministic random source (mulberry32) for tests, previews and replays. The seed is taken as
 * an unsigned 32-bit integer, so `-1` and `0xffffffff` give the same sequence.
 */
export function createSeededRandomSource(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
