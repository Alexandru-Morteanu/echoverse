'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { useEffect } from 'react';

export interface MapPin {
  id: string;
  lat: number;
  lng: number;
  title: string;
  lines?: string[];
  href?: string;
  hrefLabel?: string;
  external?: boolean;
  color?: string;
}

const icon = (color: string) =>
  L.divIcon({
    className: '',
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:${color};border:3px solid var(--color-bg);box-shadow:0 0 0 2px ${color}66,0 4px 12px rgba(0,0,0,.5)"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
  });

function FitBounds({ pins }: { pins: MapPin[] }) {
  const map = useMap();
  useEffect(() => {
    if (pins.length === 0) return;
    if (pins.length === 1) {
      map.setView([pins[0]!.lat, pins[0]!.lng], 9);
      return;
    }
    map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), { padding: [36, 36], maxZoom: 9 });
  }, [map, pins]);
  return null;
}

export default function LeafletMap({ pins, height = 360 }: { pins: MapPin[]; height?: number }) {
  // Group pins on identical coordinates with a small offset so all stay clickable.
  const seen = new Map<string, number>();
  const placed = pins.map((p) => {
    const k = `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`;
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    return n === 0 ? p : { ...p, lat: p.lat + 0.03 * Math.sin(n * 2.1), lng: p.lng + 0.04 * Math.cos(n * 2.1) };
  });
  return (
    <div className="overflow-hidden rounded-2xl border border-line" style={{ height }}>
      <MapContainer center={[45.9432, 24.9668]} zoom={6} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitBounds pins={placed} />
        {placed.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={icon(p.color ?? '#e0525f')}>
            <Popup>
              <strong>{p.title}</strong>
              {p.lines?.map((l, i) => <div key={i} style={{ color: 'var(--color-muted)' }}>{l}</div>)}
              {p.href && (
                <div style={{ marginTop: 4 }}>
                  <a href={p.href} target={p.external ? '_blank' : undefined} rel={p.external ? 'noopener noreferrer' : undefined}>
                    {p.hrefLabel ?? 'Detalii'} →
                  </a>
                </div>
              )}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
