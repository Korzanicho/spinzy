import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { TemplateContext } from '@spinzy/content-model/template-tags';

import { resolveTaskTemplate, validateTaskTemplate } from '../src/index.ts';
import brokenTemplates from './fixtures/broken-templates.json' with { type: 'json' };
import { bodyContext, buildRequest, makePlayers } from './engineTestSupport.ts';

const engineOnlyCodes = [
  'tag.value-missing',
  'game.not-enough-players',
  'game.invalid-context',
  'binding.player-not-in-game',
  'language.tag-data-missing',
];

describe('validateTaskTemplate', () => {
  test('unknown tag and syntax error are returned together (US5-2)', () => {
    const issues = validateTaskTemplate('{gracz_x} pije. {timer:abc}', bodyContext());
    assert.deepEqual(issues.map(({ code, textPosition }) => [code, textPosition]).sort(), [
      ['tag.syntax', 16],
      ['tag.unknown', 0],
    ]);
    for (const issue of issues) assert.ok(issue.message.length > 0);
  });

  for (const fixture of brokenTemplates.templates) {
    test(`fixture: ${fixture.name}`, () => {
      const issues = validateTaskTemplate(
        fixture.text,
        fixture.context as TemplateContext,
        'localizationTexts' in fixture ? fixture.localizationTexts : undefined,
      );
      assert.deepEqual(
        issues.map((issue) => issue.code),
        fixture.expectedCodes,
      );
      for (const issue of issues) {
        assert.equal(engineOnlyCodes.includes(issue.code), false);
        assert.equal(typeof issue.textPosition, 'number');
      }
    });
  }

  test('a valid template has no issues, even without game data', () => {
    assert.deepEqual(
      validateTaskTemplate('{gracz}, {wszyscy} czekają! {timer:30}', bodyContext()),
      [],
    );
    assert.deepEqual(
      validateTaskTemplate('Toast od {sponsor}', bodyContext({ isSponsored: true })),
      [],
    );
  });

  test('{losowy_gracz_2} is judged over the texts of the localization', () => {
    const endText = 'Koniec, {losowy_gracz_2} pije.';
    const context = bodyContext({ field: 'endText', isOngoing: true });
    assert.deepEqual(
      validateTaskTemplate(endText, context, ['{losowy_gracz} zaczyna.', endText]),
      [],
    );
    assert.deepEqual(
      validateTaskTemplate(endText, context).map(({ code, textPosition }) => [code, textPosition]),
      [['tag.second-random-player-without-first', 8]],
    );
  });

  test('the rule is reported only on the first text containing {losowy_gracz_2}', () => {
    const body = '{gracz} i {losowy_gracz_2}';
    const endText = 'Koniec, {losowy_gracz_2}.';
    const texts = [body, endText];
    assert.deepEqual(
      validateTaskTemplate(body, bodyContext({ isOngoing: true }), texts).map(
        (issue) => issue.code,
      ),
      ['tag.second-random-player-without-first'],
    );
    assert.deepEqual(
      validateTaskTemplate(endText, bodyContext({ field: 'endText', isOngoing: true }), texts),
      [],
    );
  });

  test('preview with sample names returns text and timerSeconds (US5-1)', () => {
    const result = resolveTaskTemplate(
      buildRequest('{gracz} i {losowy_gracz}: wymieńcie pięć marek aut. {timer:45}', {
        game: { players: makePlayers(2), drawnPlayerId: 'p1' },
      }),
    );
    assert.deepEqual(result, {
      kind: 'resolved',
      text: 'Player 1 i Player 2: wymieńcie pięć marek aut. 45 s',
      personBinding: { gracz: 'p1', losowy_gracz: 'p2' },
      timerSeconds: 45,
    });
  });
});
