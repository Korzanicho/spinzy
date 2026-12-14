import { parsedEntries, type SemanticRule } from '../validationContext.ts';
import { allLocalizations } from './localizedElements.ts';

const sourceLocalizationMissing: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    const { sourceLanguage, localizations } = entry.parsed;
    if (!context.declaredLanguages.has(sourceLanguage) || sourceLanguage in localizations) continue;
    context.report(
      'task.source-localization-missing',
      entry,
      ['sourceLanguage'],
      `there is no "${sourceLanguage}" localization although it is the source language; add it or change "sourceLanguage".`,
      { expected: sourceLanguage, actual: Object.keys(localizations) },
    );
  }
};

const inconsistentProvenanceSourceLanguage: SemanticRule = (context) => {
  for (const { entry, language, localization } of allLocalizations(context)) {
    const { provenance } = localization;
    const path = ['localizations', language, 'provenance', 'sourceLanguage'];
    if (provenance.kind === 'original' && provenance.sourceLanguage !== undefined) {
      context.report(
        'provenance.inconsistent-source-language',
        entry,
        path,
        'an original text has no source language; remove "sourceLanguage" or mark the text as a translation.',
        { actual: provenance.sourceLanguage, language },
      );
    } else if (provenance.kind !== 'original' && provenance.sourceLanguage === language) {
      context.report(
        'provenance.inconsistent-source-language',
        entry,
        path,
        `a translation cannot be translated from its own language "${language}"; set the language it was translated from.`,
        { actual: provenance.sourceLanguage, language },
      );
    }
  }
};

export const localizationRules: readonly SemanticRule[] = [
  sourceLocalizationMissing,
  inconsistentProvenanceSourceLanguage,
];
