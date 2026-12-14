import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { computeLanguageCompleteness } from '../src/completeness/computeLanguageCompleteness.ts';
import type { ContentSet } from '../src/contentSet/contentSetTypes.ts';
import { MINIMAL_CONTENT_SET_PATH, readPackageJson } from './testSupport.ts';

const minimal = (): ContentSet => readPackageJson<ContentSet>(MINIMAL_CONTENT_SET_PATH);

function addTask(
  contentSet: ContentSet,
  id: string,
  changes: Partial<ContentSet['tasks'][number]> = {},
) {
  const template = contentSet.tasks[0];
  assert.ok(template);
  const task = { ...structuredClone(template), id, ...changes };
  (contentSet.tasks as ContentSet['tasks'][number][]).push(task);
  return task;
}

const completenessOf = (contentSet: ContentSet, language: string) => {
  const entry = computeLanguageCompleteness(contentSet).find((item) => item.language === language);
  assert.ok(entry, language);
  return entry;
};

describe('computeLanguageCompleteness', () => {
  test('reports one entry per declared language with localized and verified counts', () => {
    assert.deepEqual(computeLanguageCompleteness(minimal()), [
      {
        language: 'pl',
        nativeName: 'Polski',
        packs: { total: 1, localized: 1, verified: 1, localizedPercent: 100, verifiedPercent: 100 },
        categories: {
          total: 1,
          localized: 1,
          verified: 1,
          localizedPercent: 100,
          verifiedPercent: 100,
        },
        tasks: {
          total: 1,
          localized: 1,
          available: 1,
          verified: 1,
          localizedPercent: 100,
          verifiedPercent: 100,
        },
      },
      {
        language: 'en',
        nativeName: 'English',
        packs: { total: 1, localized: 1, verified: 0, localizedPercent: 100, verifiedPercent: 0 },
        categories: {
          total: 1,
          localized: 1,
          verified: 1,
          localizedPercent: 100,
          verifiedPercent: 100,
        },
        tasks: {
          total: 1,
          localized: 1,
          available: 1,
          verified: 1,
          localizedPercent: 100,
          verifiedPercent: 100,
        },
      },
    ]);
  });

  test('follows the declaration order of languages', () => {
    const contentSet = minimal();
    (contentSet.languages as ContentSet['languages'][number][]).reverse();
    assert.deepEqual(
      computeLanguageCompleteness(contentSet).map((entry) => entry.language),
      ['en', 'pl'],
    );
  });

  test('excludes retired elements', () => {
    const contentSet = minimal();
    const retired = addTask(contentSet, 'retired-task', { status: 'retired' });
    delete (retired.localizations as Record<string, unknown>).en;
    assert.equal(completenessOf(contentSet, 'en').tasks.total, 1);
    assert.equal(completenessOf(contentSet, 'en').tasks.localizedPercent, 100);
  });

  test('a task is available only where its category and pack are localized too', () => {
    const contentSet = minimal();
    delete (contentSet.categories[0]?.localizations as Record<string, unknown>).en;
    const en = completenessOf(contentSet, 'en');
    assert.equal(en.tasks.localized, 1);
    assert.equal(en.tasks.available, 0);
    assert.equal(en.categories.localized, 0);
    assert.equal(completenessOf(contentSet, 'pl').tasks.available, 1);
  });

  test('counts auto-verified and human-verified localizations as verified', () => {
    const contentSet = minimal();
    const task = contentSet.tasks[0];
    assert.ok(task?.localizations.en);
    (task.localizations.en as { provenance: unknown }).provenance = {
      kind: 'machine-translation',
      sourceLanguage: 'pl',
      machineTranslationProvider: 'example-mt-model',
      verification: 'auto-verified',
    };
    assert.equal(completenessOf(contentSet, 'en').tasks.verified, 1);
  });

  test('rounds percentages to one decimal', () => {
    const contentSet = minimal();
    for (const id of ['second-task', 'third-task']) {
      const task = addTask(contentSet, id);
      if (id === 'third-task') delete (task.localizations as Record<string, unknown>).en;
    }
    const tasks = completenessOf(contentSet, 'en').tasks;
    assert.equal(tasks.localized, 2);
    assert.equal(tasks.localizedPercent, 66.7);
    assert.equal(tasks.verifiedPercent, 66.7);
  });

  test('a language with nothing to localize is 100 % complete', () => {
    const contentSet = minimal();
    const task = contentSet.tasks[0];
    assert.ok(task);
    (task as { status: string }).status = 'retired';
    const tasks = completenessOf(contentSet, 'pl').tasks;
    assert.deepEqual(tasks, {
      total: 0,
      localized: 0,
      available: 0,
      verified: 0,
      localizedPercent: 100,
      verifiedPercent: 100,
    });
  });
});
