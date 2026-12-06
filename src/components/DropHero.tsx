'use client';

import Box from '@mui/material/Box';
import { Dithered } from 'dithered/react';
import { shapeFromSvg } from 'dithered';
import type { Brightness, Shape } from 'dithered';
import { useMemo, useSyncExternalStore } from 'react';

import { tokens } from '../theme';

const DROP_SVG =
  '<svg viewBox="0 0 100 130"><path d="M50 4 C70 34 92 58 92 86 C92 109 73 128 50 128 C27 128 8 109 8 86 C8 58 30 34 50 4 Z"/></svg>';

// shapeFromSvg needs the DOM, so the shape is built lazily on the client; the server snapshot is null.
let cachedShape: Shape | null = null;
const clientShape = (): Shape => (cachedShape ??= shapeFromSvg(DROP_SVG));
const noSubscription = (): (() => void) => () => undefined;

/** Dither density literally equals the MVP percentage; a faint periodic shimmer keeps it alive. */
export function DropHero({ percent, size = 340 }: { percent: number; size?: number }) {
  const shape = useSyncExternalStore(noSubscription, clientShape, () => null);
  const brightness = useMemo<Brightness>(
    // The floor keeps the silhouette visible at 0%.
    () => (cell, t) => Math.max(0.07, percent / 100 + 0.05 * Math.sin((cell.u + cell.v + t) * Math.PI * 2)),
    [percent],
  );
  return (
    <Box sx={{ minHeight: size, display: 'grid', placeItems: 'center' }}>
      {shape && (
        <Dithered shape={shape} brightness={brightness} fg={tokens.blood} size={size} cols={30} period={4000} label={`${percent}% of MVP tasks done`} />
      )}
    </Box>
  );
}
