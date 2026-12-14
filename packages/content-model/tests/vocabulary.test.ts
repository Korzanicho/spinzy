import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { GAME_MINIMUM_PLAYERS, contentLimits } from '../src/vocabulary/contentLimits.ts';
import {
  tagPlacements,
  taskAudiences,
  taskLocalizationTemplateFields,
} from '../src/vocabulary/closedLists.ts';
import { tagCatalog } from '../src/vocabulary/tagCatalog.ts';

const TAG_NAME_GRAMMAR = /^[a-z][a-z0-9_]*$/;

const expectedTags = [
  { name: 'gracz', designatesPlayer: true, audiences: ['single'], placement: 'base-form' },
  {
    name: 'losowy_gracz',
    designatesPlayer: true,
    audiences: taskAudiences,
    placement: 'base-form',
  },
  {
    name: 'losowy_gracz_2',
    designatesPlayer: true,
    audiences: taskAudiences,
    placement: 'base-form',
  },
  {
    name: 'nastepny_gracz',
    designatesPlayer: true,
    audiences: taskAudiences,
    placement: 'base-form',
  },
  { name: 'wszyscy', designatesPlayer: false, audiences: taskAudiences, placement: 'base-form' },
  { name: 'timer', designatesPlayer: false, audiences: taskAudiences, placement: 'standalone' },
  {
    name: 'liczba_graczy',
    designatesPlayer: false,
    audiences: taskAudiences,
    placement: 'agreement-neutral-number',
  },
  {
    name: 'numer_rundy',
    designatesPlayer: false,
    audiences: taskAudiences,
    placement: 'agreement-neutral-number',
  },
  { name: 'sponsor', designatesPlayer: false, audiences: taskAudiences, placement: 'base-form' },
] as const;

function findTag(name: string) {
  const tag = tagCatalog.find((candidate) => candidate.name === name);
  assert.ok(tag, `tag ${name} is missing`);
  return tag;
}

describe('tagCatalog', () => {
  test('contains exactly the nine tags of FR-025 in catalog order', () => {
    assert.deepEqual(
      tagCatalog.map((tag) => tag.name),
      expectedTags.map((tag) => tag.name),
    );
  });

  test('has unique names that match the template grammar', () => {
    const names = tagCatalog.map((tag) => tag.name);
    assert.equal(new Set(names).size, names.length);
    for (const name of names) assert.match(name, TAG_NAME_GRAMMAR);
  });

  for (const expected of expectedTags) {
    test(`defines the person flag, audiences and placement of {${expected.name}}`, () => {
      const tag = findTag(expected.name);
      assert.equal(tag.designatesPlayer, expected.designatesPlayer);
      assert.equal('requiredPlayers' in tag, false);
      assert.deepEqual([...tag.allowedAudiences], [...expected.audiences]);
      assert.equal(tag.placement, expected.placement);
      assert.ok(tagPlacements.includes(tag.placement));
    });
  }

  test('gives every tag a non-blank English and Polish description', () => {
    for (const tag of tagCatalog) {
      assert.ok(tag.description.en.trim().length > 0, `${tag.name} en`);
      assert.ok(tag.description.pl.trim().length > 0, `${tag.name} pl`);
    }
  });

  test('allows a parameter only on {timer}, as an integer number of seconds 5–300', () => {
    for (const tag of tagCatalog) {
      if (tag.name === 'timer') {
        assert.deepEqual(tag.parameter, {
          kind: 'integer',
          minimum: 5,
          maximum: 300,
          unit: 'seconds',
        });
      } else {
        assert.equal(tag.parameter, null, tag.name);
      }
    }
  });

  test('limits {timer} to one per text, outside ongoing tasks and only in body texts', () => {
    const timer = findTag('timer');
    assert.equal(timer.forbiddenInOngoing, true);
    assert.equal(timer.maxOccurrencesPerText, 1);
    assert.deepEqual([...timer.allowedFields], ['body', 'alternativeBody']);
  });

  test('requires sponsorship only for {sponsor}', () => {
    assert.deepEqual(
      tagCatalog.filter((tag) => tag.requiresSponsorship).map((tag) => tag.name),
      ['sponsor'],
    );
  });

  test('allows every other tag in every template field without context limits', () => {
    for (const tag of tagCatalog.filter((candidate) => candidate.name !== 'timer')) {
      assert.deepEqual([...tag.allowedFields], [...taskLocalizationTemplateFields], tag.name);
      assert.equal(tag.forbiddenInOngoing, false, tag.name);
      assert.equal(tag.maxOccurrencesPerText, null, tag.name);
    }
  });
});

describe('contentLimits', () => {
  test('match the limits of data-model.md and research R15', () => {
    assert.deepEqual(contentLimits, {
      elementId: { minLength: 3, maxLength: 64 },
      languageNativeName: { maxLength: 32 },
      originSource: { maxLength: 200 },
      machineTranslationProvider: { maxLength: 100 },
      packName: { maxLength: 32 },
      packDescription: { maxLength: 160 },
      categoryName: { maxLength: 24 },
      categoryDescription: { maxLength: 60 },
      sponsorName: { maxLength: 40 },
      taskTitle: { maxLength: 40 },
      taskBody: { maxLength: 280 },
      taskAlternativeBody: { maxLength: 280 },
      taskEndText: { maxLength: 160 },
      ongoingSpins: { minimum: 1, maximum: 50 },
      ongoingMinutes: { minimum: 1, maximum: 120 },
      timerSeconds: { minimum: 5, maximum: 300 },
      taskMinimumPlayers: { minimum: 2 },
    });
  });

  test('sets the game minimum to two players', () => {
    assert.equal(GAME_MINIMUM_PLAYERS, 2);
  });
});
