import { findAvailableLanguages } from '../../tasks/describeTask.ts';
import { parsedEntries, type SemanticRule, type ValidationContext } from '../validationContext.ts';

function parsedParent<Parsed>(
  context: ValidationContext,
  type: 'pack' | 'category',
  id: string | undefined,
) {
  if (id === undefined) return undefined;
  return context.entriesWithId(type, id).find((entry) => entry.parsed !== undefined)?.parsed as
    Parsed | undefined;
}

/** A task localization is unusable when its category or pack lacks that language (FR-023). */
const missingParentLocalization: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    if (entry.parsed.status === 'retired') continue;
    const category = parsedParent<{
      packId: string;
      localizations: Readonly<Record<string, unknown>>;
    }>(context, 'category', entry.parsed.categoryId);
    const pack =
      category &&
      parsedParent<{ localizations: Readonly<Record<string, unknown>> }>(
        context,
        'pack',
        category.packId,
      );
    if (!category || !pack) continue;
    const available = new Set(findAvailableLanguages(entry.parsed, category, pack));
    for (const language of Object.keys(entry.parsed.localizations)) {
      if (available.has(language)) continue;
      const parent =
        language in category.localizations
          ? `pack "${category.packId}"`
          : `category "${entry.parsed.categoryId}"`;
      context.report(
        'availability.missing-parent-localization',
        entry,
        ['localizations', language],
        `its ${parent} has no "${language}" localization, so the task is not offered in that language; localize the ${parent.split(' ')[0]} too.`,
        { language },
      );
    }
  }
};

export const availabilityRules: readonly SemanticRule[] = [missingParentLocalization];
