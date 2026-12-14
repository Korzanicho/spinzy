import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import {
  createSeededRandomSource,
  findTagLanguageData,
  resolveTaskTemplate,
} from '../src/index.ts';

const players = [
  { id: 'p1', name: 'Zoe\u0301 👍🏽' },
  { id: 'p2', name: 'שרה' },
  { id: 'p3', name: '👨‍👩‍👧 Ola' },
];
const templates = [
  '👨‍👩‍👧 {gracz} i {losowy_gracz}: e\u0301 {timer:30}',
  'Zoe\u0301! {wszyscy} 🇵🇱 piją, {nastepny_gracz} wybiera.',
];

function resolveAll(): unknown[] {
  return templates.map((text, seed) =>
    resolveTaskTemplate({
      template: {
        text,
        languageCode: 'pl',
        context: { audience: 'single', field: 'body', isSponsored: false, isOngoing: false },
      },
      languageData: findTagLanguageData('pl'),
      game: { players, drawnPlayerId: 'p1', roundNumber: 1 },
      randomSource: createSeededRandomSource(seed),
    }),
  );
}

test('resolution works without Intl.Segmenter and gives the same result (research R2)', () => {
  const engineEntry = fileURLToPath(new URL('../src/index.ts', import.meta.url));
  const script = `
    delete Intl.Segmenter;
    const engine = await import(${JSON.stringify(engineEntry)});
    const players = ${JSON.stringify(players)};
    const templates = ${JSON.stringify(templates)};
    const results = templates.map((text, seed) => engine.resolveTaskTemplate({
      template: { text, languageCode: 'pl', context: { audience: 'single', field: 'body', isSponsored: false, isOngoing: false } },
      languageData: engine.findTagLanguageData('pl'),
      game: { players, drawnPlayerId: 'p1', roundNumber: 1 },
      randomSource: engine.createSeededRandomSource(seed),
    }));
    process.stdout.write(JSON.stringify({ hasSegmenter: typeof Intl.Segmenter, results }));
  `;
  const output = execFileSync(process.execPath, ['--input-type=module', '--eval', script], {
    encoding: 'utf8',
  });
  const child = JSON.parse(output) as { hasSegmenter: string; results: unknown[] };
  assert.equal(child.hasSegmenter, 'undefined');
  const inProcess = resolveAll();
  assert.ok(inProcess.every((result) => (result as { kind: string }).kind === 'resolved'));
  assert.deepEqual(child.results, inProcess);
});
