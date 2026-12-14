import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  countVisibleCharacters,
  isBlankText,
  splitIntoVisibleCharacters,
} from '../src/validation/countVisibleCharacters.ts';

describe('countVisibleCharacters', () => {
  test('counts ASCII characters', () => {
    assert.equal(countVisibleCharacters('Hello, crew!'), 12);
  });

  test('counts a Polish letter with a diacritic as one character in NFC and NFD form', () => {
    const nfc = 'Zażółć'.normalize('NFC');
    const nfd = 'Zażółć'.normalize('NFD');
    assert.notEqual(nfc.length, nfd.length);
    assert.equal(countVisibleCharacters(nfc), 6);
    assert.equal(countVisibleCharacters(nfd), 6);
  });

  test('counts an emoji with a skin-tone modifier as one character', () => {
    assert.equal(countVisibleCharacters('👍🏽'), 1);
  });

  test('counts a ZWJ family emoji as one character', () => {
    assert.equal(countVisibleCharacters('👨‍👩‍👧‍👦 ok'), 4);
  });

  test('counts an empty text as zero characters', () => {
    assert.equal(countVisibleCharacters(''), 0);
  });

  test('falls back to code points instead of throwing when Intl.Segmenter is unavailable', () => {
    const intl = Intl as { Segmenter?: unknown };
    const segmenter = intl.Segmenter;
    delete intl.Segmenter;
    try {
      assert.deepEqual(splitIntoVisibleCharacters('Ze\u0301 👍🏽'), ['Z', 'é', ' ', '👍', '🏽']);
      assert.equal(countVisibleCharacters('Zażółć'.normalize('NFD')), 6);
    } finally {
      intl.Segmenter = segmenter;
    }
  });
});

describe('isBlankText', () => {
  for (const [label, text] of [
    ['empty text', ''],
    ['spaces', '   '],
    ['tabs and newlines', '\t\n\t'],
    ['non-breaking spaces', '\u00a0\u00a0'],
    ['ideographic space', '\u3000'],
  ] as const) {
    test(`treats ${label} as blank`, () => {
      assert.equal(isBlankText(text), true);
    });
  }

  test('treats text with a visible character as not blank', () => {
    assert.equal(isBlankText('  a '), false);
    assert.equal(isBlankText('🎉'), false);
  });
});
