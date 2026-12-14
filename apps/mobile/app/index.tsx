import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Text } from 'react-native';
import { useTheme } from '../src/theme/ThemeProvider';
import { PrimaryButton } from '../src/ui/PrimaryButton';
import { ScreenContainer } from '../src/ui/ScreenContainer';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors, typography } = useTheme();
  const [isComingSoonVisible, setComingSoonVisible] = useState(false);

  const showNewGameComingSoon = () => {
    setComingSoonVisible(true);
    AccessibilityInfo.announceForAccessibility(t('home.newGameComingSoon'));
  };

  return (
    <ScreenContainer testID="home-screen">
      <Text
        accessibilityRole="header"
        testID="home-title"
        style={[typography.display, { color: colors.textPrimary }]}
      >
        {t('app.name')}
      </Text>
      <PrimaryButton
        label={t('home.newGame')}
        testID="home-new-game"
        onPress={showNewGameComingSoon}
      />
      {isComingSoonVisible && (
        <Text
          accessibilityLiveRegion="polite"
          testID="home-coming-soon"
          style={[typography.body, { color: colors.textMuted }]}
        >
          {t('home.newGameComingSoon')}
        </Text>
      )}
      <PrimaryButton
        label={t('home.openSettings')}
        testID="home-open-settings"
        accent="accentBlue"
        onPress={() => router.push('/settings')}
      />
    </ScreenContainer>
  );
}
