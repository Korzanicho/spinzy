import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { createSeededRandomSource, resolveTaskTemplate } from '../src/index.ts';
import { buildRequest, makePlayers, sequenceRandomSource } from './engineTestSupport.ts';

const ALL_PLAYER_TAGS = '{gracz}|{nastepny_gracz}|{losowy_gracz}|{losowy_gracz_2}';
const RESOLUTIONS = 100_000;

describe('random player distribution', () => {
  test('100 000 resolutions for 4–20 players never leave braces or repeat a person (SC-002)', () => {
    const random = createSeededRandomSource(2024);
    for (let index = 0; index < RESOLUTIONS; index += 1) {
      const playerCount = 4 + (index % 17);
      const players = makePlayers(playerCount);
      const result = resolveTaskTemplate(
        buildRequest(ALL_PLAYER_TAGS, {
          game: { players, drawnPlayerId: `p${(index % playerCount) + 1}` },
          randomSource: random,
        }),
      );
      assert.equal(result.kind, 'resolved');
      assert.ok(!/[{}]/u.test(result.text), result.text);
      const parts = result.text.split('|');
      assert.equal(new Set(parts).size, 4, result.text);
    }
  });

  test('{losowy_gracz} picks every eligible player within ±2 percentage points of uniform (SC-003)', () => {
    for (const playerCount of [2, 3, 5, 10, 20]) {
      const players = makePlayers(playerCount);
      const counts = new Map<string, number>();
      const random = createSeededRandomSource(playerCount);
      for (let index = 0; index < RESOLUTIONS; index += 1) {
        const result = resolveTaskTemplate(
          buildRequest('{gracz} → {losowy_gracz}', { game: { players }, randomSource: random }),
        );
        assert.equal(result.kind, 'resolved');
        const id = result.personBinding.losowy_gracz ?? '';
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
      const eligible = playerCount - 1;
      assert.equal(counts.size, eligible);
      for (const [id, count] of counts) {
        const share = (count / RESOLUTIONS) * 100;
        assert.ok(Math.abs(share - 100 / eligible) <= 2, `${playerCount} players: ${id} ${share}%`);
      }
    }
  });

  test('one draw per unbound random tag, {losowy_gracz} first', () => {
    const random = sequenceRandomSource([0.99, 0]);
    const result = resolveTaskTemplate(
      buildRequest('{losowy_gracz_2} / {losowy_gracz}', {
        game: { players: makePlayers(3) },
        randomSource: random,
      }),
    );
    assert.equal(random.calls(), 2);
    assert.deepEqual(result, {
      kind: 'resolved',
      text: 'Player 1 / Player 3',
      personBinding: { losowy_gracz: 'p3', losowy_gracz_2: 'p1' },
    });
  });
});
