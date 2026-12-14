import {
  FALLBACK_LANGUAGE_CODE,
  buildLanguageRegistry,
  supportedLanguageCodes,
  supportedLanguages,
} from '../../src/i18n/supportedLanguages';

const sampleMessages = { app: { name: 'Spinzy' } };

describe('buildLanguageRegistry', () => {
  it('derives the language code from the dictionary file name', () => {
    const registry = buildLanguageRegistry({
      './pl.json': { nativeName: 'Polski', messages: sampleMessages },
      './pt-BR.json': { nativeName: 'Português', messages: sampleMessages },
    });
    expect(registry.map((language) => language.languageCode).sort()).toEqual(['pl', 'pt-BR']);
  });

  it('carries the native name and messages of each dictionary', () => {
    const [language] = buildLanguageRegistry({
      './pl.json': { nativeName: 'Polski', messages: sampleMessages },
    });
    expect(language).toEqual({
      languageCode: 'pl',
      nativeName: 'Polski',
      messages: sampleMessages,
    });
  });

  it('sorts languages by native name', () => {
    const registry = buildLanguageRegistry({
      './pl.json': { nativeName: 'Polski', messages: sampleMessages },
      './de.json': { nativeName: 'Deutsch', messages: sampleMessages },
      './en.json': { nativeName: 'English', messages: sampleMessages },
    });
    expect(registry.map((language) => language.nativeName)).toEqual([
      'Deutsch',
      'English',
      'Polski',
    ]);
  });

  it('rejects a dictionary whose file name is not a language code', () => {
    expect(() =>
      buildLanguageRegistry({
        './english.json': { nativeName: 'English', messages: sampleMessages },
      }),
    ).toThrow(/english\.json.*language code/);
  });

  it('rejects two dictionaries with the same language code', () => {
    expect(() =>
      buildLanguageRegistry({
        './pl.json': { nativeName: 'Polski', messages: sampleMessages },
        './nested/pl.json': { nativeName: 'Polski', messages: sampleMessages },
      }),
    ).toThrow(/duplicate.*"pl"/i);
  });
});

describe('supportedLanguages', () => {
  it('contains every dictionary shipped with the app, including the fallback language', () => {
    expect(supportedLanguageCodes).toEqual(expect.arrayContaining(['en', 'pl']));
    expect(supportedLanguageCodes).toContain(FALLBACK_LANGUAGE_CODE);
    expect(supportedLanguages.find((language) => language.languageCode === 'pl')?.nativeName).toBe(
      'Polski',
    );
    expect(supportedLanguages.find((language) => language.languageCode === 'en')?.nativeName).toBe(
      'English',
    );
  });
});
