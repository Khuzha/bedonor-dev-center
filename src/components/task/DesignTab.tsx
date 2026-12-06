'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { useState } from 'react';

import { tokens } from '../../theme';
import { CodeBlock } from './CodeBlock';

export function DesignTab({ html }: { html: string | null }) {
  const [view, setView] = useState<'preview' | 'source'>('preview');
  if (!html) return <Alert severity="info">No suggested design yet. Use &quot;Prepare drafts&quot; above (tasks without a UI skip this).</Alert>;
  return (
    <Box>
      <ToggleButtonGroup exclusive size="small" value={view} onChange={(_e, v: 'preview' | 'source' | null) => v && setView(v)} sx={{ mb: 2 }}>
        <ToggleButton value="preview">Preview</ToggleButton>
        <ToggleButton value="source">Source</ToggleButton>
      </ToggleButtonGroup>
      {view === 'preview' ? (
        // sandbox="" : no scripts, no same-origin, so generated HTML cannot touch the console
        <iframe title="Suggested design" sandbox="" srcDoc={html} style={{ width: '100%', height: 640, border: `1px solid ${tokens.rule}`, background: '#fff' }} />
      ) : (
        <CodeBlock code={html} language="markup" />
      )}
    </Box>
  );
}
