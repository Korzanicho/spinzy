import { findPublicLayerForbiddenWords } from '../../vocabulary/publicLayerForbiddenWords.ts';
import { parsedEntries, type SemanticRule } from '../validationContext.ts';

const segmenters = new Map<string, Intl.Segmenter>();

function wordsOf(text: string, language: string): string[] {
  let segmenter = segmenters.get(language);
  if (!segmenter) {
    segmenter = new Intl.Segmenter(language, { granularity: 'word' });
    segmenters.set(language, segmenter);
  }
  return Array.from(segmenter.segment(text))
    .filter((segment) => segment.isWordLike)
    .map((segment) => segment.segment.toLocaleLowerCase(language));
}

/** Pack and category names/descriptions are shown before age confirmation (FR-011). */
const forbiddenWordsInPublicLayer: SemanticRule = (context) => {
  for (const entry of [...parsedEntries(context.packs), ...parsedEntries(context.categories)]) {
    for (const [language, localization] of Object.entries(entry.parsed.localizations)) {
      const forbiddenWords = findPublicLayerForbiddenWords(language);
      if (!forbiddenWords) continue;
      for (const field of ['name', 'description'] as const) {
        const found = wordsOf(localization[field], language).find((word) =>
          forbiddenWords.has(word),
        );
        if (found === undefined) continue;
        context.report(
          'public-layer.forbidden-word',
          entry,
          ['localizations', language, field],
          `contains "${found}", which may not appear in pack or category texts shown before age confirmation; rephrase without alcohol references.`,
          { actual: found, language },
        );
      }
    }
  }
};

/** Every declared language needs a forbidden-word list; adding one is a data-only change (FR-024). */
const missingWordList: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.languages)) {
    const { code } = entry.parsed;
    if (findPublicLayerForbiddenWords(code)) continue;
    context.report(
      'public-layer.word-list-missing',
      entry,
      ['code'],
      `has no public-layer forbidden-word list, so pack and category texts in "${code}" are not checked; add a "${code}" entry to data/public-layer-forbidden-words.json.`,
      { actual: code },
    );
  }
};

export const publicLayerRules: readonly SemanticRule[] = [
  forbiddenWordsInPublicLayer,
  missingWordList,
];
