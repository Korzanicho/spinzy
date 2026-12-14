import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ContentSet } from '../src/contentSet/contentSetTypes.ts';
import { describeTask } from '../src/tasks/describeTask.ts';
import { readPackageJson } from './testSupport.ts';
import { validatePackageFile } from './validationTestSupport.ts';

const THIRD_LANGUAGE_PATH = 'tests/fixtures/valid/third-language.content-set.json';

function describeById(contentSet: ContentSet, taskId: string) {
  const task = contentSet.tasks.find((candidate) => candidate.id === taskId);
  const category = contentSet.categories.find((candidate) => candidate.id === task?.categoryId);
  const pack = contentSet.packs.find((candidate) => candidate.id === category?.packId);
  assert.ok(task && category && pack, taskId);
  return describeTask(task, category, pack);
}

test('a third language added as data only validates with warnings at most', () => {
  const report = validatePackageFile(THIRD_LANGUAGE_PATH);
  assert.equal(report.isValid, true);
  for (const issue of report.issues) {
    assert.ok(
      ['public-layer.word-list-missing', 'availability.missing-parent-localization'].includes(
        issue.ruleCode,
      ),
      issue.message,
    );
  }
  const german = report.languageCompleteness?.find((entry) => entry.language === 'de');
  assert.ok(german);
  assert.equal(german.nativeName, 'Deutsch');
  assert.ok(german.tasks.localizedPercent < 100);
  assert.ok(german.tasks.available > 0);
});

test('a task without a localization in the new language is not offered in it (no fallback)', () => {
  const contentSet = readPackageJson<ContentSet>(THIRD_LANGUAGE_PATH);
  assert.deepEqual(describeById(contentSet, 'late-night-snack').availableLanguages, ['pl', 'en']);
  assert.deepEqual(describeById(contentSet, 'good-qualities').availableLanguages, [
    'pl',
    'en',
    'de',
  ]);
});

test('a machine-translated localization keeps provider, source language and verification', () => {
  const contentSet = readPackageJson<ContentSet>(THIRD_LANGUAGE_PATH);
  const task = contentSet.tasks.find((candidate) => candidate.id === 'good-qualities');
  assert.deepEqual(task?.localizations.de?.provenance, {
    kind: 'machine-translation',
    sourceLanguage: 'en',
    machineTranslationProvider: 'example-mt-model',
    verification: 'unverified',
  });
});
