import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const packageRoot = join(import.meta.dirname, '..');

export function readPackageFile(relativePath: string): string {
  return readFileSync(join(packageRoot, relativePath), 'utf8');
}

export function readPackageJson<T = unknown>(relativePath: string): T {
  return JSON.parse(readPackageFile(relativePath)) as T;
}

export const SAMPLE_CONTENT_SET_PATH = 'examples/sample-content-set.json';
export const MINIMAL_CONTENT_SET_PATH = 'tests/fixtures/valid/minimal.content-set.json';

export const INVALID_FIXTURES_DIRECTORY = 'tests/fixtures/invalid';
export const CLI_ENTRY_PATH = 'src/cli/validateContentSetCommand.ts';

export interface InvalidFixtureEntry {
  readonly fixture: string;
  readonly ruleCode: string;
  readonly severity: 'error' | 'warning';
  readonly fieldPath: string;
  readonly mode: 'authoring' | 'release';
  readonly validFixture: string;
}

export function readInvalidFixtureManifest(): readonly InvalidFixtureEntry[] {
  return readPackageJson<{ fixtures: InvalidFixtureEntry[] }>(
    `${INVALID_FIXTURES_DIRECTORY}/manifest.json`,
  ).fixtures;
}
