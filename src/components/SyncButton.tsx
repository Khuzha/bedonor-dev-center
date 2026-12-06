'use client';

import SyncIcon from '@mui/icons-material/Sync';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function SyncButton({ syncedAt }: { syncedAt: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sync = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    const res = await fetch('/api/sync', { method: 'POST' });
    if (!res.ok) setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? 'Sync failed');
    setBusy(false);
    router.refresh();
  };
  return (
    <Stack spacing={1} alignItems="flex-start">
      <Button variant="outlined" color="inherit" startIcon={<SyncIcon />} disabled={busy} onClick={sync}>
        {busy ? 'Syncing…' : 'Sync Jira'}
      </Button>
      <span style={{ fontSize: 12 }}>{syncedAt ? `Synced ${new Date(syncedAt).toLocaleString()}` : 'Never synced: showing the plan with every task To Do'}</span>
      {error && <Alert severity="warning">{error}</Alert>}
    </Stack>
  );
}
