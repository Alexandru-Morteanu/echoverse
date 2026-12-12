import { NextResponse } from 'next/server';
import { supabaseAdmin, supabaseEnabled } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/**
 * GET /api/health — deployment check (#40). Reports only whether each setting is present
 * and whether the database answers; never a value, key or row.
 */
export async function GET() {
  const env = {
    supabase_url: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabase_anon_key: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    supabase_service_role_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    session_secret: !!process.env.SESSION_SECRET && process.env.SESSION_SECRET !== 'change-me',
    openai_api_key: !!process.env.OPENAI_API_KEY,
    warm_token: !!process.env.WARM_TOKEN,
  };

  let database: 'supabase' | 'memory' = 'memory';
  let database_ok = true;
  if (supabaseEnabled()) {
    database = 'supabase';
    const { error } = await supabaseAdmin().from('profiles').select('id', { count: 'exact', head: true });
    database_ok = !error;
  }

  const ready = database === 'supabase' && database_ok && env.session_secret;
  return NextResponse.json({ ready, database, database_ok, ai: env.openai_api_key ? 'live' : 'fallback', env }, { headers: { 'cache-control': 'no-store' } });
}
