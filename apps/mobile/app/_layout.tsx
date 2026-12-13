import {
  Nunito_400Regular,
  Nunito_700Bold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useState } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useReducedMotion } from '../src/accessibility/useReducedMotion';
import { createI18n } from '../src/i18n/i18nSetup';
import { getLocales } from 'expo-localization';
import { resolveDeviceLanguage } from '../src/i18n/resolveDeviceLanguage';
import { supportedLanguageCodes } from '../src/i18n/supportedLanguages';
import { PreferencesProvider } from '../src/preferences/PreferencesProvider';
import { readPreferences } from '../src/preferences/preferencesStorage';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

function startApp() {
  const initialPreferences = readPreferences(supportedLanguageCodes);
  const initialLanguageCode =
    initialPreferences.languageCode ?? resolveDeviceLanguage(getLocales());
  return { initialPreferences, i18n: createI18n(initialLanguageCode) };
}

function ThemedAppStack() {
  const { t } = useTranslation();
  const { colors, typography, statusBarStyle } = useTheme();
  const isReduceMotionEnabled = useReducedMotion();
  const hideSplashScreen = useCallback(() => void SplashScreen.hideAsync(), []);
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]} onLayout={hideSplashScreen}>
      <Stack
        screenOptions={{
          headerShown: false,
          statusBarStyle,
          animation: isReduceMotionEnabled ? 'none' : 'default',
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.textPrimary,
          headerTitleStyle: { fontFamily: typography.title.fontFamily, color: colors.textPrimary },
        }}
      >
        <Stack.Screen name="index" options={{ title: t('app.name') }} />
        <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontLoadingError] = useFonts({
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_900Black,
    ...Ionicons.font,
  });
  const [{ initialPreferences, i18n }] = useState(startApp);

  if (!fontsLoaded && !fontLoadingError) return null;

  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <PreferencesProvider initialPreferences={initialPreferences}>
          <ThemeProvider>
            <ThemedAppStack />
          </ThemeProvider>
        </PreferencesProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
