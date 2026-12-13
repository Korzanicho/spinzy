import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export type SegmentedChoiceOption<OptionValue extends string> = {
  value: OptionValue;
  label: string;
  testID: string;
  accessibilityLanguage?: string;
};

type SegmentedChoiceProps<OptionValue extends string> = {
  label: string;
  testID: string;
  options: readonly SegmentedChoiceOption<OptionValue>[];
  selectedValue: OptionValue;
  onSelect: (value: OptionValue) => void;
};

const CHECK_MARK_SIZE = 20;

export function SegmentedChoice<OptionValue extends string>({
  label,
  testID,
  options,
  selectedValue,
  onSelect,
}: SegmentedChoiceProps<OptionValue>) {
  const { colors, typography, radii, spacing, minimumTouchTarget } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={[typography.label, { color: colors.textMuted }]}>{label}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        testID={testID}
        style={[styles.optionList, { gap: spacing.sm }]}
      >
        {options.map((option) => {
          const isSelected = option.value === selectedValue;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              aria-selected={isSelected}
              aria-checked={isSelected}
              accessibilityLanguage={option.accessibilityLanguage}
              testID={option.testID}
              onPress={() => onSelect(option.value)}
              style={[
                styles.option,
                {
                  minHeight: minimumTouchTarget,
                  minWidth: minimumTouchTarget,
                  gap: spacing.sm,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  borderRadius: radii.control,
                  borderColor: isSelected ? colors.accentBlue : colors.controlBorder,
                  backgroundColor: isSelected ? colors.accentBlue : colors.surface,
                },
              ]}
            >
              <Text
                style={[
                  typography.label,
                  styles.optionLabel,
                  { color: isSelected ? colors.onAccent : colors.textPrimary },
                ]}
              >
                {option.label}
              </Text>
              {isSelected && (
                <Ionicons
                  testID={`${option.testID}-check-mark`}
                  name="checkmark-circle"
                  size={CHECK_MARK_SIZE}
                  color={colors.onAccent}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  optionList: { flexDirection: 'row', flexWrap: 'wrap' },
  option: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, maxWidth: '100%' },
  optionLabel: { flexShrink: 1 },
});
