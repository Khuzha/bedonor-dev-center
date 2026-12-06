import { createTheme } from '@mui/material/styles';

// "Printed paper": cream stock, deep ink, one blood-red accent. Contrast: ink/cream 15:1, blood/cream 6:1.
export const tokens = {
  cream: '#f3ead7',
  paper: '#fbf6ea',
  ink: '#1c1411',
  inkSoft: '#5b4b42',
  blood: '#a3141f',
  bloodDeep: '#7a0e17',
  rule: '#d9ccb0',
  moss: '#2f6b3c',
} as const;

export const fonts = {
  display: 'var(--font-display), Georgia, serif',
  mono: 'var(--font-mono), ui-monospace, Menlo, monospace',
} as const;

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: tokens.blood, dark: tokens.bloodDeep, contrastText: tokens.paper },
    success: { main: tokens.moss },
    background: { default: tokens.cream, paper: tokens.paper },
    text: { primary: tokens.ink, secondary: tokens.inkSoft },
    divider: tokens.rule,
  },
  shape: { borderRadius: 2 },
  typography: {
    fontFamily: fonts.mono,
    fontSize: 13,
    h1: { fontFamily: fonts.display, fontWeight: 600, letterSpacing: '-0.03em' },
    h2: { fontFamily: fonts.display, fontWeight: 600, letterSpacing: '-0.02em', fontSize: '1.9rem' },
    h3: { fontFamily: fonts.display, fontWeight: 600, fontSize: '1.4rem' },
    h4: { fontFamily: fonts.display, fontWeight: 600, fontSize: '1.15rem' },
    overline: { letterSpacing: '0.14em', fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // Paper grain: a tiny SVG noise tile, no network request.
        body: {
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/><feColorMatrix values='0 0 0 0 .1  0 0 0 0 .07  0 0 0 0 .05  0 0 0 .07 0'/></filter><rect width='120' height='120' filter='url(%23n)'/></svg>\")",
        },
        ':focus-visible': { outline: `2px solid ${tokens.blood}`, outlineOffset: 2 },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none', border: `1px solid ${tokens.rule}` } } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 2, transition: 'transform 120ms, background-color 120ms', '&:active': { transform: 'translateY(1px)' } },
        containedPrimary: { boxShadow: `3px 3px 0 ${tokens.ink}`, '&:hover': { boxShadow: `1px 1px 0 ${tokens.ink}` } },
      },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 2, fontWeight: 600 } } },
  },
});
