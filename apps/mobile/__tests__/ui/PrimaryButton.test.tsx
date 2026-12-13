import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { minimumTouchTarget } from '../../src/theme/tokens';
import { PrimaryButton } from '../../src/ui/PrimaryButton';
import { renderWithTheme } from '../support/renderWithTheme';

describe('PrimaryButton', () => {
  beforeEach(async () => {
    await renderWithTheme(<PrimaryButton label="Start" testID="start" onPress={jest.fn()} />);
  });

  it('is announced as a button named after its label', () => {
    expect(screen.getByRole('button', { name: 'Start' })).toBeVisible();
  });

  it('is at least as large as the minimum touch target', () => {
    const buttonStyle = StyleSheet.flatten(screen.getByTestId('start').props.style);
    expect(buttonStyle.minHeight).toBeGreaterThanOrEqual(minimumTouchTarget);
    expect(buttonStyle.minWidth).toBeGreaterThanOrEqual(minimumTouchTarget);
  });

  it('lets the label grow with the system font size', () => {
    const labelText = screen.getByText('Start');
    expect(labelText.props.maxFontSizeMultiplier).toBeUndefined();
    expect(labelText.props.allowFontScaling).not.toBe(false);
  });
});
