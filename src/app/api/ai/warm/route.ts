import { NextResponse, type NextRequest } from 'next/server';
import { warmDemoCache } from '@/lib/ai/warm';

export const dynamic = 'force-dynamic';

/**
 * POST /api/ai/warm — pre-computes the demo storyline's AI outputs into the cache.
 * In production it requires the header `x-warm-token: $WARM_TOKEN`.
 *   curl -X POST -H "x-warm-token: …" https://<host>/api/ai/warm
 */
export async function POST(request: NextRequest) {
  const token = process.env.WARM_TOKEN;
  if (process.env.NODE_ENV === 'production' && (!token || request.headers.get('x-warm-token') !== token)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  return NextResponse.json(await warmDemoCache());
}
