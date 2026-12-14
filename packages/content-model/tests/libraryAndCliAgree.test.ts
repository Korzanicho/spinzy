import assert from 'node:assert/strict';
import { test } from 'node:test';

import { runCli } from './cliTestSupport.ts';
import { INVALID_FIXTURES_DIRECTORY, SAMPLE_CONTENT_SET_PATH } from './testSupport.ts';
import { validatePackageFile } from './validationTestSupport.ts';

const cases = [
  [SAMPLE_CONTENT_SET_PATH, 'authoring'],
  [SAMPLE_CONTENT_SET_PATH, 'release'],
  [
    `${INVALID_FIXTURES_DIRECTORY}/release.published-references-unpublished.content-set.json`,
    'release',
  ],
] as const;

for (const [path, mode] of cases) {
  test(`CLI JSON equals the library report for ${path} (${mode})`, () => {
    const result = runCli(path, '--mode', mode, '--format', 'json');
    assert.equal(result.stdout, `${JSON.stringify(validatePackageFile(path, mode), null, 2)}\n`);
  });
}
