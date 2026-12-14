import tagLanguageData from '../../data/tag-language-data.json' with { type: 'json' };
import type { TagLanguageData } from '../resolution/templateResolutionTypes.ts';

const entries: Readonly<Record<string, Omit<TagLanguageData, 'languageCode'>>> = tagLanguageData;

/** Language words for `{wszyscy}` and `{timer:N}`; `undefined` when the language has no data. */
export function findTagLanguageData(languageCode: string): TagLanguageData | undefined {
  if (!Object.hasOwn(entries, languageCode)) return undefined;
  return { languageCode, ...entries[languageCode] } as TagLanguageData;
}
