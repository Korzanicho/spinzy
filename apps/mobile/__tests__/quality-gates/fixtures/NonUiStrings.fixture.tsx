import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

export default function NonUiStringsScreen() {
  const { t } = useTranslation();
  return (
    <Pressable
      testID="fixture-open-settings"
      accessibilityRole="button"
      accessibilityLanguage="pl"
      onPress={() => router.push('/settings')}
    >
      <Ionicons name="settings-outline" />
      <Text>{t('home.openSettings')}</Text>
    </Pressable>
  );
}
