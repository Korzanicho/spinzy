import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { makePlayers, resolve, resolvedText } from './engineTestSupport.ts';

const sponsored = { context: { isSponsored: true } } as const;

describe('{wszyscy}', () => {
  test('uses the language word, capitalized at the start of the text (US2-1)', () => {
    assert.equal(resolvedText('{wszyscy} piją za gospodarza'), 'Wszyscy piją za gospodarza');
    assert.equal(
      resolvedText('{wszyscy} drink to the host', { languageCode: 'en' }),
      'Everyone drink to the host',
    );
  });

  test('is capitalized after leading whitespace and after . ! ? followed by whitespace', () => {
    assert.equal(resolvedText('  {wszyscy} wstają.'), '  Wszyscy wstają.');
    assert.equal(resolvedText('Toast! {wszyscy} piją.'), 'Toast! Wszyscy piją.');
    assert.equal(resolvedText('Gotowi? {wszyscy} piją.'), 'Gotowi? Wszyscy piją.');
    assert.equal(resolvedText('Koniec.\n{wszyscy} piją.'), 'Koniec.\nWszyscy piją.');
  });

  test('looks at the rendered output, so a preceding tag value counts', () => {
    assert.equal(resolvedText('{gracz}. {wszyscy} piją.'), 'Ania. Wszyscy piją.');
    assert.equal(
      resolvedText('{sponsor} {wszyscy} piją.', { ...sponsored, sponsorName: 'Pizzeria X!' }),
      'Pizzeria X! Wszyscy piją.',
    );
  });

  test('stays lower-case mid-sentence: after ":", "..." without space, "…" or a bare newline', () => {
    assert.equal(resolvedText('Uwaga: {wszyscy} piją.'), 'Uwaga: wszyscy piją.');
    assert.equal(resolvedText('Hmm...{wszyscy} piją.'), 'Hmm...wszyscy piją.');
    assert.equal(resolvedText('Hmm… {wszyscy} piją.'), 'Hmm… wszyscy piją.');
    assert.equal(resolvedText('Runda\n{wszyscy} piją.'), 'Runda\nwszyscy piją.');
    assert.equal(resolvedText('Toast!{wszyscy} piją.'), 'Toast!wszyscy piją.');
  });
});

describe('{timer:N}', () => {
  test('becomes the language timer label and sets timerSeconds (US2-2)', () => {
    const result = resolve('{gracz} i {losowy_gracz}: komplementujcie się nawzajem. {timer:30}');
    assert.equal(result.kind, 'resolved');
    assert.match(result.text, /: komplementujcie się nawzajem\. 30 s$/u);
    assert.equal(result.timerSeconds, 30);
  });

  test('uses the English label in English', () => {
    const result = resolve('Hold your breath. {timer:45}', { languageCode: 'en' });
    assert.deepEqual(result, {
      kind: 'resolved',
      text: 'Hold your breath. 45 s',
      personBinding: {},
      timerSeconds: 45,
    });
  });

  test('timerSeconds is absent without a timer tag', () => {
    const result = resolve('{gracz} pije.');
    assert.equal(result.kind, 'resolved');
    assert.equal('timerSeconds' in result, false);
  });
});

describe('numbers and sponsor', () => {
  test('{numer_rundy} and {liczba_graczy} are plain digits (US2-3)', () => {
    assert.equal(
      resolvedText('Runda {numer_rundy}. Liczba graczy: {liczba_graczy}', {
        game: { players: makePlayers(5), roundNumber: 7 },
      }),
      'Runda 7. Liczba graczy: 5',
    );
    assert.equal(resolvedText('{numer_rundy}', { game: { roundNumber: 12345 } }), '12345');
  });

  test('{sponsor} is the sponsor name inserted literally (US2-4)', () => {
    assert.equal(
      resolvedText('Toast od {sponsor}!', { ...sponsored, sponsorName: 'Pizzeria X' }),
      'Toast od Pizzeria X!',
    );
    assert.equal(
      resolvedText('Toast od {sponsor}!', { ...sponsored, sponsorName: '{gracz} & Co' }),
      'Toast od {gracz} & Co!',
    );
  });
});
