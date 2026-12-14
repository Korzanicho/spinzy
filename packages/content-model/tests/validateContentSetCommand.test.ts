import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { runCli } from './cliTestSupport.ts';
import { INVALID_FIXTURES_DIRECTORY, SAMPLE_CONTENT_SET_PATH } from './testSupport.ts';

const ANSI_ESCAPE = '\u001b[';
const invalidFixture = (ruleCode: string) =>
  `${INVALID_FIXTURES_DIRECTORY}/${ruleCode}.content-set.json`;

describe('spinzy-content CLI', () => {
  test('a valid set exits 0 with a text report', () => {
    const result = runCli(SAMPLE_CONTENT_SET_PATH);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^Content set: VALID \(schema 1\.0, mode authoring\)/);
    assert.equal(result.stderr, '');
    assert.ok(!result.stdout.includes(ANSI_ESCAPE));
  });

  test('accepts the leading "validate" subcommand and --mode release', () => {
    const result = runCli('validate', SAMPLE_CONTENT_SET_PATH, '--mode', 'release');
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /mode release/);
  });

  test('validation errors exit 1 with the report on stdout', () => {
    const result = runCli(invalidFixture('tag.unknown'));
    assert.equal(result.status, 1);
    assert.match(result.stdout, /ERROR {3}tag\.unknown/);
    assert.equal(result.stderr, '');
  });

  test('unreadable JSON is a validation result with a structured report', () => {
    const result = runCli(invalidFixture('document.unreadable'), '--format', 'json');
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout);
    assert.equal(report.issues[0].ruleCode, 'document.unreadable');
    assert.match(report.issues[0].message, /line \d+, column \d+/);
  });

  test('--format json prints exactly one JSON document', () => {
    const result = runCli(SAMPLE_CONTENT_SET_PATH, '--format', 'json');
    assert.equal(result.status, 0);
    assert.ok(result.stdout.trimStart().startsWith('{'));
    assert.equal(JSON.parse(result.stdout).isValid, true);
  });

  test('a missing file exits 2 with a one-line error on stderr', () => {
    const result = runCli('does-not-exist.json');
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr.trim().split('\n').length, 1);
    assert.match(result.stderr, /does-not-exist\.json/);
  });

  for (const args of [
    [],
    ['--verbose', SAMPLE_CONTENT_SET_PATH],
    [SAMPLE_CONTENT_SET_PATH, '--mode', 'strict'],
    [SAMPLE_CONTENT_SET_PATH, '--format', 'xml'],
    ['a.json', 'b.json'],
  ]) {
    test(`usage error for: ${JSON.stringify(args)}`, () => {
      const result = runCli(...args);
      assert.equal(result.status, 2);
      assert.equal(result.stdout, '');
      assert.match(result.stderr, /Usage: spinzy-content/);
    });
  }
});
