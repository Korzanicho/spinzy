import { parsedEntries, type SemanticRule } from '../validationContext.ts';

/** Timer tag rules live in tagRules.ts (they are driven by the tag catalog); these are trait rules. */
const spinRangeOrder: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    const endCondition = entry.parsed.ongoing?.endCondition;
    if (endCondition?.kind !== 'spin-count' || endCondition.minSpins <= endCondition.maxSpins)
      continue;
    context.report(
      'ongoing.spin-range-order',
      entry,
      ['ongoing', 'endCondition'],
      `"minSpins" (${endCondition.minSpins}) is greater than "maxSpins" (${endCondition.maxSpins}); swap or correct the values.`,
      { expected: `minSpins ≤ ${endCondition.maxSpins}`, actual: endCondition.minSpins },
    );
  }
};

const endTextMatchesOngoing: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    const isOngoing = entry.parsed.ongoing !== undefined;
    for (const [language, localization] of Object.entries(entry.parsed.localizations)) {
      const path = ['localizations', language, 'endText'];
      if (isOngoing && localization.endText === undefined) {
        context.report(
          'ongoing.end-text-missing',
          entry,
          path,
          'an ongoing task needs an "endText" announcing that the effect is over; add it.',
          { language },
        );
      } else if (!isOngoing && localization.endText !== undefined) {
        context.report(
          'ongoing.end-text-unexpected',
          entry,
          path,
          '"endText" is only used by ongoing tasks; remove it or add the "ongoing" trait.',
          { language },
        );
      }
    }
  }
};

export const timerAndOngoingRules: readonly SemanticRule[] = [
  spinRangeOrder,
  endTextMatchesOngoing,
];
