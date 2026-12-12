import type { MetadataRoute } from 'next';
import { getDb } from '@/lib/db';
import { siteUrl } from '@/lib/site';

// Read at request time: the list follows the live database, not the build.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const db = await getDb();
  return [
    { url: base, priority: 1 },
    { url: `${base}/login`, priority: 0.3 },
    { url: `${base}/register`, priority: 0.5 },
    ...db.artists.map((a) => ({ url: `${base}/artists/${a.slug}`, priority: 0.7 })),
    ...db.labels.map((l) => ({ url: `${base}/labels/${l.slug}`, priority: 0.6 })),
    ...db.events.map((e) => ({ url: `${base}/events/${e.id}`, priority: 0.6 })),
  ];
}
