import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { findSecondRandomPlayerIssue } from '../src/templateTags/findSecondRandomPlayerIssue.ts';
import {
  findTemplateTagIssues,
  type TemplateContext,
} from '../src/templateTags/findTemplateTagIssues.ts';
import { tagCatalog } from '../src/vocabulary/tagCatalog.ts';

const singleBody: TemplateContext = {
  audience: 'single',
  field: 'body',
  isSponsored: false,
  isOngoing: false,
};

describe('findTemplateTagIssues', () => {
  test('returns no issues for a valid template', () => {
    assert.deepEqual(
      findTemplateTagIssues('{gracz} i {losowy_gracz}: {wszyscy} piją. {timer:30}', singleBody),
      [],
    );
  });

  test('reports tag.syntax with its position for a broken brace', () => {
    assert.deepEqual(findTemplateTagIssues('Hi {gracz', singleBody), [
      {
        code: 'tag.syntax',
        textPosition: 3,
        message:
          'tag opened with "{" is never closed at character 3; write tags as {name} or {name:number}.',
      },
    ]);
  });

  test('reports tag.syntax for a missing or unexpected parameter', () => {
    const issues = findTemplateTagIssues('{timer} and {gracz:3}', singleBody);
    assert.deepEqual(
      issues.map(({ code, textPosition, tagName }) => [code, textPosition, tagName]),
      [
        ['tag.syntax', 0, 'timer'],
        ['tag.syntax', 12, 'gracz'],
      ],
    );
    assert.equal(
      issues[0]?.message,
      '{timer} at character 0: {timer} needs a whole-number parameter, e.g. {timer:5}.',
    );
  });

  test('reports tag.unknown with the catalog names as expected values', () => {
    assert.deepEqual(findTemplateTagIssues('Go {gracz_x}!', singleBody), [
      {
        code: 'tag.unknown',
        textPosition: 3,
        tagName: 'gracz_x',
        expected: tagCatalog.map((definition) => definition.name),
        actual: 'gracz_x',
        message: 'unknown tag {gracz_x} at character 3; use one of the catalog tags.',
      },
    ]);
  });

  test('reports tag.not-allowed-for-audience for {gracz} in an everyone task', () => {
    assert.deepEqual(findTemplateTagIssues('{gracz}!', { ...singleBody, audience: 'everyone' }), [
      {
        code: 'tag.not-allowed-for-audience',
        textPosition: 0,
        tagName: 'gracz',
        expected: ['single'],
        actual: 'everyone',
        message:
          '{gracz} at character 0: this tag cannot be used in a task for "everyone"; use a tag allowed for that audience or change "audience".',
      },
    ]);
  });

  test('reports tag.not-allowed-in-field for a timer in endText', () => {
    assert.deepEqual(
      findTemplateTagIssues('Done {timer:30}', { ...singleBody, field: 'endText' }),
      [
        {
          code: 'tag.not-allowed-in-field',
          textPosition: 5,
          tagName: 'timer',
          expected: ['body', 'alternativeBody'],
          actual: 'endText',
          message:
            '{timer:30} at character 5: this tag may not be used in "endText"; move it to body or alternativeBody or remove it.',
        },
      ],
    );
  });

  test('reports tag.sponsor-outside-sponsored-task only without sponsorship', () => {
    assert.deepEqual(findTemplateTagIssues('Sponsor: {sponsor}', singleBody), [
      {
        code: 'tag.sponsor-outside-sponsored-task',
        textPosition: 9,
        tagName: 'sponsor',
        message:
          '{sponsor} at character 9: this tag needs a sponsored task; add "sponsorship" or remove the tag.',
      },
    ]);
    assert.deepEqual(
      findTemplateTagIssues('Sponsor: {sponsor}', { ...singleBody, isSponsored: true }),
      [],
    );
  });

  test('reports timer.out-of-range with the allowed range', () => {
    assert.deepEqual(findTemplateTagIssues('{timer:301}', singleBody), [
      {
        code: 'timer.out-of-range',
        textPosition: 0,
        tagName: 'timer',
        expected: ['5', '300'],
        actual: 301,
        message: '{timer:301} at character 0: the value must be between 5 and 300 seconds.',
      },
    ]);
  });

  test('reports timer.multiple once, at the first extra timer', () => {
    assert.deepEqual(findTemplateTagIssues('{timer:5} {timer:6} {timer:7}', singleBody), [
      {
        code: 'timer.multiple',
        textPosition: 10,
        tagName: 'timer',
        expected: 1,
        actual: 3,
        message:
          '{timer:6} at character 10: {timer} may appear at most 1 time(s) in one text; keep only one.',
      },
    ]);
  });

  test('reports timer.in-ongoing-task for a timer in an ongoing task', () => {
    assert.deepEqual(findTemplateTagIssues('{timer:30}', { ...singleBody, isOngoing: true }), [
      {
        code: 'timer.in-ongoing-task',
        textPosition: 0,
        tagName: 'timer',
        message:
          '{timer:30} at character 0: an ongoing task cannot use this tag in its body; remove the tag or the "ongoing" trait.',
      },
    ]);
  });

  test('returns every issue of one text together, in text order', () => {
    const issues = findTemplateTagIssues('{gracz_x} and {timer:abc', singleBody);
    assert.deepEqual(
      issues.map(({ code, textPosition }) => [code, textPosition]),
      [
        ['tag.syntax', 14],
        ['tag.unknown', 0],
      ],
    );
  });

  test('writes English messages without a JSON-path prefix', () => {
    const issues = findTemplateTagIssues('{gracz_x} {timer:1} }', singleBody);
    assert.ok(issues.length >= 3);
    for (const issue of issues) {
      assert.doesNotMatch(issue.message, /^\//);
      assert.doesNotMatch(issue.message, /localizations/);
    }
  });

  test('never reports tag.second-random-player-without-first', () => {
    assert.deepEqual(findTemplateTagIssues('{losowy_gracz_2}, drink.', singleBody), []);
  });
});

describe('findSecondRandomPlayerIssue', () => {
  test('reports the first {losowy_gracz_2} with its text index when no text has {losowy_gracz}', () => {
    assert.deepEqual(
      findSecondRandomPlayerIssue([
        '{gracz}, wave.',
        'Swap with {losowy_gracz_2} and {losowy_gracz_2}.',
      ]),
      {
        textIndex: 1,
        issue: {
          code: 'tag.second-random-player-without-first',
          textPosition: 10,
          tagName: 'losowy_gracz',
          expected: 'losowy_gracz',
          actual: 'losowy_gracz_2',
          message:
            '{losowy_gracz_2} at character 10: {losowy_gracz_2} needs {losowy_gracz} in a text of the same localization; add {losowy_gracz} or use it instead of {losowy_gracz_2}.',
        },
      },
    );
  });

  test('accepts {losowy_gracz_2} in the end text when the body has {losowy_gracz}', () => {
    assert.equal(
      findSecondRandomPlayerIssue(['{gracz} waves to {losowy_gracz}.', 'Stop, {losowy_gracz_2}.']),
      undefined,
    );
  });

  test('returns undefined when no text uses {losowy_gracz_2}', () => {
    assert.equal(findSecondRandomPlayerIssue(['{gracz}', 'no tags']), undefined);
  });
});
