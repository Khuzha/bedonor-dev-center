'use client';

import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import type { TaskDetail } from '../../lib/detail';
import { CodeBlock } from './CodeBlock';
import { Markdown } from './Markdown';

export function ContractsTab({ detail }: { detail: TaskDetail }) {
  if (!detail.contracts && !detail.openapi) return <Alert severity="info">No backend contracts yet. Use &quot;Prepare drafts&quot; above.</Alert>;
  return (
    <Stack spacing={3}>
      {detail.openapi && (
        <section aria-labelledby="oa-h">
          <Typography id="oa-h" variant="h3" sx={{ mb: 1 }}>OpenAPI</Typography>
          <CodeBlock code={detail.openapi} language="yaml" />
        </section>
      )}
      {detail.contracts && (
        <section aria-labelledby="ct-h">
          <Typography id="ct-h" variant="h3" sx={{ mb: 1 }}>Aggregates, value objects and events</Typography>
          <Markdown>{detail.contracts}</Markdown>
        </section>
      )}
    </Stack>
  );
}
