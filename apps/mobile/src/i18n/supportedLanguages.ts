export const FALLBACK_LANGUAGE_CODE = 'en';

const LANGUAGE_CODE_PATTERN = /^[a-z]{2,3}(-[A-Z]{2})?$/;
const DICTIONARY_FILE_NAME_PATTERN = /([^/]+)\.json$/;

export type MessageTree = { [messageKey: string]: string | MessageTree };

export type LocaleDictionary = {
  nativeName: string;
  messages: MessageTree;
};

export type SupportedLanguage = LocaleDictionary & { languageCode: string };

function languageCodeFromDictionaryPath(dictionaryPath: string): string {
  const languageCode = DICTIONARY_FILE_NAME_PATTERN.exec(dictionaryPath)?.[1];
  if (languageCode === undefined || !LANGUAGE_CODE_PATTERN.test(languageCode)) {
    throw new Error(
      `Locale dictionary "${dictionaryPath}" must be named after a language code (e.g. "pl.json", "pt-BR.json").`,
    );
  }
  return languageCode;
}

export function buildLanguageRegistry(
  dictionaryModules: Record<string, LocaleDictionary>,
): SupportedLanguage[] {
  const languagesByCode = new Map<string, SupportedLanguage>();
  for (const [dictionaryPath, dictionary] of Object.entries(dictionaryModules)) {
    const languageCode = languageCodeFromDictionaryPath(dictionaryPath);
    if (languagesByCode.has(languageCode)) {
      throw new Error(`Duplicate locale dictionary for language code "${languageCode}".`);
    }
    languagesByCode.set(languageCode, {
      languageCode,
      nativeName: dictionary.nativeName,
      messages: dictionary.messages,
    });
  }
  return [...languagesByCode.values()].sort((first, second) =>
    first.nativeName.localeCompare(second.nativeName),
  );
}

function loadShippedDictionaries(): Record<string, LocaleDictionary> {
  const dictionaryContext = require.context('./locales', false, /\.json$/);
  return Object.fromEntries(
    dictionaryContext
      .keys()
      .map((dictionaryPath) => [
        dictionaryPath,
        dictionaryContext(dictionaryPath) as LocaleDictionary,
      ]),
  );
}

export const supportedLanguages = buildLanguageRegistry(loadShippedDictionaries());

export const supportedLanguageCodes = supportedLanguages.map((language) => language.languageCode);
