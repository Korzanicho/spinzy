import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { contentSetSchema } from '../src/contentSet/contentSetSchema.ts';
import type { ContentSet, Task } from '../src/contentSet/contentSetTypes.ts';
import { parseTemplateTags } from '../src/templateTags/parseTemplateTags.ts';
import {
  accessPlans,
  ongoingEndConditionKinds,
  taskAudiences,
  taskIntensities,
  taskLocalizationTemplateFields,
} from '../src/vocabulary/closedLists.ts';
import { tagCatalog } from '../src/vocabulary/tagCatalog.ts';
import { SAMPLE_CONTENT_SET_PATH, readPackageJson } from './testSupport.ts';

const parsed = contentSetSchema.safeParse(readPackageJson(SAMPLE_CONTENT_SET_PATH));

function sample(): ContentSet {
  assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
  return parsed.data;
}

function templateTexts(task: Task): string[] {
  return Object.values(task.localizations).flatMap((localization) =>
    taskLocalizationTemplateFields.flatMap((field) => localization[field] ?? []),
  );
}

function tagNames(task: Task): Set<string> {
  return new Set(
    templateTexts(task).flatMap((text) => parseTemplateTags(text).tags.map((tag) => tag.name)),
  );
}

describe('sample content set', () => {
  test('parses with the content set schema', () => {
    assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
  });

  test('declares Polish and English', () => {
    assert.deepEqual(
      sample().languages.map((language) => language.code),
      ['pl', 'en'],
    );
  });

  test('covers every task kind', () => {
    const { tasks } = sample();
    const timerTag = tagCatalog.find((tag) => tag.parameter !== null)?.name;
    const kinds = {
      single: tasks.some((task) => task.audience === 'single' && !task.ongoing),
      everyone: tasks.some((task) => task.audience === 'everyone' && !task.ongoing),
      timer: tasks.some((task) => timerTag !== undefined && tagNames(task).has(timerTag)),
      sponsored: tasks.some((task) => task.sponsorship !== undefined),
    };
    assert.deepEqual(kinds, { single: true, everyone: true, timer: true, sponsored: true });
    for (const audience of taskAudiences) {
      assert.ok(
        tasks.some((task) => task.ongoing && task.audience === audience),
        `ongoing ${audience}`,
      );
    }
  });

  test('uses every tag of the catalog', () => {
    const used = new Set(sample().tasks.flatMap((task) => [...tagNames(task)]));
    for (const tag of tagCatalog) assert.ok(used.has(tag.name), tag.name);
  });

  test('uses every access plan on some pack', () => {
    const plans = new Set(sample().packs.map((pack) => pack.accessPlan));
    for (const plan of accessPlans) assert.ok(plans.has(plan), plan);
  });

  test('has a seasonal pack with an availability window', () => {
    assert.ok(sample().packs.some((pack) => pack.availabilityWindow !== undefined));
  });

  test('uses both end-condition kinds including a fixed spin count', () => {
    const conditions = sample().tasks.flatMap((task) =>
      task.ongoing ? [task.ongoing.endCondition] : [],
    );
    for (const kind of ongoingEndConditionKinds) {
      assert.ok(
        conditions.some((condition) => condition.kind === kind),
        kind,
      );
    }
    assert.ok(
      conditions.some(
        (condition) => condition.kind === 'spin-count' && condition.minSpins === condition.maxSpins,
      ),
    );
  });

  test('uses every intensity', () => {
    const intensities = new Set(sample().tasks.map((task) => task.intensity));
    for (const intensity of taskIntensities) assert.ok(intensities.has(intensity), intensity);
  });

  test('has an 18+ category and an 18+ task', () => {
    const { categories, tasks } = sample();
    assert.ok(categories.some((category) => category.isAdultOnly));
    assert.ok(tasks.some((task) => task.isAdultOnly));
  });

  test('has drinking tasks with and without an alternative penalty', () => {
    const drinkingTasks = sample().tasks.filter((task) => task.referencesDrinking);
    const hasAlternative = (task: Task) =>
      Object.values(task.localizations).some(
        (localization) => localization.alternativeBody !== undefined,
      );
    assert.ok(drinkingTasks.some(hasAlternative));
    assert.ok(drinkingTasks.some((task) => !hasAlternative(task)));
  });

  test('has a machine-translated localization with provider and source language', () => {
    const { packs, categories, tasks } = sample();
    const provenances = [...packs, ...categories, ...tasks].flatMap((element) =>
      Object.values(element.localizations).map((localization) => localization.provenance),
    );
    assert.ok(
      provenances.some(
        (provenance) =>
          provenance.kind === 'machine-translation' &&
          provenance.machineTranslationProvider.length > 0 &&
          provenance.sourceLanguage.length > 0,
      ),
    );
  });
});
