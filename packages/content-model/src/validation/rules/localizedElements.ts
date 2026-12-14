import type { Category, Pack, Provenance, Task } from '../../contentSet/contentSetTypes.ts';
import { parsedEntries, type ParsedEntry, type ValidationContext } from '../validationContext.ts';

export interface LocalizationVisit<Localization> {
  readonly entry: ParsedEntry<unknown>;
  readonly language: string;
  readonly localization: Localization;
}

/** Every localization of every structurally valid pack, category and task. */
export function* allLocalizations(
  context: ValidationContext,
): Generator<LocalizationVisit<{ readonly provenance: Provenance }>> {
  const entries: ParsedEntry<Pack | Category | Task>[] = [
    ...parsedEntries(context.packs),
    ...parsedEntries(context.categories),
    ...parsedEntries(context.tasks),
  ];
  for (const entry of entries) {
    for (const [language, localization] of Object.entries(entry.parsed.localizations)) {
      yield { entry, language, localization };
    }
  }
}
