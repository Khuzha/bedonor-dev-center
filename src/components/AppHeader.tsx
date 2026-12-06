'use client';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import NextLink from 'next/link';

import { tokens } from '../theme';

export function AppHeader() {
  return (
    <Box component="header" sx={{ borderBottom: `2px solid ${tokens.ink}`, px: { xs: 2, md: 4 }, py: 1.5 }}>
      <Box component="nav" aria-label="Main navigation" sx={{ display: 'flex', alignItems: 'baseline', gap: 3, maxWidth: 1280, mx: 'auto' }}>
        <Link component={NextLink} href="/" underline="none" sx={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'text.primary' }}>
          Bedonor <Box component="span" sx={{ color: 'primary.main' }}>Dev Center</Box>
        </Link>
        <Link component={NextLink} href="/" underline="hover" color="text.secondary">Overview</Link>
        <Link component={NextLink} href="/next" underline="hover" color="text.secondary">Next task</Link>
      </Box>
    </Box>
  );
}
