import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { supportedLanguages } from '../src/i18n/supportedLanguages';
import { usePreferences } from '../src/preferences/PreferencesProvider';
import { useTheme } from '../src/theme/ThemeProvider';
import { PrimaryButton } from '../src/ui/PrimaryButton';
import { ScreenContainer } from '../src/ui/ScreenContainer';
import { SegmentedChoice } from '../src/ui/SegmentedChoice';
import { themeNames, type ThemeName } from '../src/theme/tokens';

const languageOptions = supportedLanguages.map((language) => ({
  value: language.languageCode,
  label: language.nativeName,
  accessibilityLanguage: language.languageCode,
  testID: `settings-language-${language.languageCode}`,
}));

const themeLabelKeys = {
  dark: 'settings.themeDark',
  light: 'settings.themeLight',
} as const satisfies Record<ThemeName, string>;

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const { activeLanguageCode, preferences, setLanguage, setTheme } = usePreferences();
  const themeOptions = themeNames.map((themeName) => ({
    value: themeName,
    label: t(themeLabelKeys[themeName]),
    testID: `settings-theme-${themeName}`,
  }));

  return (
    <ScreenContainer testID="settings-screen">
      <Text
        accessibilityRole="header"
        testID="settings-title"
        style={[typography.title, { color: colors.textPrimary }]}
      >
        {t('settings.title')}
      </Text>
      <SegmentedChoice
        label={t('settings.language')}
        testID="settings-language"
        options={languageOptions}
        selectedValue={activeLanguageCode}
        onSelect={setLanguage}
      />
      <SegmentedChoice
        label={t('settings.theme')}
        testID="settings-theme"
        options={themeOptions}
        selectedValue={preferences.themeName}
        onSelect={setTheme}
      />
      <PrimaryButton
        label={t('settings.back')}
        testID="settings-back"
        accent="accentBlue"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </ScreenContainer>
  );
}
