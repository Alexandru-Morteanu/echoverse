import type { Application, Campaign, Event, EventType, Label, Organizer } from '@/lib/types';

/**
 * Contracts: the deals an artist actually closed on the platform. A contract is an application with
 * status "accepted" and an agreed fee: either an organizer/label accepted the artist's application, or the
 * artist accepted an offer in the inbox (acceptOffer in lib/actions/inbox.ts records it the same way).
 * Nothing here is estimated.
 */
export interface Contract {
  id: string;
  title: string;
  counterpart: string;
  event_type: EventType | null; // null for label campaigns
  date: string; // event date, or the acceptance date for campaigns (YYYY-MM-DD)
  city: string | null;
  fee_eur: number;
  upcoming: boolean;
  href: string | null;
}

interface ContractSource {
  applications: Application[];
  events: Event[];
  organizers: Organizer[];
  campaigns: Campaign[];
  labels: Label[];
}

export function artistContracts(db: ContractSource, artistId: string, today: string): Contract[] {
  const out: Contract[] = [];
  for (const a of db.applications) {
    if (a.artist_id !== artistId || a.status !== 'accepted' || !a.proposed_fee_eur) continue;
    const event = a.event_id ? db.events.find((e) => e.id === a.event_id) : undefined;
    const campaign = a.campaign_id ? db.campaigns.find((c) => c.id === a.campaign_id) : undefined;
    if (!event && !campaign) continue;
    const date = (event?.date ?? a.created_at).slice(0, 10);
    out.push({
      id: a.id,
      title: event?.title ?? campaign!.title,
      counterpart: event
        ? (db.organizers.find((o) => o.id === event.organizer_id)?.name ?? '')
        : (db.labels.find((l) => l.id === campaign!.label_id)?.name ?? ''),
      event_type: event?.event_type ?? null,
      date,
      city: event?.city ?? null,
      fee_eur: a.proposed_fee_eur,
      upcoming: date >= today,
      href: event ? `/events/${event.id}` : null,
    });
  }
  return out.sort((x, y) => x.date.localeCompare(y.date));
}

export interface ContractTotals {
  earned: number; // contracts whose date has passed
  confirmed: number; // contracts still to come
  count: number;
  byMonth: { month: string; earned: number; confirmed: number }[]; // YYYY-MM, every month from the first to the last contract
  byType: { type: EventType | 'campaign'; total: number; count: number }[];
}

export function contractTotals(contracts: Contract[]): ContractTotals {
  const earned = contracts.filter((c) => !c.upcoming).reduce((s, c) => s + c.fee_eur, 0);
  const confirmed = contracts.filter((c) => c.upcoming).reduce((s, c) => s + c.fee_eur, 0);

  const byMonth: ContractTotals['byMonth'] = [];
  if (contracts.length) {
    const first = contracts[0]!.date.slice(0, 7);
    const last = contracts[contracts.length - 1]!.date.slice(0, 7);
    let [y, m] = first.split('-').map(Number) as [number, number];
    for (;;) {
      const key = `${y}-${String(m).padStart(2, '0')}`;
      const inMonth = contracts.filter((c) => c.date.startsWith(key));
      byMonth.push({
        month: key,
        earned: inMonth.filter((c) => !c.upcoming).reduce((s, c) => s + c.fee_eur, 0),
        confirmed: inMonth.filter((c) => c.upcoming).reduce((s, c) => s + c.fee_eur, 0),
      });
      if (key === last || byMonth.length > 36) break;
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    }
  }

  const types = new Map<EventType | 'campaign', { total: number; count: number }>();
  for (const c of contracts) {
    const k = c.event_type ?? 'campaign';
    const t = types.get(k) ?? { total: 0, count: 0 };
    t.total += c.fee_eur;
    t.count += 1;
    types.set(k, t);
  }
  const byType = [...types.entries()].map(([type, v]) => ({ type, ...v })).sort((a, b) => b.total - a.total);

  return { earned, confirmed, count: contracts.length, byMonth, byType };
}
