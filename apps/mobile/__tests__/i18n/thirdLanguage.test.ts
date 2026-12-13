import { createI18n } from '../../src/i18n/i18nSetup';
import { buildLanguageRegistry, type LocaleDictionary } from '../../src/i18n/supportedLanguages';
import englishDictionary from '../../src/i18n/locales/en.json';
import polishDictionary from '../../src/i18n/locales/pl.json';
import germanDictionary from './fixtures/de.json';

function registryWithThirdLanguage(thirdDictionary: LocaleDictionary) {
  return buildLanguageRegistry({
    './en.json': englishDictionary,
    './pl.json': polishDictionary,
    './de.json': thirdDictionary,
  });
}

describe('adding a third language', () => {
  it('lists the new language and translates from its dictionary without code changes', () => {
    const languages = registryWithThirdLanguage(germanDictionary);

    expect(languages.map((language) => language.nativeName)).toContain('Deutsch');
    expect(createI18n('de', languages).t('home.newGame')).toBe('Neues Spiel');
  });

  it('shows the English text when the new dictionary misses a key', () => {
    const { newGame: _omittedMessage, ...homeMessagesWithoutNewGame } =
      germanDictionary.messages.home;
    const incompleteGermanDictionary = {
      ...germanDictionary,
      messages: { ...germanDictionary.messages, home: homeMessagesWithoutNewGame },
    };

    const translate = createI18n('de', registryWithThirdLanguage(incompleteGermanDictionary)).t;

    expect(translate('home.newGame')).toBe(englishDictionary.messages.home.newGame);
    expect(translate('home.openSettings')).toBe('Einstellungen');
  });
});
