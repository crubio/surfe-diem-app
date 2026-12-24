import React from 'react';
import { ThemeOptions } from '@mui/material';

// Module augmentation — custom typography variants
declare module '@mui/material/styles' {
  interface TypographyVariants {
    eyebrow: React.CSSProperties;
    fontFamilyDisplay: string;
  }
  interface TypographyVariantsOptions {
    eyebrow?: React.CSSProperties;
    fontFamilyDisplay?: string;
  }
}
declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    eyebrow: true;
  }
}

export const getThemeOptions = (mode: 'light' | 'dark'): ThemeOptions => ({
  palette: {
    mode,
    contrastThreshold: 4.5,
    ...(mode === 'dark'
      ? {
          background: {
            default: '#06161d',
            paper: '#102733',
          },
          primary: {
            main: '#1ed6e6',
            dark: '#0097a7',
            light: '#6aebf5',
          },
          secondary: {
            main: '#ff6b6b',
            dark: '#c73e3e',
            light: '#ff9e9e',
          },
          text: {
            primary: '#e6edf3',
            secondary: '#8b949e',
          },
          divider: 'rgba(255,255,255,0.08)',
          success: { main: '#4caf50' },
          warning: { main: '#ff9800' },
          error: { main: '#f44336' },
          info: { main: '#2196f3' },
        }
      : {
          background: {
            default: '#eef7fb',
            paper: '#ffffff',
          },
          primary: {
            main: '#00778a',
            dark: '#005a6b',
            light: '#1ed6e6',
          },
          secondary: {
            main: '#e64a19',
            dark: '#ac1900',
            light: '#ff7d47',
          },
          text: {
            primary: '#082834',
            secondary: '#496e7c',
          },
          divider: 'rgba(0,90,110,0.08)',
          success: { main: '#2e7d32' },
          warning: { main: '#ff9800' },
          error: { main: '#f44336' },
          info: { main: '#2196f3' },
        }),
  },
  typography: {
    fontFamily: 'Inter, system-ui, Avenir, Helvetica, Arial, sans-serif',
    // Brand display face for hero names, section headings and big numbers. Use it in sx as
    // fontFamily: 'fontFamilyDisplay' (MUI looks the name up in theme.typography).
    fontFamilyDisplay: '"Space Grotesk", Inter, system-ui, sans-serif',
    h2: { fontWeight: 700 },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    subtitle2: { textTransform: 'none' },
    overline: { textTransform: 'none' },
    // Custom variant: small all-caps eyebrow labels (replaces inline fontSize:11 + letterSpacing patterns)
    eyebrow: {
      fontSize: '0.75rem',
      fontWeight: 700,
      letterSpacing: '0.1em',
    },
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none' },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: { textTransform: 'none' },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500 },
      },
    },
  },
});

/** The app bar is the same deep teal in both themes: white text and the cyan logo need it */
export const APP_BAR_COLOR = '#005a6b';

/** The one shadow: only for things that float over content, like map controls */
export const AMBIENT_LIFT = '0 8px 24px -8px rgba(8,40,52,0.14)';

/** Map markers. The map style is chosen apart from the theme, so these are the same in both modes. */
export const MAP_COLORS = {
  spot: '#00778a',
  buoy: '#e64a19',
  other: '#4f6d7a',
  stroke: '#ffffff',
  clusterText: '#082834',
  // Clusters can mix spots and buoys, so they stay neutral
  clusterFill: '#ffffff',
  clusterEdge: '#4f6d7a',
} as const;

// Semantic color tokens (use directly in sx props where MUI palette doesn't reach)
export const colorTokens = {
  light: {
    bgFeatured: '#cdeef3', // tint of the one standout card
    bgSoft: '#dff0f6',
    textTertiary: '#4f6d7a',
    rule: 'rgba(0,90,110,0.08)',
    ruleHi: 'rgba(0,90,110,0.18)',
    accentDark: '#006978',
    secondarySwellColor: '#7ed992',
    tideLine: '#8fa7ae',
    ratingFair: '#b26a00', // warning.main is only 2:1 on light cards
  },
  dark: {
    bgFeatured: '#0f4450', // tint of the one standout card
    bgSoft: '#0a1d27',
    textTertiary: '#7f9eab',
    rule: 'rgba(255,255,255,0.08)',
    ruleHi: 'rgba(255,255,255,0.14)',
    accentDark: '#1ed6e6',
    secondarySwellColor: '#7ed992',
    tideLine: '#5c7681',
    ratingFair: '#ff9800',
  },
};
