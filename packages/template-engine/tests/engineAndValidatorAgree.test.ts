import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

import {
  deriveMinimumPlayers,
  taskLocalizationTemplateFields,
  validateContentSet,
  type ContentSet,
} from '@spinzy/content-model';

import { checkTemplatePlayability, validateTaskTemplate } from '../src/index.ts';

const contentModelRoot = new URL('../../content-model/', import.meta.url);
const invalidFixturesDirectory = new URL('tests/fixtures/invalid/', contentModelRoot);

const contentSetFiles = [
  'examples/sample-content-set.json',
  'tests/fixtures/valid/tag-boundaries.content-set.json',
  ...readdirSync(invalidFixturesDirectory)
    .filter((name) => /^(tag|timer)\./u.test(name))
    .map((name) => `tests/fixtures/invalid/${name}`),
];

/** Validator-only: compares tags across localizations, which a single text cannot know. */
const validatorOnlyCodes = new Set(['tag.localization-mismatch']);

type Finding = readonly [code: string, textPosition: number | undefined];

const sortFindings = (findings: Finding[]) =>
  findings.sort((left, right) => `${left[0]}@${left[1]}`.localeCompare(`${right[0]}@${right[1]}`));

describe('engine and validator agree (SC-005, FR-016)', () => {
  for (const file of contentSetFiles) {
    test(file, () => {
      const contentSet = JSON.parse(
        readFileSync(new URL(file, contentModelRoot), 'utf8'),
      ) as ContentSet;
      const report = validateContentSet(contentSet);
      let comparedTexts = 0;

      for (const [taskIndex, task] of contentSet.tasks.entries()) {
        const localizations = Object.entries(task.localizations);
        for (const [language, localization] of localizations) {
          const fields = taskLocalizationTemplateFields.filter(
            (field) => localization[field] !== undefined,
          );
          const localizationTexts = fields.map((field) => localization[field] ?? '');
          for (const field of fields) {
            const text = localization[field] ?? '';
            const engineFindings: Finding[] = validateTaskTemplate(
              text,
              {
                audience: task.audience,
                field,
                isSponsored: task.sponsorship !== undefined,
                isOngoing: task.ongoing !== undefined,
              },
              localizationTexts,
            ).map((issue) => [issue.code, issue.textPosition]);
            const fieldPath = `/tasks/${taskIndex}/localizations/${language}/${field}`;
            const validatorFindings: Finding[] = report.issues
              .filter(
                (issue) =>
                  issue.fieldPath === fieldPath &&
                  /^(tag|timer)\./u.test(issue.ruleCode) &&
                  !validatorOnlyCodes.has(issue.ruleCode),
              )
              .map((issue) => [issue.ruleCode, issue.textPosition]);
            assert.deepEqual(
              sortFindings(engineFindings),
              sortFindings(validatorFindings),
              fieldPath,
            );
            comparedTexts += 1;
          }
        }

        const playability = checkTemplatePlayability({
          localizations: localizations.map(([, localization]) =>
            taskLocalizationTemplateFields.flatMap((field) => localization[field] ?? []),
          ),
          playerCount: 20,
        });
        assert.equal(playability.minimumPlayers, deriveMinimumPlayers(task), task.id);
      }
      assert.ok(comparedTexts > 0);
    });
  }

  test('the invalid fixtures exercise every shared rule code', () => {
    const codes = new Set<string>();
    for (const file of contentSetFiles) {
      const contentSet = JSON.parse(
        readFileSync(new URL(file, contentModelRoot), 'utf8'),
      ) as unknown;
      for (const issue of validateContentSet(contentSet).issues) codes.add(issue.ruleCode);
    }
    for (const code of [
      'tag.syntax',
      'tag.unknown',
      'tag.not-allowed-for-audience',
      'tag.not-allowed-in-field',
      'tag.sponsor-outside-sponsored-task',
      'timer.out-of-range',
      'timer.multiple',
      'timer.in-ongoing-task',
      'tag.second-random-player-without-first',
    ]) {
      assert.ok(codes.has(code), code);
    }
  });
});
