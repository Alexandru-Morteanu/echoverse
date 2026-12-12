import type { EventType } from '@/lib/types';
import { findPlace } from '@/lib/geo';
import verifiedArtists from '../../../data/radar/verified/artists.json';
import roster from '../../../data/radar/verified/global_records_roster.json';
import type { DB } from './store';
import { sid } from './ids';

/**
 * Loads RADAR's human-verified data (data/radar/verified/*.json) into the in-memory DB.
 * Mirrors scripts/radar/import.ts behaviour (PLAN.md §11 R6): upsert by slug, never touch claimed rows.
 */
export interface VerifiedArtist {
  slug: string;
  stage_name: string;
  genres: string[];
  city?: string | null;
  county?: string | null;
  appearances: { event_name: string; event_type: EventType; city: string; county?: string; date: string; source_url: string; source_name: string }[];
}

export function loadRadar(db: DB) {
  for (const v of verifiedArtists as VerifiedArtist[]) {
    if (db.artists.some((a) => a.slug === v.slug)) continue;
    const id = sid(`radar-${v.slug}`);
    db.artists.push({
      id, profile_id: null, slug: v.slug, stage_name: v.stage_name, bio: null, genres: v.genres.slice(0, 3),
      city: v.city ?? null, county: v.county ?? null, country: 'RO', debut_year: null,
      source: 'radar', claim_status: 'unclaimed', links: {}, created_at: '2026-12-12T00:00:00.000Z',
    });
    v.appearances.forEach((a, i) => {
      const p = findPlace(a.city);
      if (!p) {
        console.warn(`[radar] skipping appearance with unknown city "${a.city}" for ${v.slug}`);
        return;
      }
      db.appearances.push({
        id: sid(`radar-${v.slug}-app-${i}`), artist_id: id, event_name: a.event_name, event_type: a.event_type, city: p.city, county: p.county,
        lat: p.lat, lng: p.lng, date: a.date, source_url: a.source_url, source_name: a.source_name,
      });
    });
  }

  const gr = db.labels.find((l) => l.slug === 'global-records');
  if (gr) {
    db.label_roster = db.label_roster.filter((r) => r.label_id !== gr.id);
    (roster as string[]).forEach((name, i) => {
      const match = db.artists.find((a) => a.stage_name.toLowerCase() === name.toLowerCase());
      db.label_roster.push({ id: sid(`roster-gr-${i}`), label_id: gr.id, artist_name: name, artist_id: match?.id ?? null });
    });
  }
}
