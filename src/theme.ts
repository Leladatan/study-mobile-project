import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeColors = {
  bg: string;
  surface: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  placeholder: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
};

export const lightColors: ThemeColors = {
  bg: '#F2F5F9',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  text: '#0F172A',
  textMuted: '#64748B',
  textFaint: '#94A3B8',
  accent: '#2563EB',
  accentSoft: '#EFF6FF',
  onAccent: '#FFFFFF',
  placeholder: '#E8EDF4',
  danger: '#B91C1C',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
};

export const darkColors: ThemeColors = {
  bg: '#0B1220',
  surface: '#111A2C',
  border: '#243044',
  text: '#F1F5F9',
  textMuted: '#A7B4C8',
  textFaint: '#7C8BA1',
  accent: '#60A5FA',
  accentSoft: '#172554',
  onAccent: '#0B1220',
  placeholder: '#1E293B',
  danger: '#FCA5A5',
  dangerSoft: '#3B1117',
  dangerBorder: '#7F1D1D',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

export const typography = {
  sizes: {
    xs: 11,
    sm: 12,
    md: 13,
    base: 14,
    lg: 17,
    xl: 20,
    xxl: 26,
    display: 32,
  },
  weights: {
    regular: '400',
    medium: '600',
    bold: '700',
  },
} as const;

export const tabBarSpace = 96;

export type AppTheme = {
  dark: boolean;
  colors: ThemeColors;
  fontFamily: string | undefined;
};

export function createTheme(dark: boolean, fontFamily?: string): AppTheme {
  return {
    dark,
    colors: dark ? darkColors : lightColors,
    fontFamily,
  };
}

const ThemeContext = createContext<AppTheme>(createTheme(false));

export function AppThemeProvider({
  fontFamily,
  children,
}: {
  fontFamily?: string;
  children: ReactNode;
}) {
  const scheme = useColorScheme();
  const theme = useMemo(
    () => createTheme(scheme === 'dark', fontFamily),
    [scheme, fontFamily],
  );

  return createElement(ThemeContext.Provider, { value: theme }, children);
}

export function useAppTheme(): AppTheme {
  return useContext(ThemeContext);
}

export function useThemeStyles<T>(factory: (theme: AppTheme) => T): T {
  const theme = useAppTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}
