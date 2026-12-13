import i18next, { type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import {
  FALLBACK_LANGUAGE_CODE,
  supportedLanguages,
  type SupportedLanguage,
} from './supportedLanguages';

function toI18nextResources(languages: readonly SupportedLanguage[]) {
  return Object.fromEntries(
    languages.map((language) => [language.languageCode, { translation: language.messages }]),
  );
}

function warnAboutMissingMessageInDevelopment(messageKey: string): string {
  if (__DEV__) console.warn(`Missing UI text for key "${messageKey}" in every dictionary`);
  return messageKey;
}

export function createI18n(
  initialLanguageCode: string,
  languages: readonly SupportedLanguage[] = supportedLanguages,
): i18n {
  const i18nInstance = i18next.createInstance();
  void i18nInstance.use(initReactI18next).init({
    resources: toI18nextResources(languages),
    lng: initialLanguageCode,
    fallbackLng: FALLBACK_LANGUAGE_CODE,
    initAsync: false,
    saveMissing: false,
    returnNull: false,
    returnEmptyString: false,
    interpolation: { escapeValue: false },
    parseMissingKeyHandler: warnAboutMissingMessageInDevelopment,
  });
  return i18nInstance;
}
