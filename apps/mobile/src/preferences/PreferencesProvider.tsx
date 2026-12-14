import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useLocales } from 'expo-localization';
import { resolveDeviceLanguage } from '../i18n/resolveDeviceLanguage';
import type { ThemeName } from '../theme/tokens';
import type { AppPreferences } from './appPreferences';
import { writePreferences } from './preferencesStorage';

type PreferencesContextValue = {
  preferences: AppPreferences;
  activeLanguageCode: string;
  setLanguage: (languageCode: string) => void;
  setTheme: (themeName: ThemeName) => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

type PreferencesProviderProps = {
  initialPreferences: AppPreferences;
  children: ReactNode;
};

export function PreferencesProvider({ initialPreferences, children }: PreferencesProviderProps) {
  const { i18n } = useTranslation();
  const [preferences, setPreferences] = useState(initialPreferences);
  const deviceLocales = useLocales();
  const activeLanguageCode = preferences.languageCode ?? resolveDeviceLanguage(deviceLocales);

  useLayoutEffect(() => {
    if (i18n.language !== activeLanguageCode) void i18n.changeLanguage(activeLanguageCode);
  }, [i18n, activeLanguageCode]);

  const savePreferences = useCallback((updatedPreferences: AppPreferences) => {
    setPreferences(updatedPreferences);
    writePreferences(updatedPreferences);
  }, []);

  const setLanguage = useCallback(
    (languageCode: string) => savePreferences({ ...preferences, languageCode }),
    [preferences, savePreferences],
  );

  const setTheme = useCallback(
    (themeName: ThemeName) => savePreferences({ ...preferences, themeName }),
    [preferences, savePreferences],
  );

  const contextValue = useMemo(
    () => ({ preferences, activeLanguageCode, setLanguage, setTheme }),
    [preferences, activeLanguageCode, setLanguage, setTheme],
  );

  return <PreferencesContext.Provider value={contextValue}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const contextValue = useContext(PreferencesContext);
  if (contextValue === null) {
    throw new Error('usePreferences must be used inside <PreferencesProvider>');
  }
  return contextValue;
}
