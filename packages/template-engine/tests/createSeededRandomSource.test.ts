import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { createSeededRandomSource } from '../src/index.ts';

function draw(seed: number, count: number): number[] {
  const random = createSeededRandomSource(seed);
  return Array.from({ length: count }, () => random());
}

describe('createSeededRandomSource', () => {
  test('the same seed gives the same sequence', () => {
    assert.deepEqual(draw(42, 20), draw(42, 20));
  });

  test('different seeds give different sequences', () => {
    assert.notDeepEqual(draw(1, 20), draw(2, 20));
  });

  test('every value lies in [0, 1) over 100 000 draws', () => {
    const random = createSeededRandomSource(7);
    for (let index = 0; index < 100_000; index += 1) {
      const value = random();
      assert.ok(value >= 0 && value < 1, `value ${value} at draw ${index}`);
    }
  });

  test('seeds are reduced to 32 bits, so negative and fractional seeds work', () => {
    assert.deepEqual(draw(-1, 5), draw(0xffffffff, 5));
    assert.deepEqual(draw(3.9, 5), draw(3, 5));
  });
});
