import { guarded, json } from '../../../lib/api';
import { loadOverview } from '../../../lib/detail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = guarded(async () => json(loadOverview()));
