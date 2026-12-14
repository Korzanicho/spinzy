import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { minimumTouchTarget } from '../../src/theme/tokens';
import { SegmentedChoice } from '../../src/ui/SegmentedChoice';
import { renderWithTheme } from '../support/renderWithTheme';

const sizeOptions = [
  { value: 'small', label: 'Small', testID: 'size-small' },
  { value: 'large', label: 'Large', testID: 'size-large' },
] as const;

describe('SegmentedChoice', () => {
  const selectSize = jest.fn();

  beforeEach(async () => {
    selectSize.mockClear();
    await renderWithTheme(
      <SegmentedChoice
        label="Size"
        testID="size"
        options={sizeOptions}
        selectedValue="large"
        onSelect={selectSize}
      />,
    );
  });

  it('is a labelled radio group of radio options', () => {
    expect(screen.getByTestId('size').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByTestId('size').props.accessibilityLabel).toBe('Size');
    expect(screen.getAllByRole('radio')).toHaveLength(sizeOptions.length);
  });

  it('marks exactly one option as selected', () => {
    expect(screen.getByRole('radio', { name: 'Large' })).toBeSelected();
    expect(screen.getByRole('radio', { name: 'Small' })).not.toBeSelected();
    expect(screen.getByRole('radio', { name: 'Large' })).toBeChecked();
  });

  it('shows the selection with a check mark, not with colour alone', () => {
    expect(
      screen.getByTestId('size-large-check-mark', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(
      screen.queryByTestId('size-small-check-mark', { includeHiddenElements: true }),
    ).not.toBeOnTheScreen();
  });

  it('gives every option at least the minimum touch target', () => {
    for (const option of sizeOptions) {
      const optionStyle = StyleSheet.flatten(screen.getByTestId(option.testID).props.style);
      expect(optionStyle.minHeight).toBeGreaterThanOrEqual(minimumTouchTarget);
      expect(optionStyle.minWidth).toBeGreaterThanOrEqual(minimumTouchTarget);
    }
  });

  it('keeps options within the screen width so long labels wrap', () => {
    for (const option of sizeOptions) {
      expect(StyleSheet.flatten(screen.getByTestId(option.testID).props.style).maxWidth).toBe(
        '100%',
      );
    }
  });

  it('reports the pressed option', async () => {
    await fireEvent.press(screen.getByRole('radio', { name: 'Small' }));
    expect(selectSize).toHaveBeenCalledWith('small');
  });
});
