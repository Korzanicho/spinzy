import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { LANGUAGE_CODE_PATTERN } from '@spinzy/content-model/template-tags';

import tagLanguageData from '../data/tag-language-data.json' with { type: 'json' };
import { findTagLanguageData } from '../src/index.ts';

describe('tag language data', () => {
  const entries = Object.entries(tagLanguageData);

  test('ships Polish and English', () => {
    assert.deepEqual(entries.map(([code]) => code).sort(), ['en', 'pl']);
  });

  for (const [code, entry] of entries) {
    test(`"${code}" has a valid code, a non-blank everyone word and one {seconds} in the timer label`, () => {
      assert.match(code, LANGUAGE_CODE_PATTERN);
      assert.ok(entry.everyoneWord.trim().length > 0);
      assert.equal(entry.everyoneWord, entry.everyoneWord.toLocaleLowerCase(code));
      assert.equal(entry.timerLabel.split('{seconds}').length, 2);
    });
  }

  test('findTagLanguageData returns the entry with its language code', () => {
    assert.deepEqual(findTagLanguageData('pl'), {
      languageCode: 'pl',
      everyoneWord: 'wszyscy',
      timerLabel: '{seconds} s',
    });
    assert.deepEqual(findTagLanguageData('en'), {
      languageCode: 'en',
      everyoneWord: 'everyone',
      timerLabel: '{seconds} s',
    });
  });

  test('an unknown code (including inherited object keys) has no data', () => {
    assert.equal(findTagLanguageData('de'), undefined);
    assert.equal(findTagLanguageData('toString'), undefined);
    assert.equal(findTagLanguageData('__proto__'), undefined);
  });
});
