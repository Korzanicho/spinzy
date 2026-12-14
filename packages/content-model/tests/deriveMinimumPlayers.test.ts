import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { ContentSet, Task } from '../src/contentSet/contentSetTypes.ts';
import { countDistinctPlayerTags } from '../src/templateTags/countDistinctPlayerTags.ts';
import { deriveMinimumPlayers } from '../src/templateTags/deriveMinimumPlayers.ts';
import { GAME_MINIMUM_PLAYERS } from '../src/vocabulary/contentLimits.ts';
import { MINIMAL_CONTENT_SET_PATH, readPackageJson } from './testSupport.ts';

const minimal = readPackageJson<ContentSet>(MINIMAL_CONTENT_SET_PATH);

function taskWithTexts(
  ...localizations: { body: string; alternativeBody?: string; endText?: string }[]
): Task {
  const task = structuredClone(minimal.tasks[0]) as Task;
  const [first] = Object.values(task.localizations);
  task.localizations = {};
  localizations.forEach((texts, index) => {
    task.localizations[`l${String.fromCharCode(97 + index)}`] = { ...first!, ...texts };
  });
  return task;
}

describe('countDistinctPlayerTags', () => {
  test('counts nothing for texts without player tags', () => {
    assert.equal(countDistinctPlayerTags(['{wszyscy} {timer:30} {liczba_graczy}', '']), 0);
  });

  test('counts a repeated tag once', () => {
    assert.equal(countDistinctPlayerTags(['{gracz} and {gracz}', '{gracz}']), 1);
  });

  test('counts each player-designating tag across all texts', () => {
    assert.equal(
      countDistinctPlayerTags([
        '{gracz}, {nastepny_gracz}',
        '{losowy_gracz}',
        '{losowy_gracz_2} {wszyscy}',
      ]),
      4,
    );
  });

  test('ignores unknown tags and syntax problems', () => {
    assert.equal(countDistinctPlayerTags(['{gracz_x} {gracz} {', '}']), 1);
  });
});

describe('deriveMinimumPlayers', () => {
  test('uses the game minimum when the task needs fewer players', () => {
    assert.equal(
      deriveMinimumPlayers(taskWithTexts({ body: '{gracz}, sing.' })),
      GAME_MINIMUM_PLAYERS,
    );
  });

  test('needs 2 players for {gracz} with {nastepny_gracz}', () => {
    assert.equal(deriveMinimumPlayers(taskWithTexts({ body: '{gracz} → {nastepny_gracz}' })), 2);
  });

  test('needs 3 players for {gracz}, {nastepny_gracz} and {losowy_gracz}', () => {
    assert.equal(
      deriveMinimumPlayers(taskWithTexts({ body: '{gracz}, {nastepny_gracz}, {losowy_gracz}' })),
      3,
    );
  });

  test('counts the union of body, alternative body and end text of one localization', () => {
    assert.equal(
      deriveMinimumPlayers(
        taskWithTexts({
          body: '{gracz}',
          alternativeBody: '{losowy_gracz}',
          endText: '{losowy_gracz_2} and {gracz}',
        }),
      ),
      3,
    );
  });

  test('takes the maximum over localizations, not their union', () => {
    assert.equal(
      deriveMinimumPlayers(
        taskWithTexts(
          { body: '{gracz} {losowy_gracz}' },
          { body: '{gracz} {nastepny_gracz} {losowy_gracz} {losowy_gracz_2}' },
          { body: '{nastepny_gracz}' },
        ),
      ),
      4,
    );
  });
});
