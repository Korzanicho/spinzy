import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { parseTemplateTags } from '../src/templateTags/parseTemplateTags.ts';

describe('parseTemplateTags', () => {
  test('returns no tags and no problems for plain text', () => {
    assert.deepEqual(parseTemplateTags('Everyone drinks.'), { tags: [], syntaxProblems: [] });
  });

  test('recognizes a tag without a parameter', () => {
    assert.deepEqual(parseTemplateTags('{gracz}, tell a joke.'), {
      tags: [{ name: 'gracz', textPosition: 0 }],
      syntaxProblems: [],
    });
  });

  test('recognizes a tag with an integer parameter', () => {
    assert.deepEqual(parseTemplateTags('Sing. {timer:30}'), {
      tags: [{ name: 'timer', parameter: 30, textPosition: 6 }],
      syntaxProblems: [],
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
    const { tags } = parseTemplateTags('🎉👨‍👩‍👧 Zażółć {wszyscy}');
    assert.deepEqual(tags, [{ name: 'wszyscy', textPosition: 10 }]);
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
