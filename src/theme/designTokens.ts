// src/theme/designTokens.ts

// Centralised design token file for Sahiy Clothing AI
// Uses a harmonious dark‑mode palette with HSL values for easy theming.

export const colors = {
  // Primary gradient (gold‑like, warm and premium)
  primary: '#DDB96C',
  primaryLight: '#FAECC9',
  primaryDark: '#936A2D',
  // Backgrounds — dark navy theme
  background: '#061826',
  surface: '#0A2840',
  borderLight: 'rgba(255,255,255,0.08)',
  // Text
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.50)',
  error: 'rgba(255,90,90,0.95)',
  // Accents
  accent: '#DDB96C',
  accentLight: '#FAECC9',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radii = {
  none: 0,
  sm: 6,
  md: 12,
  lg: 20,
  round: 9999,
};

export const typography = {
  // Using Inter or system font
  fontFamily: 'System',
  h1: {fontSize: 28, fontWeight: '800'},
  h2: {fontSize: 24, fontWeight: '700'},
  body: {fontSize: 16, fontWeight: '400'},
  caption: {fontSize: 12, fontWeight: '400'},
};

export const shadows = {
  elevation1: {
    shadowColor: 'rgba(12, 28, 40, 0.08)',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 3,
  },
};

// Export a theme object compatible with @shopify/restyle if needed
export const theme = {
  colors,
  spacing,
  radii,
  typography,
  shadows,
};
