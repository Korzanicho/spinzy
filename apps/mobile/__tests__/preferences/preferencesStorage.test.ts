import { DEFAULT_PREFERENCES } from '../../src/preferences/appPreferences';
import {
  PREFERENCES_STORAGE_KEY,
  clearAllUserData,
  readPreferences,
  writePreferences,
} from '../../src/preferences/preferencesStorage';
import { inMemoryStorage } from '../support/inMemoryStorage';

const SUPPORTED_LANGUAGE_CODES = ['en', 'pl'];

describe('preferencesStorage', () => {
  it('stores preferences under the spinzy.preferences key', () => {
    expect(PREFERENCES_STORAGE_KEY).toBe('spinzy.preferences');
  });

  it('reads defaults when nothing is stored', () => {
    expect(readPreferences(SUPPORTED_LANGUAGE_CODES)).toEqual({
      schemaVersion: 1,
      languageCode: null,
      themeName: 'dark',
    });
  });

  it.each([['not json'], ['[]'], ['{"schemaVersion":2}']])(
    'reads defaults for stored value %s',
    (storedValue) => {
      inMemoryStorage.set(PREFERENCES_STORAGE_KEY, storedValue);
      expect(readPreferences(SUPPORTED_LANGUAGE_CODES)).toEqual(DEFAULT_PREFERENCES);
    },
  );

  it('drops an unknown language but keeps the stored theme', () => {
    inMemoryStorage.set(
      PREFERENCES_STORAGE_KEY,
      '{"schemaVersion":1,"languageCode":"xx","themeName":"light"}',
    );
    expect(readPreferences(SUPPORTED_LANGUAGE_CODES)).toEqual({
      schemaVersion: 1,
      languageCode: null,
      themeName: 'light',
    });
  });

  it('reads back exactly what was written', () => {
    const preferences = { schemaVersion: 1, languageCode: 'pl', themeName: 'light' } as const;
    writePreferences(preferences);
    expect(readPreferences(SUPPORTED_LANGUAGE_CODES)).toEqual(preferences);
  });

  it('clearAllUserData removes every spinzy.* key', () => {
    writePreferences({ schemaVersion: 1, languageCode: 'pl', themeName: 'light' });
    inMemoryStorage.set('spinzy.lastCrew', '[]');

    clearAllUserData();

    expect(inMemoryStorage.getAllKeys().filter((key) => key.startsWith('spinzy.'))).toEqual([]);
    expect(readPreferences(SUPPORTED_LANGUAGE_CODES)).toEqual(DEFAULT_PREFERENCES);
  });

  it('does not throw when the storage fails to write (e.g. device out of space)', () => {
    const failingWrite = jest.spyOn(inMemoryStorage, 'set').mockImplementation(() => {
      throw new Error('No space left on device');
    });
    const consoleWarning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(() =>
      writePreferences({ schemaVersion: 1, languageCode: 'pl', themeName: 'light' }),
    ).not.toThrow();

    failingWrite.mockRestore();
    consoleWarning.mockRestore();
  });
});
