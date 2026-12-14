import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { usePreferences } from '../preferences/PreferencesProvider';
import { colors, minimumTouchTarget, radii, spacing, typography, type ThemeName } from './tokens';

type Theme = {
  themeName: ThemeName;
  colors: (typeof colors)[ThemeName];
  typography: typeof typography;
  radii: typeof radii;
  spacing: typeof spacing;
  minimumTouchTarget: number;
  statusBarStyle: 'light' | 'dark';
};

const statusBarStyles = { dark: 'light', light: 'dark' } as const satisfies Record<
  ThemeName,
  'light' | 'dark'
>;

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { themeName } = usePreferences().preferences;
  const theme = useMemo(
    () => ({
      themeName,
      colors: colors[themeName],
      typography,
      radii,
      spacing,
      minimumTouchTarget,
      statusBarStyle: statusBarStyles[themeName],
    }),
    [themeName],
  );
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.colors.background);
  }, [theme.colors.background]);
  return (
    <ThemeContext.Provider value={theme}>
      <StatusBar style={theme.statusBarStyle} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (theme === null) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
}
