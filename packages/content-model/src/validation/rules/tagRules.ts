import type { Task } from '../../contentSet/contentSetTypes.ts';
import { findParsedSecondRandomPlayerIssue } from '../../templateTags/findSecondRandomPlayerIssue.ts';
import {
  findParsedTemplateTagIssues,
  type TemplateTagIssue,
} from '../../templateTags/findTemplateTagIssues.ts';
import { taskLocalizationTemplateFields } from '../../vocabulary/closedLists.ts';
import {
  parsedEntries,
  type ParsedEntry,
  type SemanticRule,
  type ValidationContext,
} from '../validationContext.ts';
import { referenceLocalization, sameTagSet, tagSetOf, taskTexts } from './taskTexts.ts';

function reportIssue(
  context: ValidationContext,
  entry: ParsedEntry<Task>,
  path: readonly string[],
  language: string,
  issue: TemplateTagIssue,
): void {
  const { expected, actual, textPosition } = issue;
  context.report(issue.code, entry, path, issue.message, {
    ...(expected === undefined ? {} : { expected }),
    ...(actual === undefined ? {} : { actual }),
    language,
    ...(textPosition === undefined ? {} : { textPosition }),
  });
}

/** Per-text rules shared with the template engine (`findTemplateTagIssues`). */
const tagsInTexts: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    const task = entry.parsed;
    const taskContext = {
      audience: task.audience,
      isSponsored: task.sponsorship !== undefined,
      isOngoing: task.ongoing !== undefined,
    };
    for (const text of taskTexts(task)) {
      const issues = findParsedTemplateTagIssues(context.parseTags(text.text), {
        ...taskContext,
        field: text.field,
      });
      for (const issue of issues) reportIssue(context, entry, text.path, text.language, issue);
    }
  }
};

const secondRandomPlayerNeedsFirst: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    for (const [language, localization] of Object.entries(entry.parsed.localizations)) {
      const fields = taskLocalizationTemplateFields.filter(
        (field) => localization[field] !== undefined,
      );
      const located = findParsedSecondRandomPlayerIssue(
        fields.map((field) => context.parseTags(localization[field] ?? '')),
      );
      if (!located) continue;
      const path = ['localizations', language, fields[located.textIndex] ?? 'body'];
      reportIssue(context, entry, path, language, located.issue);
    }
  }
};

const tagsMatchAcrossLocalizations: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    const reference = referenceLocalization(entry.parsed);
    if (!reference) continue;
    const [referenceLanguage, referenceTexts] = reference;
    for (const [language, localization] of Object.entries(entry.parsed.localizations)) {
      if (language === referenceLanguage) continue;
      for (const field of ['body', 'endText'] as const) {
        const expectedText = referenceTexts[field];
        const actualText = localization[field];
        if (expectedText === undefined || actualText === undefined) continue;
        const expected = tagSetOf(context, expectedText);
        const actual = tagSetOf(context, actualText);
        if (sameTagSet(expected, actual)) continue;
        context.report(
          'tag.localization-mismatch',
          entry,
          ['localizations', language, field],
          `tags differ from the "${referenceLanguage}" localization (expected ${expected.join(' ') || 'no tags'}, found ${actual.join(' ') || 'no tags'}); use the same tags with the same parameters.`,
          { expected, actual, language },
        );
      }
    }
  }
};

export const tagRules: readonly SemanticRule[] = [
  tagsInTexts,
  secondRandomPlayerNeedsFirst,
  tagsMatchAcrossLocalizations,
];
