import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { COVERAGE_GATE } from '../lib/coverage';
import type { Snapshot } from '../lib/schemas';
import { tokens } from '../theme';

const Stat = ({ label, value, warn }: { label: string; value: string; warn?: boolean }) => (
  <Box sx={{ flex: 1, minWidth: 140 }}>
    <Typography variant="overline" color="text.secondary">{label}</Typography>
    <Typography variant="h3" sx={{ color: warn ? 'primary.main' : 'text.primary' }}>{value}</Typography>
  </Box>
);

export function HealthStrip({ health }: { health: Snapshot | null }) {
  return (
    <Stack component="section" aria-label="Repository health" direction="row" flexWrap="wrap" gap={2} sx={{ py: 2, borderTop: `2px solid ${tokens.ink}`, borderBottom: `1px solid ${tokens.rule}` }}>
      <Stat label="Tests passing" value={health ? `${health.tests.passPct}%` : 'n/a'} warn={!!health && health.tests.failed > 0} />
      <Stat label={`Line coverage (gate ${COVERAGE_GATE}%)`} value={health ? `${health.coverage.lines}%` : 'n/a'} warn={!!health && health.coverage.lines < COVERAGE_GATE} />
      <Stat label="Latest PR" value={health?.prUrl ? 'open' : 'none yet'} />
    </Stack>
  );
}
