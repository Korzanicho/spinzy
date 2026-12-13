import { Stack } from 'expo-router';
import { AccessibilityInfo, Pressable, Text } from 'react-native';

export default function HardcodedTextScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Hardcoded title' }} />
      <Pressable
        accessibilityLabel="Hardcoded screen reader label"
        onPress={() => AccessibilityInfo.announceForAccessibility('Hardcoded announcement')}
      >
        <Text>Hardcoded visible text</Text>
      </Pressable>
    </>
  );
}
