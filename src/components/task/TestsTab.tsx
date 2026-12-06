'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { COVERAGE_GATE } from '../../lib/coverage';
import type { Snapshot } from '../../lib/schemas';
import { tokens } from '../../theme';

function Donut({ s }: { s: Snapshot['tests'] }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const parts = [
    { n: s.passed, color: tokens.moss },
    { n: s.failed, color: tokens.blood },
    { n: s.skipped, color: tokens.rule },
  ];
  let offset = 0;
  return (
    <svg width={140} height={140} viewBox="0 0 140 140" role="img" aria-label={`${s.passPct}% of ${s.total} tests pass`}>
      {s.total > 0 && parts.map((p) => {
        const len = (p.n / s.total) * c;
        const el = <circle key={p.color} cx={70} cy={70} r={r} fill="none" stroke={p.color} strokeWidth={16} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />;
        offset += len;
        return el;
      })}
      <text x={70} y={76} textAnchor="middle" fontSize={22} fontFamily="var(--font-display)" fill={tokens.ink}>{s.passPct}%</text>
    </svg>
  );
}

function CoverageBar({ label, value }: { label: string; value: number }) {
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between"><span>{label}</span><span>{value}%</span></Stack>
      <Box role="img" aria-label={`${label} ${value}%`} sx={{ position: 'relative', height: 12, bgcolor: tokens.rule }}>
        <Box sx={{ width: `${value}%`, height: '100%', bgcolor: value >= COVERAGE_GATE ? tokens.moss : tokens.blood }} />
        <Box title={`${COVERAGE_GATE}% gate`} sx={{ position: 'absolute', left: `${COVERAGE_GATE}%`, top: -3, bottom: -3, width: 2, bgcolor: tokens.ink }} />
      </Box>
    </Box>
  );
}

function Trend({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const w = 220;
  const h = 40;
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${(i / (points.length - 1)) * w},${h - (p / 100) * h}`).join(' ');
  return (
    <svg width={w} height={h} role="img" aria-label={`Line coverage trend over ${points.length} runs`}>
      <path d={d} fill="none" stroke={tokens.blood} strokeWidth={2} />
    </svg>
  );
}

export function TestsTab({ snapshots }: { snapshots: Snapshot[] }) {
  const s = snapshots.at(-1);
  if (!s) return <Alert severity="info">No test snapshot yet. It is recorded when an implement run finishes, or with <code>npm run record -- BEDONOR-n</code> from dev-center/.</Alert>;
  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={4} alignItems="center">
        <Donut s={s.tests} />
        <Box>
          <Typography variant="h3">{s.tests.passed} passed · {s.tests.failed} failed · {s.tests.skipped} skipped</Typography>
          <Typography color="text.secondary">of {s.tests.total} tests · {s.commit ?? 'no commit'} · {new Date(s.takenAt).toLocaleString()}</Typography>
        </Box>
      </Stack>
      <Stack spacing={1.5} sx={{ maxWidth: 520 }}>
        <CoverageBar label="Lines" value={s.coverage.lines} />
        <CoverageBar label="Branches" value={s.coverage.branches} />
        <CoverageBar label="Functions" value={s.coverage.functions} />
        <CoverageBar label="Statements" value={s.coverage.statements} />
      </Stack>
      <Box>
        <Typography variant="overline" color="text.secondary">Line coverage trend</Typography>
        <br />
        <Trend points={snapshots.map((x) => x.coverage.lines)} />
      </Box>
    </Stack>
  );
}
