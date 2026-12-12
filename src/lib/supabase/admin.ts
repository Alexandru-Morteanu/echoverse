import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase clients (server only).
 * - admin: service role, bypasses RLS. Used only AFTER the server has checked the session
 *   (PLAN.md §14 fallback). Never import this in client code.
 * - anon: used to verify email/password with Supabase Auth.
 */
export const supabaseEnabled = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

let admin: SupabaseClient | null = null;
let anon: SupabaseClient | null = null;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

export function supabaseAdmin(): SupabaseClient {
  admin ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, opts);
  return admin;
}

export function supabaseAnon(): SupabaseClient {
  anon ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!, opts);
  return anon;
}
