'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { Event, Result } from '@/lib/types';
import { newId } from '@/lib/db/store';
import { insertRow } from '@/lib/db';
import { getMyOrganizer } from '@/lib/db/queries';
import { allPlaces, findPlace } from '@/lib/geo';

const EventSchema = z.object({
  title: z.string().trim().min(3, 'Titlul este prea scurt'),
  description: z.string().nullable(),
  event_type: z.enum(['zilele_orasului', 'corporate', 'privat', 'club', 'festival']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data este invalidă'),
  city: z.string().min(1, 'Alege orașul'),
  county: z.string(),
  address: z.string().nullable(),
  genres: z.array(z.string()),
  budget_total_eur: z.number().int().positive('Bugetul trebuie să fie pozitiv'),
  artists_needed: z.number().int().min(1, 'Minim un artist'),
  audience: z.string().nullable(),
  requirements: z.string().nullable(),
  application_deadline: z.string().nullable(),
});

export async function createEvent(input: Omit<Event, 'id' | 'organizer_id' | 'status' | 'lat' | 'lng'>): Promise<Result<{ id: string }>> {
  const organizer = await getMyOrganizer();
  if (!organizer) return { ok: false, error: 'Doar organizatorii pot crea evenimente' };
  const parsed = EventSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const place = findPlace(parsed.data.city);
  if (!place) return { ok: false, error: 'Oraș necunoscut' };
  const id = newId();
  await insertRow('events', {
    ...parsed.data, id, organizer_id: organizer.id, status: 'open', city: place.city, county: place.county, lat: place.lat, lng: place.lng,
    genres: parsed.data.genres.map((g) => g.toLowerCase()),
  });
  revalidatePath('/', 'layout');
  return { ok: true, data: { id } };
}

export async function listPlaces(): Promise<{ city: string; county: string }[]> {
  return allPlaces()
    .map(({ city, county }) => ({ city, county }))
    .sort((a, b) => a.city.localeCompare(b.city, 'ro'));
}
