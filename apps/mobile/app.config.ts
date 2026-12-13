import type { ExpoConfig } from 'expo/config';

const APP_DISPLAY_NAME = 'Spinzy';
const APP_IDENTIFIER = 'com.spinzy.app';
const SPLASH_BACKGROUND_COLOR = '#171423';

const NUNITO_FONT_FILES = [
  '400Regular/Nunito_400Regular.ttf',
  '700Bold/Nunito_700Bold.ttf',
  '900Black/Nunito_900Black.ttf',
].map((fontFile) => `../../node_modules/@expo-google-fonts/nunito/${fontFile}`);

const config: ExpoConfig = {
  name: APP_DISPLAY_NAME,
  slug: 'spinzy',
  version: '0.1.0',
  scheme: 'spinzy',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: {
    bundleIdentifier: APP_IDENTIFIER,
    supportsTablet: false,
  },
  android: {
    package: APP_IDENTIFIER,
  },
  web: {
    output: 'single',
    favicon: './assets/icon.png',
  },
  experiments: {
    typedRoutes: true,
  },
  plugins: [
    'expo-router',
    'expo-localization',
    ['expo-font', { fonts: NUNITO_FONT_FILES }],
    [
      'expo-splash-screen',
      {
        backgroundColor: SPLASH_BACKGROUND_COLOR,
        image: './assets/splash-icon.png',
        imageWidth: 120,
      },
    ],
    'expo-status-bar',
  ],
};

export default config;
