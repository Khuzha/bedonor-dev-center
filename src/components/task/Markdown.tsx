'use client';

import Box from '@mui/material/Box';
import { Fragment } from 'react';
import ReactMarkdown from 'react-markdown';

import { tokens } from '../../theme';

interface MarkdownProps {
  children: string;
  /** Renders paragraphs as plain spans so it can sit inside a label or sentence. */
  inline?: boolean;
}

/** react-markdown does not render raw HTML, so PRD and grill text cannot inject markup. */
export function Markdown({ children, inline = false }: MarkdownProps) {
  return (
    <Box
      component={inline ? 'span' : 'div'}
      sx={{
        lineHeight: 1.6,
        '& table': { borderCollapse: 'collapse' },
        '& td, & th': { border: `1px solid ${tokens.rule}`, p: 0.75 },
        '& code': { bgcolor: tokens.cream, px: 0.5 },
        '& pre': { overflow: 'auto', bgcolor: tokens.cream, p: 1.5 },
        '& h1,& h2,& h3': { fontFamily: 'var(--font-display)' },
        '& > :first-child': { mt: 0 },
        '& > :last-child': { mb: 0 },
        '& ul, & ol': { pl: 3 },
      }}
    >
      <ReactMarkdown components={inline ? { p: ({ children: c }) => <Fragment>{c}</Fragment> } : undefined}>{children}</ReactMarkdown>
    </Box>
  );
}
