const numberFmt = new Intl.NumberFormat('ro-RO');
const compactFmt = new Intl.NumberFormat('ro-RO', { notation: 'compact', maximumFractionDigits: 1 });

/** 12500 → "12.500 €" */
export function formatEur(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${numberFmt.format(Math.round(value))} €`;
}

export function formatEurRange(min: number, max: number): string {
  return `${numberFmt.format(min)}–${numberFmt.format(max)} €`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return numberFmt.format(value);
}

export function formatCompact(value: number): string {
  return compactFmt.format(value);
}

export function formatPct(value: number, digits = 1): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(digits).replace('.', ',')}%`;
}

/** All dates are shown in Romanian time, whatever the server's timezone (Vercel runs in UTC). */
const TZ = 'Europe/Bucharest';

/** "2027-08-14" → "14 august 2027" */
export function formatDate(iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return d.toLocaleDateString('ro-RO', { timeZone: TZ, ...(opts ?? { day: 'numeric', month: 'long', year: 'numeric' }) });
}

export function formatDateShort(iso: string): string {
  return formatDate(iso, { day: 'numeric', month: 'short' });
}

export function formatMonth(iso: string): string {
  return formatDate(iso, { month: 'short' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('ro-RO', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

/** Deterministic gradient for avatars (no photos of real people). */
export function avatarGradient(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
  const h2 = (h + 50) % 360;
  return `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${h2} 75% 40%))`;
}
