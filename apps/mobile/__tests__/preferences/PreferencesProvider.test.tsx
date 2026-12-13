import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createI18n } from '../../src/i18n/i18nSetup';
import { DEFAULT_PREFERENCES, type AppPreferences } from '../../src/preferences/appPreferences';
import { PreferencesProvider, usePreferences } from '../../src/preferences/PreferencesProvider';
import { setDeviceLanguages } from '../support/deviceLocales';

async function renderPreferences(initialPreferences: AppPreferences) {
  function wrapper({ children }: { children: ReactNode }) {
    return (
      <I18nextProvider i18n={createI18n('en')}>
        <PreferencesProvider initialPreferences={initialPreferences}>
          {children}
        </PreferencesProvider>
      </I18nextProvider>
    );
  }
  return renderHook(usePreferences, { wrapper });
}

describe('PreferencesProvider active language', () => {
  it('follows the device language when the user has not chosen one', async () => {
    setDeviceLanguages('pl');
    const { result } = await renderPreferences(DEFAULT_PREFERENCES);
    expect(result.current.activeLanguageCode).toBe('pl');
  });

  it('keeps the manually chosen language even when the device language differs', async () => {
    setDeviceLanguages('pl');
    const { result, rerender } = await renderPreferences({
      ...DEFAULT_PREFERENCES,
      languageCode: 'en',
    });
    expect(result.current.activeLanguageCode).toBe('en');

    setDeviceLanguages('de', 'pl');
    await rerender({});
    expect(result.current.activeLanguageCode).toBe('en');
  });
});
