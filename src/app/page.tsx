import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { AutoRefresh } from '../components/AutoRefresh';
import { DropHero } from '../components/DropHero';
import { HealthStrip } from '../components/HealthStrip';
import { NextTaskCard } from '../components/NextTaskCard';
import { ReleaseLadder } from '../components/ReleaseLadder';
import { SetupCard } from '../components/SetupCard';
import { SyncButton } from '../components/SyncButton';
import { loadOverview } from '../lib/detail';
import { ROOT, rootProblem } from '../lib/paths';
import { RootProblem } from '../components/RootProblem';

export const dynamic = 'force-dynamic';

export default function OverviewPage() {
  const problem = rootProblem(ROOT);
  if (problem) return <RootProblem message={problem} />;
  const o = loadOverview();
  const { progress } = o;
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
      <AutoRefresh />
      {!o.jiraConfigured && <SetupCard />}
      <Box component="section" aria-labelledby="mvp-heading" sx={{ display: 'grid', gap: { xs: 3, md: 6 }, gridTemplateColumns: { xs: '1fr', md: '360px 1fr' }, alignItems: 'center' }}>
        <DropHero percent={progress.percent} />
        <Stack spacing={3}>
          <Box>
            <Typography id="mvp-heading" variant="overline" color="text.secondary">MVP complete</Typography>
            <Typography variant="h1" sx={{ fontSize: { xs: '5rem', md: 'clamp(6rem, 12vw, 9rem)' }, lineHeight: 0.9 }}>
              {progress.percent}<Box component="span" sx={{ color: 'primary.main' }}>%</Box>
            </Typography>
            <Typography sx={{ mt: 1 }}>{progress.done} of {progress.total} MVP tasks done</Typography>
          </Box>
          <NextTaskCard next={o.next} blockedCount={o.blocked.length} />
          <SyncButton syncedAt={o.syncedAt} />
        </Stack>
      </Box>
      <Box sx={{ my: 5 }}>
        <HealthStrip health={o.health} />
      </Box>
      <ReleaseLadder progress={progress} tasks={o.tasks} blockedBy={Object.fromEntries(o.blocked.map((b) => [b.task.key, b.blockers.map((x) => x.key)]))} />
    </Container>
  );
}
