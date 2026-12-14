import { resolveDeviceLanguage } from '../../src/i18n/resolveDeviceLanguage';

function deviceLocales(...languageCodes: string[]) {
  return languageCodes.map((languageCode) => ({ languageCode }));
}

describe('resolveDeviceLanguage', () => {
  it('uses the device language when a dictionary exists for it', () => {
    expect(resolveDeviceLanguage(deviceLocales('pl'))).toBe('pl');
  });

  it('falls back to English when no device language is supported', () => {
    expect(resolveDeviceLanguage(deviceLocales('xx'))).toBe('en');
  });

  it('picks the first supported language in the device preference order', () => {
    expect(resolveDeviceLanguage(deviceLocales('xx', 'pl', 'en'))).toBe('pl');
  });

  it('falls back to English when the device reports no languages', () => {
    expect(resolveDeviceLanguage([])).toBe('en');
  });

  it('matches regional variants by their language code', () => {
    expect(resolveDeviceLanguage([{ languageCode: 'pl', languageTag: 'pl-PL' }])).toBe('pl');
  });

  it('prefers a regional dictionary that matches the full language tag', () => {
    expect(
      resolveDeviceLanguage([{ languageCode: 'pt', languageTag: 'pt-BR' }], ['en', 'pt-BR']),
    ).toBe('pt-BR');
  });

  it('ignores locales without a language code', () => {
    expect(resolveDeviceLanguage([{ languageCode: null }, { languageCode: 'pl' }])).toBe('pl');
  });
});
