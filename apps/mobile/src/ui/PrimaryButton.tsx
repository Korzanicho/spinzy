import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  testID?: string;
  accent?: 'accentPink' | 'accentBlue';
};

const PRESSED_OPACITY = 0.8;

export function PrimaryButton({
  label,
  onPress,
  testID,
  accent = 'accentPink',
}: PrimaryButtonProps) {
  const { colors, typography, radii, spacing, minimumTouchTarget } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: minimumTouchTarget,
          minWidth: minimumTouchTarget,
          backgroundColor: colors[accent],
          borderRadius: radii.control,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          opacity: pressed ? PRESSED_OPACITY : 1,
        },
      ]}
    >
      <Text style={[typography.label, styles.label, { color: colors.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center', flexShrink: 1 },
});
