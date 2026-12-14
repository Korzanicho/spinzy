import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { SUPPORTED_SCHEMA_VERSION, checkSchemaVersion } from '../src/schemaVersion.ts';
import { validateContentSet } from '../src/validation/validateContentSet.ts';
import { MINIMAL_CONTENT_SET_PATH, readPackageJson } from './testSupport.ts';

const VALIDATOR_1_1 = { major: 1, minor: 1 } as const;

describe('checkSchemaVersion', () => {
  test('a newer minor validator accepts older minor versions of the same major', () => {
    assert.equal(checkSchemaVersion('1.0', VALIDATOR_1_1), undefined);
    assert.equal(checkSchemaVersion('1.1', VALIDATOR_1_1), undefined);
  });

  test('defaults to the supported schema version', () => {
    assert.equal(checkSchemaVersion('1.0'), undefined);
    assert.deepEqual(SUPPORTED_SCHEMA_VERSION, { major: 1, minor: 0 });
  });

  test('rejects a newer minor version', () => {
    const problem = checkSchemaVersion('1.1', { major: 1, minor: 0 });
    assert.equal(problem?.ruleCode, 'schema.unsupported-minor-version');
    assert.equal(problem.actual, '1.1');
  });

  test('rejects another major version', () => {
    for (const declared of ['2.0', '0.9']) {
      const problem = checkSchemaVersion(declared, VALIDATOR_1_1);
      assert.equal(problem?.ruleCode, 'schema.unsupported-major-version');
      assert.equal(problem.expected, '1.x');
      assert.match(problem.problem, /1\.x/);
    }
  });

  for (const declared of ['1', '1.0.0', 'v1.0', '01.0', '']) {
    test(`rejects the malformed version "${declared}"`, () => {
      const problem = checkSchemaVersion(declared);
      assert.equal(problem?.ruleCode, 'structure.invalid-value');
      assert.equal(problem.expected, 'major.minor');
    });
  }
});

describe('the version gate in validateContentSet', () => {
  for (const [declared, ruleCode] of [
    ['2.0', 'schema.unsupported-major-version'],
    ['1.1', 'schema.unsupported-minor-version'],
    ['1.0.0', 'structure.invalid-value'],
  ] as const) {
    test(`"${declared}" yields one ${ruleCode} at /schemaVersion and stops validation`, () => {
      const document = {
        ...readPackageJson<object>(MINIMAL_CONTENT_SET_PATH),
        schemaVersion: declared,
        tasks: 'broken',
      };
      const report = validateContentSet(document);
      assert.equal(report.isValid, false);
      assert.equal(report.issues.length, 1);
      assert.equal(report.issues[0]?.ruleCode, ruleCode);
      assert.equal(report.issues[0]?.fieldPath, '/schemaVersion');
    });
  }
});
