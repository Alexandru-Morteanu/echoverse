'use client';

import dynamic from 'next/dynamic';
import type { MapPin } from './leaflet-map';

export type { MapPin };

const LeafletMap = dynamic(() => import('./leaflet-map'), {
  ssr: false,
  loading: () => <div className="skeleton h-full min-h-60 w-full rounded-2xl" />,
});

/** Reusable map (react-leaflet + OSM), loaded client-side only. */
export function EventMap({ pins, height = 360 }: { pins: MapPin[]; height?: number }) {
  return (
    <div style={{ height }}>
      <LeafletMap pins={pins} height={height} />
    </div>
  );
}
