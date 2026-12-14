import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { parseTemplateTags } from '../src/templateTags/parseTemplateTags.ts';

describe('parseTemplateTags', () => {
  test('returns no tags and no problems for plain text', () => {
    assert.deepEqual(parseTemplateTags('Everyone drinks.'), {
      tags: [],
      syntaxProblems: [],
      normalizedText: 'Everyone drinks.',
    });
  });

  test('recognizes a tag without a parameter', () => {
    assert.deepEqual(parseTemplateTags('{gracz}, tell a joke.'), {
      tags: [{ name: 'gracz', textPosition: 0, sourceRange: { start: 0, end: 7 } }],
      syntaxProblems: [],
      normalizedText: '{gracz}, tell a joke.',
    });
  });

  test('recognizes a tag with an integer parameter', () => {
    assert.deepEqual(parseTemplateTags('Sing. {timer:30}'), {
      tags: [{ name: 'timer', parameter: 30, textPosition: 6, sourceRange: { start: 6, end: 16 } }],
      syntaxProblems: [],
      normalizedText: 'Sing. {timer:30}',
    });
  });

  test('keeps repeated tags in order of appearance', () => {
    const { tags } = parseTemplateTags('{gracz} and {losowy_gracz_2}, then {gracz} again');
    assert.deepEqual(
      tags.map((tag) => [tag.name, tag.textPosition]),
      [
        ['gracz', 0],
        ['losowy_gracz_2', 12],
        ['gracz', 35],
      ],
    );
  });

  test('counts positions in visible characters when emoji and diacritics precede the tag', () => {
    const text = '🎉👨‍👩‍👧 Zażółć {wszyscy}';
    const { tags, normalizedText } = parseTemplateTags(text);
    const start = normalizedText.indexOf('{');
    assert.deepEqual(tags, [
      { name: 'wszyscy', textPosition: 10, sourceRange: { start, end: start + 9 } },
    ]);
    assert.equal(normalizedText.slice(start, start + 9), '{wszyscy}');
  });

  test('gives source ranges as UTF-16 offsets in the NFC-normalized text', () => {
    const decomposed = 'Zaz\u0307o\u0301łc\u0301 {gracz} i {losowy_gracz}';
    const result = parseTemplateTags(decomposed);
    assert.equal(result.normalizedText, decomposed.normalize('NFC'));
    assert.deepEqual(
      result.tags.map(({ name, textPosition, sourceRange }) => [
        name,
        textPosition,
        result.normalizedText.slice(sourceRange.start, sourceRange.end),
      ]),
      [
        ['gracz', 7, '{gracz}'],
        ['losowy_gracz', 17, '{losowy_gracz}'],
      ],
    );
  });

  test('finds tags after emoji with combining characters and ZWJ sequences', () => {
    const result = parseTemplateTags('👍🏽 e\u0301 👨‍👩‍👧‍👦 {timer:30}');
    const [tag] = result.tags;
    assert.equal(tag?.textPosition, 6);
    assert.equal(
      result.normalizedText.slice(tag?.sourceRange.start, tag?.sourceRange.end),
      '{timer:30}',
    );
  });

  test('reports a brace followed by a combining mark as a syntax problem', () => {
    const result = parseTemplateTags('Hi {\u0301 there');
    assert.equal(result.tags.length, 0);
    assert.deepEqual(
      result.syntaxProblems.map((problem) => problem.textPosition),
      [3],
    );
  });

  for (const [label, text, position] of [
    ['an unclosed tag', 'Hi {gracz', 3],
    ['a stray closing brace', 'Hi } there', 3],
    ['an empty tag', 'Hi {} there', 3],
    ['an upper-case tag name', '{Gracz}', 0],
    ['a tag name starting with a digit', 'x {1abc}', 2],
    ['a non-numeric parameter', 'Go {timer:abc}', 3],
    ['an empty parameter', 'Go {timer:}', 3],
    ['a nested tag', '{{gracz}}', 0],
  ] as const) {
    test(`reports a syntax problem with its position for ${label}`, () => {
      const result = parseTemplateTags(text);
      assert.ok(result.syntaxProblems.length > 0);
      const [firstProblem] = result.syntaxProblems;
      assert.equal(firstProblem?.textPosition, position);
      assert.ok((firstProblem?.message.length ?? 0) > 0);
    });
  }
});
