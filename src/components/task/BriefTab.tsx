'use client';

import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import NextLink from 'next/link';

import type { TaskDetail } from '../../lib/detail';
import { StatusChip } from '../StatusChip';
import { Markdown } from './Markdown';

export function BriefTab({ detail }: { detail: TaskDetail }) {
  const { task } = detail;
  return (
    <Stack spacing={3}>
      {detail.blockers.length > 0 && (
        <Alert severity="warning">Blocked by {detail.blockers.map((b) => b.key).join(', ')}. Implement stays disabled until they are Done.</Alert>
      )}
      <section aria-labelledby="deps-h">
        <Typography id="deps-h" variant="h3" sx={{ mb: 1 }}>Dependencies</Typography>
        {detail.dependencies.length === 0 ? (
          <Typography color="text.secondary">None.</Typography>
        ) : (
          <Stack spacing={0.5}>
            {detail.dependencies.map((d) => (
              <Stack key={d.key} direction="row" spacing={1.5} alignItems="center">
                <Link component={NextLink} href={`/tasks/${d.key}`}>{d.key}</Link>
                <span>{d.summary}</span>
                <StatusChip task={d} />
              </Stack>
            ))}
          </Stack>
        )}
      </section>
      <section aria-labelledby="prd-h">
        <Typography id="prd-h" variant="h3" sx={{ mb: 1 }}>{task.prdPath ? 'PRD' : 'Scope'}</Typography>
        {detail.prd ? (
          <Markdown>{detail.prd}</Markdown>
        ) : task.prdPath ? (
          <Alert severity="info">The PRD at <code>{task.prdPath}</code> is not written yet. Prepare drafts it from the template before the grill.</Alert>
        ) : (
          <Typography color="text.secondary">Engineering task with no PRD. The brief is the Jira description and docs/implementation-plan.md.</Typography>
        )}
      </section>
    </Stack>
  );
}
