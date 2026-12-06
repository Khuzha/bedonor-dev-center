'use client';

import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import NextLink from 'next/link';

import type { Task } from '../lib/schemas';
import { tokens } from '../theme';

export function NextTaskCard({ next, blockedCount }: { next: Task | null; blockedCount: number }) {
  return (
    <Paper component="section" aria-labelledby="next-heading" sx={{ p: 2.5, borderColor: tokens.ink, boxShadow: `5px 5px 0 ${tokens.ink}` }}>
      <Typography id="next-heading" variant="overline" color="primary">Next up</Typography>
      {next ? (
        <>
          <Typography variant="h3" sx={{ mt: 0.5 }}>{next.summary}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
            {next.key} · {next.id} · {next.release} · {next.kind}
            {blockedCount > 0 && ` · ${blockedCount} other open tasks are waiting on dependencies`}
          </Typography>
          <Button component={NextLink} href={`/tasks/${next.key}`} variant="contained" endIcon={<ArrowForwardIcon />}>Open task</Button>
        </>
      ) : (
        <Typography sx={{ mt: 1 }}>No unblocked open task. Sync Jira, or finish what is in progress.</Typography>
      )}
    </Paper>
  );
}
