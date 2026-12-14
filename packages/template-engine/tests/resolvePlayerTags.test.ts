import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { createSeededRandomSource, resolveTaskTemplate, type Player } from '../src/index.ts';
import {
  ania,
  bartek,
  buildRequest,
  resolve,
  resolvedText,
  sequenceRandomSource,
} from './engineTestSupport.ts';

describe('player tags', () => {
  test('{gracz} becomes the drawn player (US1-1)', () => {
    assert.equal(
      resolvedText('{gracz}, opowiedz o swojej najgorszej randce'),
      'Ania, opowiedz o swojej najgorszej randce',
    );
  });

  test('{losowy_gracz} and {losowy_gracz_2} are two different players other than {gracz} (US1-2)', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const result = resolve('{gracz}, wybierz: {losowy_gracz} czy {losowy_gracz_2}?', {
        randomSource: createSeededRandomSource(seed),
      });
      assert.equal(result.kind, 'resolved');
      const { gracz, losowy_gracz: first, losowy_gracz_2: second } = result.personBinding;
      assert.equal(gracz, 'p1');
      assert.ok(first && second && first !== second);
      assert.ok(['p2', 'p3', 'p4'].includes(first) && ['p2', 'p3', 'p4'].includes(second));
    }
  });

  test('{nastepny_gracz} is the next player in order and wraps around (US1-3)', () => {
    assert.equal(resolvedText('{nastepny_gracz}', { game: { drawnPlayerId: 'p2' } }), 'Celina');
    assert.equal(resolvedText('{nastepny_gracz}', { game: { drawnPlayerId: 'p4' } }), 'Ania');
  });

  test('a repeated tag names the same person every time (US1-4)', () => {
    const text = resolvedText('{losowy_gracz} i {gracz}, a potem znowu {losowy_gracz}.', {
      randomSource: sequenceRandomSource([0.5]),
    });
    assert.equal(text, 'Celina i Ania, a potem znowu Celina.');
  });

  test('the same random source gives the same result twice (US1-5)', () => {
    const first = resolveTaskTemplate(
      buildRequest('{gracz} vs {losowy_gracz}', { randomSource: createSeededRandomSource(9) }),
    );
    const second = resolveTaskTemplate(
      buildRequest('{gracz} vs {losowy_gracz}', { randomSource: createSeededRandomSource(9) }),
    );
    assert.deepEqual(first, second);
  });

  test('two players are enough for {gracz} with {nastepny_gracz}', () => {
    assert.equal(
      resolvedText('{gracz} pije z {nastepny_gracz}.', { game: { players: [ania, bartek] } }),
      'Ania pije z Bartek.',
    );
  });

  test('{losowy_gracz} is never {gracz} or {nastepny_gracz}', () => {
    const drawn = new Set<string>();
    for (let seed = 0; seed < 100; seed += 1) {
      const result = resolve('{gracz}, {nastepny_gracz}, {losowy_gracz}', {
        randomSource: createSeededRandomSource(seed),
      });
      assert.equal(result.kind, 'resolved');
      drawn.add(result.personBinding.losowy_gracz ?? '');
    }
    assert.deepEqual([...drawn].sort(), ['p3', 'p4']);
  });

  test('candidates are the unbound players in list order', () => {
    const random = sequenceRandomSource([0, 0.99]);
    const result = resolve('{gracz}: {losowy_gracz}, {losowy_gracz_2}', { randomSource: random });
    assert.equal(result.kind, 'resolved');
    assert.deepEqual(result.personBinding, {
      gracz: 'p1',
      losowy_gracz: 'p2',
      losowy_gracz_2: 'p4',
    });
    assert.equal(random.calls(), 2);
  });

  test('an everyone task anchors {nastepny_gracz} on the current-turn player and draws from all other unbound players', () => {
    const random = sequenceRandomSource([0]);
    const result = resolve('{wszyscy} piją, {nastepny_gracz} wybiera {losowy_gracz}.', {
      context: { audience: 'everyone' },
      game: { drawnPlayerId: undefined, currentTurnPlayerId: 'p3' },
      randomSource: random,
    });
    assert.deepEqual(result, {
      kind: 'resolved',
      text: 'Wszyscy piją, Darek wybiera Ania.',
      personBinding: { nastepny_gracz: 'p4', losowy_gracz: 'p1' },
    });
  });

  test('players with the same name are told apart by id', () => {
    const twins: Player[] = [
      { id: 'a', name: 'Ola' },
      { id: 'b', name: 'Ola' },
    ];
    const result = resolve('{gracz} i {nastepny_gracz}', {
      game: { players: twins, drawnPlayerId: 'a' },
    });
    assert.deepEqual(result, {
      kind: 'resolved',
      text: 'Ola i Ola',
      personBinding: { gracz: 'a', nastepny_gracz: 'b' },
    });
  });

  test('names are inserted literally, even with braces, emoji, diacritics or RTL text', () => {
    const literalNames: Player[] = [
      { id: 'a', name: '{gracz}' },
      { id: 'b', name: 'Ola {VIP}' },
      { id: 'c', name: 'Zoe\u0301 👍🏽' },
      { id: 'd', name: 'שרה' },
    ];
    const text = resolvedText('{gracz}|{nastepny_gracz}|{losowy_gracz}|{losowy_gracz_2}', {
      game: { players: literalNames, drawnPlayerId: 'a' },
      randomSource: sequenceRandomSource([0, 0]),
    });
    assert.equal(text, '{gracz}|Ola {VIP}|Zoe\u0301 👍🏽|שרה');
  });

  test('a template without tags is returned unchanged and draws nothing', () => {
    const random = sequenceRandomSource([0.5]);
    assert.deepEqual(resolve('Wszyscy wstają.', { randomSource: random }), {
      kind: 'resolved',
      text: 'Wszyscy wstają.',
      personBinding: {},
    });
    assert.equal(random.calls(), 0);
  });

  test('the returned binding names every player tag with distinct ids', () => {
    const result = resolve('{gracz} {nastepny_gracz} {losowy_gracz} {losowy_gracz_2}');
    assert.equal(result.kind, 'resolved');
    const ids = Object.values(result.personBinding);
    assert.equal(ids.length, 4);
    assert.equal(new Set(ids).size, 4);
  });

  for (const badValue of [1, -0.1, Number.NaN]) {
    test(`a random source returning ${badValue} is a programming error (RangeError)`, () => {
      assert.throws(() => resolve('{losowy_gracz}', { randomSource: () => badValue }), RangeError);
    });
  }
});
