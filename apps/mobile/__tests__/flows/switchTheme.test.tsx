import { Appearance } from 'react-native';
import { fireEvent, screen } from 'expo-router/testing-library';
import { writePreferences } from '../../src/preferences/preferencesStorage';
import { colors } from '../../src/theme/tokens';
import { findHostAncestorProps } from '../support/hostTree';
import { englishMessages, renderSpinzyApp } from '../support/renderSpinzyApp';

describe('Switching the colour theme', () => {
  beforeEach(() => {
    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('light');
  });

  it('starts dark even when the system prefers light', async () => {
    await renderSpinzyApp();
    expect(screen.getByTestId('home-screen')).toHaveStyle({
      backgroundColor: colors.dark.background,
    });
    expect(findHostAncestorProps(screen.getByTestId('home-screen'), 'RNSScreen')).toEqual(
      expect.objectContaining({ statusBarStyle: 'light' }),
    );
  });

  it('applies the light theme to every screen instantly without remounting', async () => {
    await renderSpinzyApp();
    const homeScreen = screen.getByTestId('home-screen');

    await fireEvent.press(screen.getByRole('button', { name: englishMessages.home.openSettings }));
    await fireEvent.press(screen.getByRole('radio', { name: englishMessages.settings.themeLight }));

    expect(screen.getByRole('radio', { name: englishMessages.settings.themeLight })).toBeSelected();
    expect(screen.getByTestId('settings-screen')).toHaveStyle({
      backgroundColor: colors.light.background,
    });
    expect(findHostAncestorProps(screen.getByTestId('settings-screen'), 'RNSScreen')).toEqual(
      expect.objectContaining({ statusBarStyle: 'dark' }),
    );

    await fireEvent.press(screen.getByRole('button', { name: englishMessages.settings.back }));
    expect(screen.getByTestId('home-screen')).toBe(homeScreen);
    expect(homeScreen).toHaveStyle({ backgroundColor: colors.light.background });
  });

  it('renders the stored light theme on the very first frame', async () => {
    writePreferences({ schemaVersion: 1, languageCode: null, themeName: 'light' });
    await renderSpinzyApp('/settings');
    expect(screen.getByTestId('settings-screen')).toHaveStyle({
      backgroundColor: colors.light.background,
    });
    expect(screen.getByRole('radio', { name: englishMessages.settings.themeLight })).toBeSelected();
  });
});
