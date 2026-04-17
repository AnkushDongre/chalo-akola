import { MD3LightTheme, configureFonts } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';

// Material Design 3 custom theme for Chalo Akola
export const appTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 16,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#0B0B0B',
    onPrimary: '#FFFFFF',
    primaryContainer: '#F5F0E8',
    onPrimaryContainer: '#1C1C1E',
    secondary: '#FFCC00',
    onSecondary: '#1C1C1E',
    secondaryContainer: '#FFF8E1',
    onSecondaryContainer: '#3E2E00',
    tertiary: '#34C759',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#E8F5E9',
    onTertiaryContainer: '#003D0E',
    background: '#FFFFFF',
    onBackground: '#1C1C1E',
    surface: '#F8F9FA',
    onSurface: '#1C1C1E',
    surfaceVariant: '#F0F0F0',
    onSurfaceVariant: '#6C6C70',
    error: '#FF3B30',
    onError: '#FFFFFF',
    errorContainer: '#FFDAD6',
    onErrorContainer: '#410002',
    outline: '#E5E5EA',
    outlineVariant: '#C4C4C8',
    inverseSurface: '#1C1C1E',
    inverseOnSurface: '#F5F5F5',
    inversePrimary: '#FFCC00',
    shadow: '#000000',
    scrim: '#000000',
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level0: 'transparent',
      level1: '#F8F9FA',
      level2: '#F0F0F0',
      level3: '#E8E8E8',
      level4: '#E0E0E0',
      level5: '#D8D8D8',
    },
    backdrop: 'rgba(0, 0, 0, 0.4)',
    surfaceDisabled: 'rgba(28, 28, 30, 0.12)',
    onSurfaceDisabled: 'rgba(28, 28, 30, 0.38)',
  },
};

// Additional non-Paper styling tokens
export const appStyles = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 40,
  },
  shadows: {
    light: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 4,
    },
    heavy: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.18,
      shadowRadius: 20,
      elevation: 8,
    },
  },
};
