import type { Provenance } from '../../contentSet/contentSetTypes.ts';
import {
  parsedEntries,
  quoteList,
  type CatalogElementType,
  type ElementEntry,
  type SemanticRule,
  type ValidationContext,
} from '../validationContext.ts';

const RETIRED = 'retired';

function reportDuplicateIdentifiers(
  context: ValidationContext,
  entries: readonly ElementEntry<unknown>[],
  elementType: Exclude<CatalogElementType, 'language'>,
): void {
  for (const entry of entries) {
    if (entry.id === undefined) continue;
    const [first] = context.entriesWithId(elementType, entry.id);
    if (!first || first === entry) continue;
    const retiredNote =
      first.status === RETIRED ? ' (retired — IDs of retired elements are never reused)' : '';
    context.report(
      'identifier.duplicate',
      entry,
      ['id'],
      `ID "${entry.id}" is already used by the ${elementType} at ${first.pointer}${retiredNote}; choose a new, unique ID.`,
      { actual: entry.id },
    );
  }
}

const duplicateIdentifiers: SemanticRule = (context) => {
  reportDuplicateIdentifiers(context, context.packs, 'pack');
  reportDuplicateIdentifiers(context, context.categories, 'category');
  reportDuplicateIdentifiers(context, context.tasks, 'task');
};

const duplicateLanguages: SemanticRule = (context) => {
  const firstByCode = new Map<string, ElementEntry<unknown>>();
  for (const entry of context.languages) {
    if (entry.id === undefined) continue;
    const first = firstByCode.get(entry.id);
    if (!first) {
      firstByCode.set(entry.id, entry);
      continue;
    }
    context.report(
      'language.duplicate',
      entry,
      ['code'],
      `language "${entry.id}" is already declared at ${first.pointer}; remove the duplicate declaration.`,
      { actual: entry.id },
    );
  }
};

function reportMissingParents(
  context: ValidationContext,
  entries: readonly ElementEntry<unknown>[],
  parentType: 'pack' | 'category',
): void {
  const field = parentType === 'pack' ? 'packId' : 'categoryId';
  for (const entry of entries) {
    if (entry.parentId === undefined) continue;
    if (context.entriesWithId(parentType, entry.parentId).length > 0) continue;
    context.report(
      parentType === 'pack' ? 'reference.missing-pack' : 'reference.missing-category',
      entry,
      [field],
      `${parentType} "${entry.parentId}" does not exist; use the ID of an existing ${parentType} or add it.`,
      { actual: entry.parentId },
    );
  }
}

const missingReferences: SemanticRule = (context) => {
  reportMissingParents(context, context.categories, 'pack');
  reportMissingParents(context, context.tasks, 'category');
};

interface LocalizedElement {
  readonly localizations: Readonly<Record<string, { readonly provenance: Provenance }>>;
}

function reportUndeclaredLanguage(
  context: ValidationContext,
  entry: ElementEntry<unknown>,
  path: readonly string[],
  language: string,
  localization?: string,
): void {
  if (context.declaredLanguages.has(language)) return;
  context.report(
    'reference.undeclared-language',
    entry,
    path,
    `language "${language}" is not declared in "languages" (declared: ${quoteList(context.declaredLanguages)}); declare it or fix the code.`,
    {
      expected: [...context.declaredLanguages],
      actual: language,
      ...(localization === undefined ? {} : { language: localization }),
    },
  );
}

const undeclaredLanguages: SemanticRule = (context) => {
  const elements: ElementEntry<LocalizedElement>[] = [
    ...parsedEntries(context.packs),
    ...parsedEntries(context.categories),
    ...parsedEntries(context.tasks),
  ];
  for (const entry of elements) {
    for (const [language, localization] of Object.entries(entry.parsed?.localizations ?? {})) {
      reportUndeclaredLanguage(context, entry, ['localizations', language], language, language);
      const sourceLanguage = localization.provenance.sourceLanguage;
      if (sourceLanguage !== undefined) {
        reportUndeclaredLanguage(
          context,
          entry,
          ['localizations', language, 'provenance', 'sourceLanguage'],
          sourceLanguage,
          language,
        );
      }
    }
  }
  for (const entry of parsedEntries(context.tasks)) {
    reportUndeclaredLanguage(context, entry, ['sourceLanguage'], entry.parsed.sourceLanguage);
  }
};

export const identifierAndReferenceRules: readonly SemanticRule[] = [
  duplicateIdentifiers,
  duplicateLanguages,
  missingReferences,
  undeclaredLanguages,
];
