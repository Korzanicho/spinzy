import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { INVALID_FIXTURES_DIRECTORY, readInvalidFixtureManifest } from './testSupport.ts';
import { validatePackageFile } from './validationTestSupport.ts';

describe('invalid fixtures', () => {
  for (const entry of readInvalidFixtureManifest()) {
    test(`${entry.fixture} reports exactly ${entry.ruleCode}`, () => {
      const report = validatePackageFile(
        `${INVALID_FIXTURES_DIRECTORY}/${entry.fixture}`,
        entry.mode,
      );
      assert.equal(report.issues.length, 1, JSON.stringify(report.issues, null, 2));
      const [issue] = report.issues;
      assert.ok(issue);
      assert.equal(issue.ruleCode, entry.ruleCode);
      assert.equal(issue.severity, entry.severity);
      assert.equal(issue.fieldPath, entry.fieldPath);
      assert.ok(issue.message.trim().length > 0);
      if (issue.elementId !== undefined) assert.ok(issue.message.includes(issue.elementId));
      if (issue.fieldPath !== '') assert.ok(issue.message.includes(issue.fieldPath));
    });
  }
});
