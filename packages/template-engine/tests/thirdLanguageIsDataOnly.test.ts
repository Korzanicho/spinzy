import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import tagLanguageData from '../data/tag-language-data.json' with { type: 'json' };
import type { TagLanguageData } from '../src/index.ts';
import { resolve, resolvedText } from './engineTestSupport.ts';

const extendedData: Record<string, Omit<TagLanguageData, 'languageCode'>> = {
  ...structuredClone(tagLanguageData),
  de: { everyoneWord: 'alle', timerLabel: '{seconds} Sek.' },
  ja: { everyoneWord: 'みんな', timerLabel: '{seconds}秒' },
  tr: { everyoneWord: 'insanlar', timerLabel: '{seconds} sn' },
};

function testLanguageData(languageCode: string): TagLanguageData {
  const entry = extendedData[languageCode];
  assert.ok(entry);
  return { languageCode, ...entry };
}

describe('a new language is data only', () => {
  test('German renders {wszyscy} and {timer:N} from a test-only entry (SC-006, US2-5)', () => {
    const result = resolve('{wszyscy} trinken. {timer:20}', {
      languageCode: 'de',
      languageData: testLanguageData('de'),
    });
    assert.deepEqual(result, {
      kind: 'resolved',
      text: 'Alle trinken. 20 Sek.',
      personBinding: {},
      timerSeconds: 20,
    });
  });

  test('a caseless script is inserted unchanged at the start of a sentence', () => {
    assert.equal(
      resolvedText('{wszyscy}で乾杯 {timer:10}', {
        languageCode: 'ja',
        languageData: testLanguageData('ja'),
      }),
      'みんなで乾杯 10秒',
    );
  });

  test('capitalization follows the rules of the template language', () => {
    assert.equal(
      resolvedText('{wszyscy} içer.', { languageCode: 'tr', languageData: testLanguageData('tr') }),
      'İnsanlar içer.',
    );
  });
});
