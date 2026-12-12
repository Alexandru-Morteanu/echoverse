'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { Event, Result } from '@/lib/types';
import { newId } from '@/lib/db/store';
import { insertRow } from '@/lib/db';
import { getMyOrganizer } from '@/lib/db/queries';
import { allPlaces, findPlace } from '@/lib/geo';

const EventSchema = z.object({
  title: z.string().trim().min(3, 'Title is too short'),
  description: z.string().nullable(),
  event_type: z.enum(['zilele_orasului', 'corporate', 'privat', 'club', 'festival']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
  city: z.string().min(1, 'Pick a city'),
  county: z.string(),
  address: z.string().nullable(),
  genres: z.array(z.string()),
  budget_total_eur: z.number().int().positive('Budget must be positive'),
  artists_needed: z.number().int().min(1, 'At least one artist'),
  audience: z.string().nullable(),
  requirements: z.string().nullable(),
  application_deadline: z.string().nullable(),
});

export async function createEvent(input: Omit<Event, 'id' | 'organizer_id' | 'status' | 'lat' | 'lng'>): Promise<Result<{ id: string }>> {
  const organizer = await getMyOrganizer();
  if (!organizer) return { ok: false, error: 'Only organizers can create events' };
  const parsed = EventSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const place = findPlace(parsed.data.city);
  if (!place) return { ok: false, error: 'Unknown city' };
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
