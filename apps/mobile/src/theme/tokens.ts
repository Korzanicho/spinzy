import type { HexColor } from './colorContrast';

export const themeNames = ['dark', 'light'] as const;
export type ThemeName = (typeof themeNames)[number];

export type ThemeColors = {
  background: HexColor;
  surface: HexColor;
  surfaceRaised: HexColor;
  textPrimary: HexColor;
  textMuted: HexColor;
  accentPink: HexColor;
  accentBlue: HexColor;
  accentLime: HexColor;
  onAccent: HexColor;
  onAccentLime: HexColor;
  controlBorder: HexColor;
  divider: HexColor;
  focusRing: HexColor;
};

const INK: HexColor = '#171423';

export const colors: Record<ThemeName, ThemeColors> = {
  dark: {
    background: '#11121e',
    surface: '#1c1e30',
    surfaceRaised: '#282a3d',
    textPrimary: '#f9f8ff',
    textMuted: '#aaaabe',
    accentPink: '#f477b1',
    accentBlue: '#8495ff',
    accentLime: '#c9ef79',
    onAccent: INK,
    onAccentLime: INK,
    controlBorder: '#7c7e96',
    divider: '#35364a',
    focusRing: '#8495ff',
  },
  // Prototype light accents (#d83280, #5265e0) fail WCAG AA as text, so they are darkened here.
  light: {
    background: '#f1f1f7',
    surface: '#ffffff',
    surfaceRaised: '#e5e5ef',
    textPrimary: '#171827',
    textMuted: '#626477',
    accentPink: '#b8206a',
    accentBlue: '#4456d6',
    accentLime: '#91c63a',
    onAccent: '#ffffff',
    onAccentLime: INK,
    controlBorder: '#76788c',
    divider: '#d5d5e2',
    focusRing: '#4456d6',
  },
};

export const fontFamilies = {
  regular: 'Nunito_400Regular',
  bold: 'Nunito_700Bold',
  black: 'Nunito_900Black',
} as const;

export const typography = {
  display: { fontFamily: fontFamilies.black, fontSize: 40, lineHeight: 48 },
  title: { fontFamily: fontFamilies.black, fontSize: 24, lineHeight: 32 },
  body: { fontFamily: fontFamilies.regular, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fontFamilies.bold, fontSize: 16, lineHeight: 22 },
} as const;

export const radii = {
  control: 14,
  card: 16,
  sheet: 24,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const minimumTouchTarget = 48;
