import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';

import { validateContentSet } from '../src/validation/validateContentSet.ts';
import { SAMPLE_CONTENT_SET_PATH, readPackageJson } from './testSupport.ts';

type JsonObject = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const TASK_COUNT = 5000;
const BUDGET_MILLISECONDS = 5000;
const THIRD_LANGUAGE = 'de';

function addThirdLanguage(element: JsonObject): void {
  const english = element.localizations.en;
  element.localizations[THIRD_LANGUAGE] = {
    ...structuredClone(english),
    provenance: { kind: 'human-translation', sourceLanguage: 'pl', verification: 'unverified' },
  };
}

function buildLargeContentSet(): JsonObject {
  const sample = readPackageJson<JsonObject>(SAMPLE_CONTENT_SET_PATH);
  sample.languages.push({ code: THIRD_LANGUAGE, nativeName: 'Deutsch' });
  for (const element of [...sample.packs, ...sample.categories]) addThirdLanguage(element);
  const templates: JsonObject[] = sample.tasks;
  sample.tasks = Array.from({ length: TASK_COUNT }, (_, index) => {
    const task = structuredClone(templates[index % templates.length]) as JsonObject;
    task.id = `${task.id}-${index}`;
    addThirdLanguage(task);
    return task;
  });
  return sample;
}

test(`validates ${TASK_COUNT} tasks in 3 languages within ${BUDGET_MILLISECONDS} ms`, () => {
  const document = buildLargeContentSet();
  const startedAt = performance.now();
  const report = validateContentSet(document);
  const elapsed = performance.now() - startedAt;
  assert.equal(report.errorCount, 0, JSON.stringify(report.issues.slice(0, 3), null, 2));
  assert.ok(elapsed < BUDGET_MILLISECONDS, `took ${Math.round(elapsed)} ms`);
});
