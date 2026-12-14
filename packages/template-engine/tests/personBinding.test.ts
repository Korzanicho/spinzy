import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { createSeededRandomSource, resolveTaskTemplate } from '../src/index.ts';
import {
  ania,
  bartek,
  buildRequest,
  celina,
  failingRandomSource,
  resolve,
  sequenceRandomSource,
} from './engineTestSupport.ts';

const bodyBinding = { gracz: 'p1', losowy_gracz: 'p4' } as const;

describe('person binding', () => {
  test('end text reuses the persons of the body with any seed (US4-1)', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const result = resolve('Koniec: {gracz} i {losowy_gracz} mogą odpocząć.', {
        context: { field: 'endText', isOngoing: true },
        personBinding: bodyBinding,
        randomSource: createSeededRandomSource(seed),
      });
      assert.deepEqual(result, {
        kind: 'resolved',
        text: 'Koniec: Ania i Darek mogą odpocząć.',
        personBinding: bodyBinding,
      });
    }
  });

  test('the body binding resolved first is reused by the alternative body (US4-2)', () => {
    const body = resolve('{gracz} i {losowy_gracz} tańczą.', {
      randomSource: sequenceRandomSource([0.5]),
    });
    assert.equal(body.kind, 'resolved');
    const alternative = resolve('{gracz} i {losowy_gracz} biorą punkt karny.', {
      context: { field: 'alternativeBody' },
      personBinding: body.personBinding,
      randomSource: failingRandomSource(),
    });
    assert.deepEqual(alternative, {
      kind: 'resolved',
      text: 'Ania i Celina biorą punkt karny.',
      personBinding: body.personBinding,
    });
  });

  test('unbound tags are drawn without bound players and merged into the binding (US4-3)', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const result = resolve('{losowy_gracz_2} dołącza do {losowy_gracz}.', {
        context: { field: 'endText' },
        personBinding: bodyBinding,
        randomSource: createSeededRandomSource(seed),
        game: { drawnPlayerId: 'p1' },
      });
      assert.equal(result.kind, 'resolved');
      const second = result.personBinding.losowy_gracz_2;
      assert.ok(second === 'p2' || second === 'p3', `seed ${seed}: ${second}`);
      assert.deepEqual(result.personBinding, { ...bodyBinding, losowy_gracz_2: second });
    }
  });

  test('only one draw per unbound random tag', () => {
    const random = sequenceRandomSource([0]);
    const result = resolve('{gracz}, {losowy_gracz} i {losowy_gracz_2}', {
      personBinding: { losowy_gracz: 'p3' },
      randomSource: random,
    });
    assert.deepEqual(result, {
      kind: 'resolved',
      text: 'Ania, Celina i Bartek',
      personBinding: { losowy_gracz: 'p3', gracz: 'p1', losowy_gracz_2: 'p2' },
    });
    assert.equal(random.calls(), 1);
  });

  test('{nastepny_gracz} is anchored on the bound {gracz}, not on drawnPlayerId', () => {
    const result = resolve('{gracz} podaje {nastepny_gracz}.', {
      personBinding: { gracz: 'p2' },
      game: { drawnPlayerId: 'p1' },
    });
    assert.equal(result.kind, 'resolved');
    assert.equal(result.text, 'Bartek podaje Celina.');
  });

  test('a bound {nastepny_gracz} is kept', () => {
    const result = resolve('{nastepny_gracz} kończy.', {
      context: { field: 'endText' },
      personBinding: { nastepny_gracz: 'p4' },
      game: { drawnPlayerId: 'p1' },
    });
    assert.equal(result.kind, 'resolved');
    assert.equal(result.text, 'Darek kończy.');
  });

  test('no drawnPlayerId is needed when the binding covers the anchor', () => {
    for (const [text, binding, expected] of [
      ['{gracz} kończy.', { gracz: 'p3' }, 'Celina kończy.'],
      ['{nastepny_gracz} kończy.', { gracz: 'p3' }, 'Darek kończy.'],
      ['{nastepny_gracz} kończy.', { nastepny_gracz: 'p2' }, 'Bartek kończy.'],
    ] as const) {
      const request = buildRequest(text, { personBinding: binding });
      const result = resolveTaskTemplate({
        ...request,
        game: { players: request.game.players, roundNumber: 1 },
      });
      assert.equal(result.kind, 'resolved');
      assert.equal(result.text, expected);
    }
  });

  test('end text with only {losowy_gracz_2} resolves when the binding has {losowy_gracz}', () => {
    const result = resolve('{losowy_gracz_2} też pije.', {
      context: { field: 'endText' },
      personBinding: { losowy_gracz: 'p2' },
      randomSource: sequenceRandomSource([0]),
    });
    assert.equal(result.kind, 'resolved');
    assert.equal(result.text, 'Ania też pije.');
  });

  test('a bound player who left the game is reported', () => {
    const result = resolve('{gracz} i {losowy_gracz}', {
      personBinding: bodyBinding,
      game: { players: [ania, bartek, celina] },
      randomSource: failingRandomSource(),
    });
    assert.equal(result.kind, 'unresolvable');
    assert.deepEqual(
      result.issues.map(({ code, tagName, actual }) => [code, tagName, actual]),
      [['binding.player-not-in-game', 'losowy_gracz', 'p4']],
    );
  });

  test('a binding naming one player for two tags is an invalid context', () => {
    const result = resolve('{gracz} i {losowy_gracz}', {
      personBinding: { gracz: 'p1', losowy_gracz: 'p1' },
      randomSource: failingRandomSource(),
    });
    assert.equal(result.kind, 'unresolvable');
    assert.deepEqual(
      result.issues.map(({ code, actual }) => [code, actual]),
      [['game.invalid-context', 'personBinding']],
    );
  });

  test('a derived {gracz} or {nastepny_gracz} must not repeat a bound player', () => {
    for (const [text, personBinding] of [
      ['{gracz} i {losowy_gracz}', { losowy_gracz: 'p1' }],
      ['{nastepny_gracz} i {losowy_gracz}', { losowy_gracz: 'p2' }],
      ['{gracz} i {nastepny_gracz}', { nastepny_gracz: 'p1' }],
    ] as const) {
      const result = resolve(text, { personBinding, randomSource: failingRandomSource() });
      assert.equal(result.kind, 'unresolvable', text);
      assert.deepEqual(
        result.issues.map(({ code, actual }) => [code, actual]),
        [['game.invalid-context', 'personBinding']],
      );
    }
  });

  test('bound tags absent from the text still count as different persons', () => {
    const result = resolve('{losowy_gracz} pije.', {
      personBinding: { gracz: 'p1', nastepny_gracz: 'p2' },
      game: { players: [ania, bartek] },
      randomSource: failingRandomSource(),
    });
    assert.equal(result.kind, 'unresolvable');
    assert.deepEqual(
      result.issues.map(({ code, expected, actual }) => [code, expected, actual]),
      [['game.not-enough-players', 3, 2]],
    );
  });
});
