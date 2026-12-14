import { parsedEntries, type SemanticRule } from '../validationContext.ts';
import { sameTagSet, tagSetOf } from './taskTexts.ts';

const alternativeBodies: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    for (const [language, localization] of Object.entries(entry.parsed.localizations)) {
      const { alternativeBody } = localization;
      if (alternativeBody === undefined) continue;
      const path = ['localizations', language, 'alternativeBody'];
      if (!entry.parsed.referencesDrinking) {
        context.report(
          'alternative.without-drinking-flag',
          entry,
          path,
          'an alternative penalty is only shown for tasks that reference drinking; set "referencesDrinking" to true or remove "alternativeBody".',
          { language },
        );
      }
      const expected = tagSetOf(context, localization.body);
      const actual = tagSetOf(context, alternativeBody);
      if (sameTagSet(expected, actual)) continue;
      context.report(
        'alternative.tag-mismatch',
        entry,
        path,
        `tags differ from "body" (expected ${expected.join(' ') || 'no tags'}, found ${actual.join(' ') || 'no tags'}); use the same tags in both texts.`,
        { expected, actual, language },
      );
    }
  }
};

export const alternativeRules: readonly SemanticRule[] = [alternativeBodies];
