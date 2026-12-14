import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';

import * as templateTags from '@spinzy/content-model/template-tags';

import { packageRoot, readPackageJson } from './testSupport.ts';

const SUBPATH_ENTRY = 'src/templateTags/index.ts';
const RUNTIME_IMPORT_PATTERN =
  /^(?:import|export)\s+(?!type\b)(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/gm;

const expectedRuntimeExports = [
  'tagCatalog',
  'findTagDefinition',
  'parseTemplateTags',
  'findTemplateTagIssues',
  'findSecondRandomPlayerIssue',
  'countDistinctPlayerTags',
  'GAME_MINIMUM_PLAYERS',
  'contentLimits',
  'taskAudiences',
  'LANGUAGE_CODE_PATTERN',
];

function collectRuntimeSpecifiers(entryPath: string): Set<string> {
  const visited = new Set<string>();
  const bareSpecifiers = new Set<string>();
  const pending = [join(packageRoot, entryPath)];
  while (pending.length > 0) {
    const filePath = pending.pop()!;
    if (visited.has(filePath)) continue;
    visited.add(filePath);
    const source = readFileSync(filePath, 'utf8');
    for (const [, specifier] of source.matchAll(RUNTIME_IMPORT_PATTERN)) {
      if (specifier!.startsWith('.')) {
        if (specifier!.endsWith('.ts')) pending.push(join(dirname(filePath), specifier!));
      } else {
        bareSpecifiers.add(specifier!);
      }
    }
  }
  return bareSpecifiers;
}

describe('@spinzy/content-model/template-tags', () => {
  test('is declared as a package subpath export', () => {
    const manifest = readPackageJson<{ exports: Record<string, string> }>('package.json');
    assert.equal(manifest.exports['./template-tags'], `./${SUBPATH_ENTRY}`);
  });

  test('exposes every runtime name of the contract', () => {
    for (const name of expectedRuntimeExports) {
      assert.ok(name in templateTags, `${name} is not exported`);
    }
  });

  test('never reaches zod in its static module graph', () => {
    const specifiers = collectRuntimeSpecifiers(SUBPATH_ENTRY);
    assert.ok(
      ![...specifiers].some((specifier) => specifier === 'zod' || specifier.startsWith('zod/')),
      `zod reached through: ${[...specifiers].join(', ')}`,
    );
  });

  test('detects zod when the root entry is walked (the check is not vacuous)', () => {
    assert.ok(collectRuntimeSpecifiers('src/index.ts').has('zod'));
  });
});
