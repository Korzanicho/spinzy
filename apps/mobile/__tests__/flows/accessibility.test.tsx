import { AccessibilityInfo, PixelRatio } from 'react-native';
import { fireEvent, screen, within } from 'expo-router/testing-library';
import { setDeviceLanguages } from '../support/deviceLocales';
import { findHostAncestorProps, hostAncestorTypes } from '../support/hostTree';
import { englishMessages, polishMessages, renderSpinzyApp } from '../support/renderSpinzyApp';

const LARGEST_SYSTEM_FONT_SCALE = 3.1;

function expectEveryControlNamed(dictionaryTexts: readonly string[]) {
  const controls = [...screen.queryAllByRole('button'), ...screen.queryAllByRole('radio')];
  expect(controls.length).toBeGreaterThan(0);
  for (const control of controls) {
    const visibleLabel = within(control)
      .queryAllByText(/.+/)
      .filter((text) => text.props.importantForAccessibility !== 'no')
      .map((text) => text.props.children as string)
      .join(' ');
    const accessibleName = (control.props.accessibilityLabel as string | undefined) ?? visibleLabel;
    expect(dictionaryTexts).toContain(accessibleName);
  }
}

function expectTextsScaleFreely() {
  const visibleTexts = screen
    .queryAllByText(/.+/)
    .filter((text) => text.props.importantForAccessibility !== 'no');
  expect(visibleTexts.length).toBeGreaterThan(0);
  for (const text of visibleTexts) {
    expect(text.props.numberOfLines).toBeUndefined();
    expect(text.props.allowFontScaling).not.toBe(false);
    expect(text.props.maxFontSizeMultiplier).toBeUndefined();
  }
}

describe.each([
  ['en', englishMessages],
  ['pl', polishMessages],
])('Accessibility in "%s"', (languageCode, messages) => {
  beforeEach(() => setDeviceLanguages(languageCode));

  it('names every control on Home and Settings in the active language', async () => {
    await renderSpinzyApp();
    expect(screen.getByRole('button', { name: messages.home.newGame })).toBeVisible();
    expect(screen.getByRole('button', { name: messages.home.openSettings })).toBeVisible();
    expectEveryControlNamed(Object.values(messages.home));

    await fireEvent.press(screen.getByRole('button', { name: messages.home.openSettings }));
    expect(screen.getByRole('button', { name: messages.settings.back })).toBeVisible();
    expectEveryControlNamed([...Object.values(messages.settings), 'English', 'Polski']);
    expect(screen.getByRole('radio', { name: messages.settings.themeDark })).toBeSelected();
    expect(screen.getByRole('radio', { name: messages.settings.themeLight })).not.toBeSelected();
    expect(screen.getAllByRole('radio', { selected: true })).toHaveLength(2);
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(2);
  });
});

describe('Accessibility settings of the system', () => {
  it('turns off screen transitions when the user reduces motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await renderSpinzyApp();
    await fireEvent.press(screen.getByRole('button', { name: englishMessages.home.openSettings }));
    expect(findHostAncestorProps(screen.getByTestId('settings-screen'), 'RNSScreen')).toEqual(
      expect.objectContaining({ stackAnimation: 'none' }),
    );
  });

  it('keeps screen transitions when reduced motion is off', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    await renderSpinzyApp();
    await fireEvent.press(screen.getByRole('button', { name: englishMessages.home.openSettings }));
    const settingsScreenProps = findHostAncestorProps(
      screen.getByTestId('settings-screen'),
      'RNSScreen',
    );
    expect(settingsScreenProps).toBeDefined();
    expect(settingsScreenProps?.stackAnimation).not.toBe('none');
  });

  it('lets every text grow and scroll at the largest system font', async () => {
    jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(LARGEST_SYSTEM_FONT_SCALE);
    await renderSpinzyApp();
    expectTextsScaleFreely();
    expect(hostAncestorTypes(screen.getByTestId('home-title'))).toContain('RCTScrollView');

    await fireEvent.press(screen.getByRole('button', { name: englishMessages.home.openSettings }));
    expectTextsScaleFreely();
    expect(hostAncestorTypes(screen.getByTestId('settings-title'))).toContain('RCTScrollView');
  });
});
