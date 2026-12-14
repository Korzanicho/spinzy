import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { validationRuleCodes } from '../src/validation/validationRuleCodes.ts';
import {
  INVALID_FIXTURES_DIRECTORY,
  packageRoot,
  readInvalidFixtureManifest,
} from './testSupport.ts';
import { validatePackageFile } from './validationTestSupport.ts';

const FIXTURE_SUFFIX = '.content-set.json';
const manifest = readInvalidFixtureManifest();
const sorted = (values: Iterable<string>) => [...values].sort();

test('every rule code has exactly one manifest entry and one fixture file', () => {
  const ruleCodes = sorted(validationRuleCodes.map((rule) => rule.code));
  const manifestCodes = sorted(manifest.map((entry) => entry.ruleCode));
  const fixtureCodes = sorted(
    readdirSync(join(packageRoot, INVALID_FIXTURES_DIRECTORY))
      .filter((file) => file.endsWith(FIXTURE_SUFFIX))
      .map((file) => file.slice(0, -FIXTURE_SUFFIX.length)),
  );
  assert.deepEqual(manifestCodes, ruleCodes);
  assert.deepEqual(fixtureCodes, ruleCodes);
  for (const entry of manifest) assert.equal(entry.fixture, `${entry.ruleCode}${FIXTURE_SUFFIX}`);
});

test('manifest severities and modes match the rule catalog', () => {
  for (const rule of validationRuleCodes) {
    const entry = manifest.find((candidate) => candidate.ruleCode === rule.code);
    assert.equal(entry?.severity, rule.severity, rule.code);
    assert.equal(entry?.mode, rule.releaseOnly ? 'release' : 'authoring', rule.code);
  }
});

for (const entry of manifest) {
  test(`valid side of ${entry.ruleCode}: ${entry.validFixture} has no such issue`, () => {
    const report = validatePackageFile(entry.validFixture, entry.mode);
    assert.deepEqual(
      report.issues.filter((issue) => issue.ruleCode === entry.ruleCode),
      [],
    );
  });
}
