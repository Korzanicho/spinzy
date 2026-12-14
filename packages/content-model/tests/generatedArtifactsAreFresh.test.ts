import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildContentArtifacts } from '../scripts/generateContentArtifacts.ts';
import { readPackageFile } from './testSupport.ts';

const REGENERATE_HINT = 'Run: npm run generate --workspace @spinzy/content-model';

test('generated artifacts are committed and up to date', () => {
  const artifacts = buildContentArtifacts();
  assert.ok(artifacts.size > 0);
  for (const [relativePath, expectedContent] of artifacts) {
    let committedContent: string | undefined;
    try {
      committedContent = readPackageFile(relativePath);
    } catch {
      committedContent = undefined;
    }
    assert.ok(
      committedContent === expectedContent,
      `${relativePath} is missing or stale. ${REGENERATE_HINT}`,
    );
  }
});

test('generates the JSON Schema, the vocabulary file and both authoring guides', () => {
  const paths = [...buildContentArtifacts().keys()];
  assert.ok(paths.includes('schema/content-set.v1.schema.json'));
  assert.ok(paths.includes('schema/content-vocabulary.v1.json'));
  assert.ok(paths.includes('docs/authoring-guide.en.md'));
  assert.ok(paths.includes('docs/authoring-guide.pl.md'));
});
