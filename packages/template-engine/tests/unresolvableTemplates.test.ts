import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { EngineIssue, TemplateResolution } from '../src/index.ts';
import {
  ania,
  bartek,
  buildRequest,
  failingRandomSource,
  makePlayers,
  type ResolveOptions,
} from './engineTestSupport.ts';
import { resolveTaskTemplate } from '../src/index.ts';

/** Resolves with a random source that fails the test when called and expects `unresolvable`. */
function issuesOf(text: string, options: ResolveOptions = {}): readonly EngineIssue[] {
  const result: TemplateResolution = resolveTaskTemplate(
    buildRequest(text, { ...options, randomSource: failingRandomSource() }),
  );
  assert.equal(result.kind, 'unresolvable');
  assert.equal('text' in result, false);
  return result.issues;
}

const codesOf = (issues: readonly EngineIssue[]) => issues.map((issue) => issue.code);

describe('template issues', () => {
  test('unknown tag reports its position and the allowed tags (US3-2)', () => {
    const [issue, ...rest] = issuesOf('Hej {gracz_x}!');
    assert.deepEqual(rest, []);
    assert.equal(issue?.code, 'tag.unknown');
    assert.equal(issue.textPosition, 4);
    assert.ok(Array.isArray(issue.expected) && issue.expected.includes('gracz'));
    assert.match(issue.message, /gracz_x/u);
  });

  test('unclosed brace and malformed timer are syntax issues with positions (US3-3)', () => {
    const issues = issuesOf('{gracz pije. {timer:abc}');
    assert.deepEqual(codesOf(issues), ['tag.syntax', 'tag.syntax']);
    assert.deepEqual(
      issues.map((issue) => issue.textPosition),
      [0, 13],
    );
    assert.deepEqual(codesOf(issuesOf('Stray } brace')), ['tag.syntax']);
  });

  test('sponsor tag outside a sponsored task is a template issue', () => {
    assert.deepEqual(codesOf(issuesOf('Toast od {sponsor}!', { sponsorName: 'X' })), [
      'tag.sponsor-outside-sponsored-task',
    ]);
  });

  test('{gracz} in an everyone task is not allowed for the audience', () => {
    assert.deepEqual(codesOf(issuesOf('{gracz} pije.', { context: { audience: 'everyone' } })), [
      'tag.not-allowed-for-audience',
    ]);
  });

  test('timer out of range, duplicated, in an ongoing task or in endText', () => {
    assert.deepEqual(codesOf(issuesOf('{timer:4}')), ['timer.out-of-range']);
    assert.deepEqual(codesOf(issuesOf('{timer:301}')), ['timer.out-of-range']);
    assert.deepEqual(codesOf(issuesOf('{timer:30} {timer:40}')), ['timer.multiple']);
    assert.deepEqual(codesOf(issuesOf('{timer:30}', { context: { isOngoing: true } })), [
      'timer.in-ongoing-task',
    ]);
    assert.deepEqual(codesOf(issuesOf('{timer:30}', { context: { field: 'endText' } })), [
      'tag.not-allowed-in-field',
    ]);
  });

  test('{losowy_gracz_2} without {losowy_gracz}', () => {
    const [issue] = issuesOf('{gracz} i {losowy_gracz_2}');
    assert.equal(issue?.code, 'tag.second-random-player-without-first');
    assert.equal(issue.textPosition, 10);
  });

  test('all template issues come together and hide context issues (FR-015)', () => {
    const issues = issuesOf('{nieznany} {timer:1} {losowy_gracz_2} {wszyscy}', {
      languageData: null,
      game: { players: [], roundNumber: 0 },
    });
    assert.deepEqual(codesOf(issues), [
      'tag.unknown',
      'timer.out-of-range',
      'tag.second-random-player-without-first',
    ]);
  });
});

describe('context issues', () => {
  test('{sponsor} without a sponsor name is a missing value (US3-4)', () => {
    for (const sponsorName of [undefined, '', '   ']) {
      const options: ResolveOptions = {
        context: { isSponsored: true },
        ...(sponsorName === undefined ? {} : { sponsorName }),
      };
      const [issue, ...rest] = issuesOf('Toast od {sponsor}!', options);
      assert.deepEqual(rest, []);
      assert.equal(issue?.code, 'tag.value-missing');
      assert.equal(issue.tagName, 'sponsor');
      assert.equal(issue.textPosition, 9);
    }
  });

  test('too few players for the distinct person tags', () => {
    const [issue, ...rest] = issuesOf('{gracz}, {nastepny_gracz} i {losowy_gracz}', {
      game: { players: [ania, bartek] },
    });
    assert.deepEqual(rest, []);
    assert.equal(issue?.code, 'game.not-enough-players');
    assert.equal(issue.expected, 3);
    assert.equal(issue.actual, 2);
  });

  test('never fewer than the game minimum of two players', () => {
    const [issue] = issuesOf('Na zdrowie!', { game: { players: [ania] } });
    assert.equal(issue?.code, 'game.not-enough-players');
    assert.equal(issue.expected, 2);
    assert.equal(issue.actual, 1);
  });

  test('empty players is an invalid context (and not also a player count issue)', () => {
    const issues = issuesOf('{gracz} pije.', { game: { players: [] } });
    assert.deepEqual(
      issues.map(({ code, actual }) => [code, actual]),
      [['game.invalid-context', 'players']],
    );
  });

  test('duplicate player ids', () => {
    const issues = issuesOf('Na zdrowie!', {
      game: { players: [ania, { id: 'p1', name: 'Ania 2' }, bartek] },
    });
    assert.deepEqual(
      issues.map(({ code, actual }) => [code, actual]),
      [['game.invalid-context', 'players']],
    );
  });

  test('drawnPlayerId is needed for {gracz} and {nastepny_gracz} in a single task', () => {
    for (const text of ['{gracz} pije.', '{nastepny_gracz} pije.']) {
      for (const drawnPlayerId of [undefined, 'p9']) {
        const game = {
          players: makePlayers(4),
          roundNumber: 1,
          ...(drawnPlayerId ? { drawnPlayerId } : {}),
        };
        const issues = resolveTaskTemplate({
          ...buildRequest(text, { randomSource: failingRandomSource() }),
          game,
        });
        assert.equal(issues.kind, 'unresolvable');
        assert.deepEqual(
          issues.issues.map(({ code, actual }) => [code, actual]),
          [['game.invalid-context', 'drawnPlayerId']],
        );
      }
    }
  });

  test('currentTurnPlayerId is needed for {nastepny_gracz} in an everyone task', () => {
    const request = buildRequest('{nastepny_gracz} wybiera.', {
      context: { audience: 'everyone' },
      randomSource: failingRandomSource(),
    });
    for (const currentTurnPlayerId of [undefined, 'p9']) {
      const result = resolveTaskTemplate({
        ...request,
        game: {
          players: makePlayers(4),
          roundNumber: 1,
          ...(currentTurnPlayerId ? { currentTurnPlayerId } : {}),
        },
      });
      assert.equal(result.kind, 'unresolvable');
      assert.deepEqual(
        result.issues.map(({ code, actual }) => [code, actual]),
        [['game.invalid-context', 'currentTurnPlayerId']],
      );
    }
  });

  test('no anchor is needed without {gracz} and {nastepny_gracz}', () => {
    const result = resolveTaskTemplate({
      ...buildRequest('{losowy_gracz} pije.'),
      game: { players: makePlayers(3), roundNumber: 1 },
    });
    assert.equal(result.kind, 'resolved');
  });

  test('round number must be an integer of at least 1', () => {
    for (const roundNumber of [0, -1, 1.5, Number.NaN]) {
      const issues = issuesOf('Runda {numer_rundy}', { game: { roundNumber } });
      assert.deepEqual(
        issues.map(({ code, actual }) => [code, actual]),
        [['game.invalid-context', 'roundNumber']],
      );
    }
  });

  test('{wszyscy} and {timer:N} need language data of the template language', () => {
    const missing = issuesOf('{wszyscy} piją. {timer:30}', { languageData: null });
    assert.deepEqual(
      missing.map(({ code, tagName, expected, actual }) => [code, tagName, expected, actual]),
      [
        ['language.tag-data-missing', 'wszyscy', 'pl', undefined],
        ['language.tag-data-missing', 'timer', 'pl', undefined],
      ],
    );
    const english = issuesOf('{wszyscy} piją.', {
      languageCode: 'de',
      languageData: { languageCode: 'en', everyoneWord: 'everyone', timerLabel: '{seconds} s' },
    });
    assert.deepEqual(
      english.map(({ code, expected, actual }) => [code, expected, actual]),
      [['language.tag-data-missing', 'de', 'en']],
    );
  });

  test('the same tag missing data twice is reported once', () => {
    const issues = issuesOf('{wszyscy}, tak, {wszyscy}.', { languageData: null });
    assert.deepEqual(codesOf(issues), ['language.tag-data-missing']);
    assert.equal(issues[0]?.textPosition, 0);
  });

  test('language data is not needed without {wszyscy} and {timer:N}', () => {
    const result = resolveTaskTemplate(buildRequest('{gracz} pije.', { languageData: null }));
    assert.equal(result.kind, 'resolved');
  });

  test('all context issues come together', () => {
    const issues = issuesOf('{gracz}, {sponsor}, {wszyscy}, {losowy_gracz} i {losowy_gracz_2}', {
      context: { isSponsored: true },
      languageData: null,
      game: { players: [ania, bartek], drawnPlayerId: 'p9', roundNumber: 0 },
    });
    assert.deepEqual(codesOf(issues).sort(), [
      'game.invalid-context',
      'game.invalid-context',
      'game.not-enough-players',
      'language.tag-data-missing',
      'tag.value-missing',
    ]);
    for (const issue of issues) assert.ok(issue.message.length > 0);
  });
});
