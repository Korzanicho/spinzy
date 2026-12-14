import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';

import { taskLocalizationTemplateFields, type ContentSet } from '@spinzy/content-model';

import {
  createSeededRandomSource,
  findTagLanguageData,
  resolveTaskTemplate,
} from '../src/index.ts';
import { makePlayers } from './engineTestSupport.ts';

const sampleSet = JSON.parse(
  readFileSync(
    new URL('../../content-model/examples/sample-content-set.json', import.meta.url),
    'utf8',
  ),
) as ContentSet;

test('resolves every text of the sample set in < 1 s total, median card < 1 ms (SC-004 proxy)', () => {
  const players = makePlayers(6);
  const durations: number[] = [];
  const started = performance.now();
  for (const task of sampleSet.tasks) {
    for (const [languageCode, localization] of Object.entries(task.localizations)) {
      for (const field of taskLocalizationTemplateFields) {
        const text = localization[field];
        if (text === undefined) continue;
        const cardStarted = performance.now();
        const result = resolveTaskTemplate({
          template: {
            text,
            languageCode,
            context: {
              audience: task.audience,
              field,
              isSponsored: task.sponsorship !== undefined,
              isOngoing: task.ongoing !== undefined,
            },
            sponsorName: 'Sample Sponsor',
          },
          languageData: findTagLanguageData(languageCode),
          game: { players, drawnPlayerId: 'p1', currentTurnPlayerId: 'p1', roundNumber: 3 },
          randomSource: createSeededRandomSource(durations.length),
        });
        durations.push(performance.now() - cardStarted);
        assert.equal(result.kind, 'resolved', `${task.id} [${languageCode}] ${field}`);
      }
    }
  }
  const total = performance.now() - started;
  durations.sort((left, right) => left - right);
  const median = durations[Math.floor(durations.length / 2)] ?? 0;
  assert.ok(durations.length > 0);
  assert.ok(total < 1000, `total ${total.toFixed(1)} ms`);
  assert.ok(median < 1, `median ${median.toFixed(3)} ms`);
  console.log(
    `sample set: ${durations.length} texts, total ${total.toFixed(1)} ms, median ${median.toFixed(3)} ms`,
  );
});
