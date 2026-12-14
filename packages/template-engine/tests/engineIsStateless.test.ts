import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createSeededRandomSource, resolveTaskTemplate } from '../src/index.ts';
import { buildRequest, makePlayers } from './engineTestSupport.ts';

test('interleaved resolutions of different games do not affect each other (FR-018)', () => {
  const template =
    '{gracz}, {nastepny_gracz}, {losowy_gracz} i {losowy_gracz_2} w rundzie {numer_rundy}';
  const gameA = { players: makePlayers(5), drawnPlayerId: 'p2', roundNumber: 2 };
  const gameB = {
    players: [
      { id: 'x', name: 'Xena' },
      { id: 'y', name: 'Yuri' },
      { id: 'z', name: 'Zara' },
      { id: 'w', name: 'Wiktor' },
    ],
    drawnPlayerId: 'z',
    roundNumber: 9,
  };
  const alone = (game: typeof gameA, seed: number) =>
    resolveTaskTemplate(
      buildRequest(template, { game, randomSource: createSeededRandomSource(seed) }),
    );
  const expectedA = [1, 2, 3].map((seed) => alone(gameA, seed));
  const expectedB = [1, 2, 3].map((seed) => alone(gameB, seed));

  const interleaved = [1, 2, 3].flatMap((seed) => [alone(gameA, seed), alone(gameB, seed)]);
  assert.deepEqual(
    interleaved.filter((_, index) => index % 2 === 0),
    expectedA,
  );
  assert.deepEqual(
    interleaved.filter((_, index) => index % 2 === 1),
    expectedB,
  );
});

test('the engine source has no console, network or storage access (FR-019, research R12)', () => {
  const sourceDirectory = new URL('../src/', import.meta.url);
  const files = readdirSync(sourceDirectory, { recursive: true, encoding: 'utf8' }).filter((name) =>
    name.endsWith('.ts'),
  );
  assert.ok(files.length > 0);
  for (const file of files) {
    const source = readFileSync(new URL(file, sourceDirectory), 'utf8');
    assert.doesNotMatch(
      source,
      /\b(console|fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|process)\b|node:/u,
      file,
    );
  }
});
