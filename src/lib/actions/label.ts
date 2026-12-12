'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { ApplicationStatus, Campaign, Result } from '@/lib/types';
import { newId } from '@/lib/db/store';
import { getDb, insertRow, updateRows } from '@/lib/db';
import { getMyLabel, getMyOrganizer } from '@/lib/db/queries';

const CampaignSchema = z.object({
  title: z.string().trim().min(3, 'Titlul este prea scurt'),
  description: z.string().nullable(),
  genres: z.array(z.string()).min(1, 'Alege cel puțin un gen'),
  requirements: z.string().nullable(),
  budget_min_eur: z.number().int().nonnegative().nullable(),
  budget_max_eur: z.number().int().nonnegative().nullable(),
  deadline: z.string().nullable(),
});

export async function createCampaign(input: Omit<Campaign, 'id' | 'label_id' | 'status'>): Promise<Result> {
  const label = await getMyLabel();
  if (!label) return { ok: false, error: 'Doar casele de discuri pot crea campanii' };
  const parsed = CampaignSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const d = parsed.data;
  if (d.budget_min_eur !== null && d.budget_max_eur !== null && d.budget_min_eur > d.budget_max_eur)
    return { ok: false, error: 'Bugetul minim nu poate depăși bugetul maxim' };
  await insertRow('campaigns', { id: newId(), label_id: label.id, status: 'open', ...d, genres: d.genres.map((g) => g.toLowerCase()) });
  revalidatePath('/', 'layout');
  return { ok: true };
}

/** Shared by labels and organizers (PLAN.md §7.2). */
export async function setApplicationStatus(input: { applicationId: string; status: ApplicationStatus }): Promise<Result> {
  const db = await getDb();
  const app = db.applications.find((a) => a.id === input.applicationId);
  if (!app) return { ok: false, error: 'Aplicația nu există' };
  const [label, organizer] = await Promise.all([getMyLabel(), getMyOrganizer()]);
  const ownsEvent = !!organizer && !!app.event_id && db.events.some((e) => e.id === app.event_id && e.organizer_id === organizer.id);
  const ownsCampaign = !!label && !!app.campaign_id && db.campaigns.some((c) => c.id === app.campaign_id && c.label_id === label.id);
  if (!ownsEvent && !ownsCampaign) return { ok: false, error: 'Nu ai acces la această aplicație' };
  await updateRows('applications', { id: app.id }, { status: input.status });
  revalidatePath('/', 'layout');
  return { ok: true };
}
