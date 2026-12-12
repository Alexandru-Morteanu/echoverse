'use client';

import type { Appearance } from '@/lib/types';
import { EVENT_TYPE_COLOR } from '@/lib/event-colors';
import { EVENT_TYPE_LABEL } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { EventMap } from './event-map';

/** Map of an artist's public appearances (RADAR owns; PLAN.md §9.6). */
export function AppearancesMap({ appearances, height = 320 }: { appearances: Appearance[]; height?: number }) {
  const isDemo = (a: Appearance) => a.source_name === 'Date demonstrative';
  return (
    <EventMap
      height={height}
      pins={appearances.map((a) => ({
        id: a.id,
        lat: a.lat,
        lng: a.lng,
        title: a.event_name,
        lines: [`${EVENT_TYPE_LABEL[a.event_type]} · ${formatDate(a.date)}`, `${a.city}, ${a.county}`],
        href: isDemo(a) ? undefined : a.source_url,
        hrefLabel: `Sursa: ${a.source_name}`,
        external: true,
        color: EVENT_TYPE_COLOR[a.event_type],
      }))}
    />
  );
}
