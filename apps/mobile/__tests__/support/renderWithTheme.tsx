import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createI18n } from '../../src/i18n/i18nSetup';
import { DEFAULT_PREFERENCES } from '../../src/preferences/appPreferences';
import { PreferencesProvider } from '../../src/preferences/PreferencesProvider';
import { ThemeProvider } from '../../src/theme/ThemeProvider';

function ThemedProviders({ children }: { children: ReactNode }) {
  return (
    <I18nextProvider i18n={createI18n('en')}>
      <PreferencesProvider initialPreferences={DEFAULT_PREFERENCES}>
        <ThemeProvider>{children}</ThemeProvider>
      </PreferencesProvider>
    </I18nextProvider>
  );
}

export function renderWithTheme(element: ReactElement) {
  return render(element, { wrapper: ThemedProviders });
}
