'use client';

import Box from '@mui/material/Box';
import ReactMarkdown from 'react-markdown';

import { tokens } from '../../theme';

/** react-markdown does not render raw HTML, so PRD text cannot inject markup. */
export function Markdown({ children }: { children: string }) {
  return (
    <Box sx={{ '& table': { borderCollapse: 'collapse' }, '& td, & th': { border: `1px solid ${tokens.rule}`, p: 0.75 }, '& code': { bgcolor: tokens.cream, px: 0.5 }, '& pre': { overflow: 'auto', bgcolor: tokens.cream, p: 1.5 }, lineHeight: 1.6, '& h1,& h2,& h3': { fontFamily: 'var(--font-display)' } }}>
      <ReactMarkdown>{children}</ReactMarkdown>
    </Box>
  );
}
