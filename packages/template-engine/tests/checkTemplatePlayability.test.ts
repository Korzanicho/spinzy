import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

import { deriveMinimumPlayers, type ContentSet } from '@spinzy/content-model';

import { checkTemplatePlayability } from '../src/index.ts';

const sampleSet = JSON.parse(
  readFileSync(
    new URL('../../content-model/examples/sample-content-set.json', import.meta.url),
    'utf8',
  ),
) as ContentSet;

const templateFields = ['body', 'alternativeBody', 'endText'] as const;

describe('checkTemplatePlayability', () => {
  const threePersons = [['{gracz}, {nastepny_gracz} i {losowy_gracz}']];

  test('not playable for 2 players when 3 persons are needed (US3-1)', () => {
    const result = checkTemplatePlayability({ localizations: threePersons, playerCount: 2 });
    assert.equal(result.kind, 'not-playable');
    assert.equal(result.minimumPlayers, 3);
    assert.deepEqual(
      result.issues.map(({ code, expected, actual }) => [code, expected, actual]),
      [['game.not-enough-players', 3, 2]],
    );
  });

  test('playable with enough players (US3-5)', () => {
    assert.deepEqual(checkTemplatePlayability({ localizations: threePersons, playerCount: 3 }), {
      kind: 'playable',
      minimumPlayers: 3,
    });
  });

  test('never below the game minimum and the maximum over localizations', () => {
    assert.deepEqual(
      checkTemplatePlayability({ localizations: [['Na zdrowie']], playerCount: 2 }),
      {
        kind: 'playable',
        minimumPlayers: 2,
      },
    );
    assert.equal(checkTemplatePlayability({ localizations: [], playerCount: 2 }).minimumPlayers, 2);
    const mixed = [
      ['{losowy_gracz}'],
      ['{losowy_gracz} {losowy_gracz_2}', '{nastepny_gracz}', '{gracz}'],
    ];
    assert.equal(
      checkTemplatePlayability({ localizations: mixed, playerCount: 9 }).minimumPlayers,
      4,
    );
  });

  test('equals deriveMinimumPlayers for every task of the sample set', () => {
    assert.ok(sampleSet.tasks.length > 0);
    for (const task of sampleSet.tasks) {
      const localizations = Object.values(task.localizations).map((localization) =>
        templateFields.flatMap((field) => localization[field] ?? []),
      );
      assert.equal(
        checkTemplatePlayability({ localizations, playerCount: 20 }).minimumPlayers,
        deriveMinimumPlayers(task),
        task.id,
      );
    }
  });
});
