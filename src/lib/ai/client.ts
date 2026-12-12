import 'server-only';
import OpenAI from 'openai';
import type { z } from 'zod';
import { cacheGet, cacheKey, cacheSet } from './cache';

/**
 * OpenAI wrapper (PLAN.md §11 B2-2, §12): JSON output, zod validation, 20 s timeout, 1 retry, cache first.
 * Returns null when AI is unavailable (no key, cache_only miss, timeout, invalid output) → caller uses its fallback.
 */
const SYSTEM = [
  'You are the assistant of SoundBridge, a platform for the Romanian music industry.',
  'Write ONLY in English. Keep Romanian proper names (people, places, events) as they are.',
  'NEVER invent numbers: use only the numbers given in the input.',
  'Always reply with a single valid JSON object and no text outside it.',
].join(' ');

let client: OpenAI | null = null;
const getClient = () => {
  if (!process.env.OPENAI_API_KEY) return null;
  client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 20_000, maxRetries: 1 });
  return client;
};
export const aiModel = () => process.env.OPENAI_MODEL || 'gpt-4.1-mini';
export const cacheOnly = () => process.env.AI_CACHE_MODE === 'cache_only';

export async function aiJson<T>(opts: {
  kind: string;
  input: unknown;
  instructions: string;
  schema: z.ZodType<T>;
}): Promise<{ data: T; cached: boolean } | null> {
  const key = cacheKey(opts.kind, opts.input);
  const hit = await cacheGet(key);
  if (hit !== undefined) {
    const parsed = opts.schema.safeParse(hit);
    if (parsed.success) return { data: parsed.data, cached: true };
  }
  if (cacheOnly()) return null;
  const c = getClient();
  if (!c) return null;

  try {
    const res = await c.chat.completions.create({
      model: aiModel(),
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: `${opts.instructions}\n\nINPUT (JSON):\n${JSON.stringify(opts.input)}` },
      ],
    });
    const text = res.choices[0]?.message?.content;
    if (!text) return null;
    const parsed = opts.schema.safeParse(JSON.parse(text));
    if (!parsed.success) {
      console.warn(`[ai] ${opts.kind}: invalid output`, parsed.error.issues[0]);
      return null;
    }
    await cacheSet(key, opts.kind, parsed.data, aiModel());
    return { data: parsed.data, cached: false };
  } catch (err) {
    console.warn(`[ai] ${opts.kind}: request failed`, err instanceof Error ? err.message : err);
    return null;
  }
}
