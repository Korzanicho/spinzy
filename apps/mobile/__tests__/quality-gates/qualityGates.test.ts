import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { findLocaleDictionaryProblems } from '../support/localeCompleteness';
import { readLocaleDictionaries } from '../support/readLocaleDictionaries';

const REPOSITORY_ROOT = path.resolve(__dirname, '../../../..');
const FIXTURES_DIRECTORY = path.join(__dirname, 'fixtures');

type LintMessage = { ruleId: string | null; message: string };

// Fixtures are linted as if they lived in app/, where the production rules apply.
function lintFixtureAsScreen(fixtureFileName: string): LintMessage[] {
  const eslintResult = spawnSync(
    path.join(REPOSITORY_ROOT, 'node_modules/.bin/eslint'),
    ['--format', 'json', '--stdin', '--stdin-filename', `apps/mobile/app/${fixtureFileName}`],
    {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
      input: fs.readFileSync(path.join(FIXTURES_DIRECTORY, fixtureFileName), 'utf8'),
    },
  );
  const [fileReport] = JSON.parse(eslintResult.stdout) as [{ messages: LintMessage[] }];
  return fileReport.messages;
}

describe('Quality gates', () => {
  it('rejects hardcoded user-facing text', () => {
    const hardcodedTextMessages = lintFixtureAsScreen('HardcodedText.fixture.tsx').filter(
      (lintMessage) => lintMessage.ruleId === 'i18next/no-literal-string',
    );
    expect(hardcodedTextMessages.map((lintMessage) => lintMessage.message)).toEqual([
      expect.stringContaining('Hardcoded title'),
      expect.stringContaining('Hardcoded screen reader label'),
      expect.stringContaining('Hardcoded announcement'),
      expect.stringContaining('Hardcoded visible text'),
    ]);
  });

  it('accepts technical strings that are never shown to the user', () => {
    expect(lintFixtureAsScreen('NonUiStrings.fixture.tsx')).toEqual([]);
  });

  it('rejects network calls', () => {
    expect(lintFixtureAsScreen('NetworkCall.fixture.tsx')).toContainEqual(
      expect.objectContaining({
        ruleId: 'no-restricted-globals',
        message: expect.stringContaining('works fully offline'),
      }),
    );
  });

  it('rejects a translation with a missing key', () => {
    const fixtureDictionaries = readLocaleDictionaries(path.join(FIXTURES_DIRECTORY, 'locales'));
    expect(findLocaleDictionaryProblems(fixtureDictionaries)).toEqual([
      'missing key "home.openSettings" in "pl"',
    ]);
  });
});
