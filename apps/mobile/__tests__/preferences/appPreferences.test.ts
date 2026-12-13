import { DEFAULT_PREFERENCES, parseStoredPreferences } from '../../src/preferences/appPreferences';

const SUPPORTED_LANGUAGE_CODES = ['en', 'pl'];

function parse(storedValue: unknown) {
  return parseStoredPreferences(JSON.stringify(storedValue), SUPPORTED_LANGUAGE_CODES);
}

describe('parseStoredPreferences', () => {
  it('returns defaults (follow device language, dark theme) when nothing is stored', () => {
    expect(parseStoredPreferences(undefined, SUPPORTED_LANGUAGE_CODES)).toEqual({
      schemaVersion: 1,
      languageCode: null,
      themeName: 'dark',
    });
    expect(DEFAULT_PREFERENCES).toEqual({
      schemaVersion: 1,
      languageCode: null,
      themeName: 'dark',
    });
  });

  it('returns stored valid preferences unchanged', () => {
    const storedPreferences = { schemaVersion: 1, languageCode: 'pl', themeName: 'light' };
    expect(parse(storedPreferences)).toEqual(storedPreferences);
  });

  it.each([['not json'], ['[]'], ['"text"'], ['null'], ['42']])(
    'returns defaults for a stored value that is not a preferences object: %s',
    (rawValue) => {
      expect(parseStoredPreferences(rawValue, SUPPORTED_LANGUAGE_CODES)).toEqual(
        DEFAULT_PREFERENCES,
      );
    },
  );

  it.each([[2], [0], ['1'], [undefined]])(
    'ignores the whole record when schemaVersion is %p',
    (schemaVersion) => {
      expect(parse({ schemaVersion, languageCode: 'pl', themeName: 'light' })).toEqual(
        DEFAULT_PREFERENCES,
      );
    },
  );

  it.each([['xx'], [''], [42], ['PL']])(
    'treats unsupported languageCode %p as "follow device"',
    (languageCode) => {
      expect(parse({ schemaVersion: 1, languageCode, themeName: 'light' }).languageCode).toBeNull();
    },
  );

  it('keeps an explicit null languageCode', () => {
    expect(
      parse({ schemaVersion: 1, languageCode: null, themeName: 'light' }).languageCode,
    ).toBeNull();
  });

  it.each([['blue'], [''], [null], [1]])(
    'falls back to the dark theme for unsupported themeName %p',
    (themeName) => {
      expect(parse({ schemaVersion: 1, languageCode: 'pl', themeName }).themeName).toBe('dark');
    },
  );

  it('does not reset a valid field when the other one is corrupted', () => {
    expect(parse({ schemaVersion: 1, languageCode: 'xx', themeName: 'light' })).toEqual({
      schemaVersion: 1,
      languageCode: null,
      themeName: 'light',
    });
    expect(parse({ schemaVersion: 1, languageCode: 'pl', themeName: 'neon' })).toEqual({
      schemaVersion: 1,
      languageCode: 'pl',
      themeName: 'dark',
    });
  });
});
