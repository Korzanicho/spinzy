import forbiddenWordsByLanguage from '../../data/public-layer-forbidden-words.json' with { type: 'json' };

const forbiddenWordSets = new Map<string, ReadonlySet<string>>(
  Object.entries(forbiddenWordsByLanguage as Record<string, readonly string[]>).map(
    ([language, words]) => [language, new Set(words)],
  ),
);

/** Lower-case forbidden words for a language, or `undefined` when the data has no list for it. */
export function findPublicLayerForbiddenWords(language: string): ReadonlySet<string> | undefined {
  return forbiddenWordSets.get(language);
}
