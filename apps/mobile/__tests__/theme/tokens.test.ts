import { contrastRatio } from '../../src/theme/colorContrast';
import { colors, themeNames, type ThemeColors } from '../../src/theme/tokens';

const MINIMUM_TEXT_CONTRAST = 4.5;
const MINIMUM_NON_TEXT_CONTRAST = 3;

const BACKGROUND_TOKENS = ['background', 'surface', 'surfaceRaised'] as const;
const TEXT_TOKENS = ['textPrimary', 'textMuted', 'accentPink', 'accentBlue'] as const;
const CONTROL_OUTLINE_TOKENS = ['controlBorder', 'focusRing'] as const;
const ACCENT_FILL_TEXT_PAIRS: [keyof ThemeColors, keyof ThemeColors][] = [
  ['onAccent', 'accentPink'],
  ['onAccent', 'accentBlue'],
  ['onAccentLime', 'accentLime'],
];

describe.each(themeNames)('%s theme colors', (themeName) => {
  const themeColors = colors[themeName];

  const textOnBackgroundPairs = TEXT_TOKENS.flatMap((textToken) =>
    BACKGROUND_TOKENS.map((backgroundToken) => [textToken, backgroundToken] as const),
  );
  it.each(textOnBackgroundPairs)('%s text on %s meets WCAG AA', (textToken, backgroundToken) => {
    expect(
      contrastRatio(themeColors[textToken], themeColors[backgroundToken]),
    ).toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
  });

  it.each(ACCENT_FILL_TEXT_PAIRS)('%s text on %s fill meets WCAG AA', (textToken, fillToken) => {
    expect(contrastRatio(themeColors[textToken], themeColors[fillToken])).toBeGreaterThanOrEqual(
      MINIMUM_TEXT_CONTRAST,
    );
  });

  const outlineOnBackgroundPairs = CONTROL_OUTLINE_TOKENS.flatMap((outlineToken) =>
    BACKGROUND_TOKENS.map((backgroundToken) => [outlineToken, backgroundToken] as const),
  );
  it.each(outlineOnBackgroundPairs)(
    '%s on %s meets the 3:1 non-text contrast',
    (outlineToken, backgroundToken) => {
      expect(
        contrastRatio(themeColors[outlineToken], themeColors[backgroundToken]),
      ).toBeGreaterThanOrEqual(MINIMUM_NON_TEXT_CONTRAST);
    },
  );
});

it('defines the same color names in both themes', () => {
  expect(Object.keys(colors.light).sort()).toEqual(Object.keys(colors.dark).sort());
});
