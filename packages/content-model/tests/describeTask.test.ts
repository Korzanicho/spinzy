import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { Category, ContentSet, Pack, Task } from '../src/contentSet/contentSetTypes.ts';
import { deriveMinimumPlayers } from '../src/templateTags/deriveMinimumPlayers.ts';
import { describeTask } from '../src/tasks/describeTask.ts';
import { GAME_MINIMUM_PLAYERS } from '../src/vocabulary/contentLimits.ts';
import { MINIMAL_CONTENT_SET_PATH, readPackageJson } from './testSupport.ts';

const minimal = readPackageJson<ContentSet>(MINIMAL_CONTENT_SET_PATH);

function fixtureElements(): { task: Task; category: Category; pack: Pack } {
  const contentSet = structuredClone(minimal);
  return {
    task: contentSet.tasks[0] as Task,
    category: contentSet.categories[0] as Category,
    pack: contentSet.packs[0] as Pack,
  };
}

function setBodies(task: Task, body: string): void {
  for (const localization of Object.values(task.localizations)) localization.body = body;
}

describe('describeTask', () => {
  test('reads the timer duration from the {timer:N} tag', () => {
    const { task, category, pack } = fixtureElements();
    const description = describeTask(task, category, pack);
    assert.equal(description.isTimed, true);
    assert.equal(description.timerSeconds, 30);
  });

  test('omits timerSeconds for a task without a timer', () => {
    const { task, category, pack } = fixtureElements();
    setBodies(task, '{gracz}, tell a joke.');
    const description = describeTask(task, category, pack);
    assert.equal(description.isTimed, false);
    assert.equal('timerSeconds' in description, false);
  });

  test('derives ongoing and sponsored from the presence of their objects', () => {
    const { task, category, pack } = fixtureElements();
    assert.equal(describeTask(task, category, pack).isOngoing, false);
    assert.equal(describeTask(task, category, pack).isSponsored, false);
    task.ongoing = { endCondition: { kind: 'duration', minutes: 10 } };
    task.sponsorship = { sponsorName: 'Example Partner' };
    assert.equal(describeTask(task, category, pack).isOngoing, true);
    assert.equal(describeTask(task, category, pack).isSponsored, true);
  });

  test('treats a task as adult-only when the task or its category is 18+', () => {
    const { task, category, pack } = fixtureElements();
    assert.equal(describeTask(task, category, pack).isEffectivelyAdultOnly, false);
    category.isAdultOnly = true;
    assert.equal(describeTask(task, category, pack).isEffectivelyAdultOnly, true);
    category.isAdultOnly = false;
    task.isAdultOnly = true;
    assert.equal(describeTask(task, category, pack).isEffectivelyAdultOnly, true);
  });

  test('uses the game minimum when tags need fewer players', () => {
    const { task, category, pack } = fixtureElements();
    setBodies(task, '{wszyscy}: cheers!');
    assert.equal(describeTask(task, category, pack).minimumPlayers, GAME_MINIMUM_PLAYERS);
  });

  test('counts distinct player tags across the body and end text of a localization', () => {
    const { task, category, pack } = fixtureElements();
    task.ongoing = { endCondition: { kind: 'duration', minutes: 5 } };
    for (const localization of Object.values(task.localizations)) {
      localization.body = '{gracz}, wave.';
      localization.endText = 'Done. Next: {losowy_gracz}, then {nastepny_gracz}.';
    }
    assert.equal(deriveMinimumPlayers(task), 3);
    assert.equal(describeTask(task, category, pack).minimumPlayers, 3);
  });

  test('raises the minimum to an explicit minimumPlayers above the derived value', () => {
    const { task, category, pack } = fixtureElements();
    task.minimumPlayers = 5;
    assert.equal(describeTask(task, category, pack).minimumPlayers, 5);
    assert.equal(deriveMinimumPlayers(task), 2);
  });

  test('lists only languages localized on the task, its category and its pack', () => {
    const { task, category, pack } = fixtureElements();
    assert.deepEqual(describeTask(task, category, pack).availableLanguages, ['pl', 'en']);
    delete category.localizations.en;
    assert.deepEqual(describeTask(task, category, pack).availableLanguages, ['pl']);
    delete pack.localizations.pl;
    assert.deepEqual(describeTask(task, category, pack).availableLanguages, []);
  });

  test('copies audience, intensity and the drinking flag', () => {
    const { task, category, pack } = fixtureElements();
    const description = describeTask(task, category, pack);
    assert.equal(description.taskId, 'compliment-marathon');
    assert.equal(description.audience, 'single');
    assert.equal(description.intensity, 'mild');
    assert.equal(description.referencesDrinking, false);
  });
});
