import { themeNames, type ThemeName } from '../theme/tokens';

const CURRENT_SCHEMA_VERSION = 1;

export type AppPreferences = {
  schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  languageCode: string | null;
  themeName: ThemeName;
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  languageCode: null,
  themeName: 'dark',
};

type StoredRecord = Record<string, unknown>;

function isStoredRecord(storedValue: unknown): storedValue is StoredRecord {
  return typeof storedValue === 'object' && storedValue !== null && !Array.isArray(storedValue);
}

function isCurrentSchemaVersion(storedRecord: StoredRecord): boolean {
  return storedRecord.schemaVersion === CURRENT_SCHEMA_VERSION;
}

function isSupportedLanguageCode(
  languageCode: unknown,
  supportedLanguageCodes: readonly string[],
): languageCode is string {
  return typeof languageCode === 'string' && supportedLanguageCodes.includes(languageCode);
}

function isThemeName(themeName: unknown): themeName is ThemeName {
  return (themeNames as readonly unknown[]).includes(themeName);
}

function parseJsonSafely(rawValue: string): unknown {
  try {
    return JSON.parse(rawValue);
  } catch {
    return undefined;
  }
}

export function parseStoredPreferences(
  rawValue: string | undefined,
  supportedLanguageCodes: readonly string[],
): AppPreferences {
  if (rawValue === undefined) return DEFAULT_PREFERENCES;
  const storedValue = parseJsonSafely(rawValue);
  if (!isStoredRecord(storedValue) || !isCurrentSchemaVersion(storedValue)) {
    return DEFAULT_PREFERENCES;
  }
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    languageCode: isSupportedLanguageCode(storedValue.languageCode, supportedLanguageCodes)
      ? storedValue.languageCode
      : DEFAULT_PREFERENCES.languageCode,
    themeName: isThemeName(storedValue.themeName)
      ? storedValue.themeName
      : DEFAULT_PREFERENCES.themeName,
  };
}
