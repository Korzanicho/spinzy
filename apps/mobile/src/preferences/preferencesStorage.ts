import { createMMKV } from 'react-native-mmkv';
import { parseStoredPreferences, type AppPreferences } from './appPreferences';

const APP_STORAGE_KEY_PREFIX = 'spinzy.';
export const PREFERENCES_STORAGE_KEY = `${APP_STORAGE_KEY_PREFIX}preferences`;

const deviceStorage = createMMKV();

export function readPreferences(supportedLanguageCodes: readonly string[]): AppPreferences {
  return parseStoredPreferences(
    deviceStorage.getString(PREFERENCES_STORAGE_KEY),
    supportedLanguageCodes,
  );
}

export function writePreferences(preferences: AppPreferences): void {
  try {
    deviceStorage.set(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
  } catch (writeError) {
    // Losing persistence (e.g. full disk) must not break the game; in-memory state stays current.
    if (__DEV__) console.warn('Could not save preferences', writeError);
  }
}

export function clearAllUserData(): void {
  deviceStorage
    .getAllKeys()
    .filter((storageKey) => storageKey.startsWith(APP_STORAGE_KEY_PREFIX))
    .forEach((storageKey) => deviceStorage.remove(storageKey));
}
