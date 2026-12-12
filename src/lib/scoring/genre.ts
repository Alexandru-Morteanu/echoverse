/**
 * Primary genre family, ported from soundbridge-radar (radar/genre.py).
 * Each genre votes for its family; a compound genre belongs to its last word ("pop rock" → rock, "indie pop" → pop).
 * Genres listed first weigh more (n, n-1, …, 1).
 */

export const fold = (s: string | null | undefined) =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const FAMILIES: Record<string, string[]> = {
  pop: ['pop', 'synthpop', 'electropop', 'europop', 'kpop'],
  rock: ['rock', 'grunge', 'britpop'],
  'hip-hop': ['hip hop', 'hiphop', 'rap', 'trap', 'drill', 'grime'],
  'r&b': ['r b', 'rnb', 'rhythm and blues', 'soul', 'funk', 'neo soul'],
  electronic: ['electronic', 'electronica', 'house', 'techno', 'trance', 'edm', 'drum and bass', 'dubstep', 'minimal', 'deep house', 'electro'],
  dance: ['dance', 'eurodance', 'disco'],
  metal: ['metal', 'metalcore', 'deathcore'],
  punk: ['punk', 'hardcore'],
  'indie / alternative': ['indie', 'alternative', 'alternativ', 'shoegaze', 'post rock'],
  folk: ['folk', 'acoustic', 'singer songwriter', 'cantautor', 'cantautoare'],
  'muzică populară': ['populara', 'folclor', 'folklore', 'muzica populara', 'romanian folk'],
  manele: ['manele', 'manea'],
  lăutărească: ['lautareasca', 'lautari'],
  jazz: ['jazz', 'swing', 'blues'],
  latin: ['latin', 'reggaeton', 'salsa', 'bachata'],
  reggae: ['reggae', 'ska', 'dub'],
  classical: ['classical', 'clasica', 'opera', 'orchestral'],
  'ethno / world': ['world', 'etno', 'ethno', 'balkan'],
  country: ['country'],
};

/** "indie pop": indie is a qualifier, not the main family, when another family follows. */
const QUALIFIERS = new Set(['indie / alternative', 'dance', 'folk']);

/** Ring colour per family (readable on both the dark and the light theme). */
export const GENRE_COLORS: Record<string, string> = {
  pop: '#ec4899',
  rock: '#ef4444',
  'hip-hop': '#f59e0b',
  'r&b': '#a855f7',
  electronic: '#06b6d4',
  dance: '#3b82f6',
  metal: '#64748b',
  punk: '#84cc16',
  'indie / alternative': '#14b8a6',
  folk: '#65a30d',
  'muzică populară': '#ca8a04',
  manele: '#d946ef',
  lăutărească: '#b45309',
  jazz: '#6366f1',
  latin: '#f97316',
  reggae: '#22c55e',
  classical: '#a8a29e',
  'ethno / world': '#0d9488',
  country: '#a16207',
};
export const DEFAULT_GENRE_COLOR = '#9090a6';

export function familiesOf(genre: string): string[] {
  const text = ` ${fold(genre)} `;
  const hits: { end: number; length: number; family: string }[] = [];
  for (const [family, words] of Object.entries(FAMILIES)) {
    let best: { end: number; length: number } | null = null;
    for (const w of words) {
      let from = 0;
      for (;;) {
        const i = text.indexOf(` ${w} `, from);
        if (i < 0) break;
        const end = i + 1 + w.length;
        if (!best || end > best.end || (end === best.end && w.length > best.length)) best = { end, length: w.length };
        from = i + 1;
      }
    }
    if (best) hits.push({ ...best, family });
  }
  hits.sort((a, b) => b.end - a.end || b.length - a.length);
  const ordered = hits.map((h) => h.family);
  const main = ordered.filter((f) => !QUALIFIERS.has(f));
  const head = (main.length ? main : ordered).slice(0, 1);
  return [...head, ...ordered.filter((f) => !head.includes(f))];
}

export interface PrimaryGenre {
  primary: string | null;
  color: string;
  families: { family: string; votes: number }[];
}

export function primaryGenre(genres: string[]): PrimaryGenre {
  const votes = new Map<string, number>();
  const list = genres.map((g) => g.trim()).filter(Boolean);
  list.forEach((genre, i) => {
    const weight = list.length - i;
    const [head, ...others] = familiesOf(genre);
    if (!head) return;
    votes.set(head, (votes.get(head) ?? 0) + weight);
    for (const o of others) votes.set(o, (votes.get(o) ?? 0) + weight / 2); // secondary families get half
  });
  // Map keeps first-seen order, so ties go to the genre listed first (as in the radar).
  const ranking = [...votes.entries()].sort((a, b) => b[1] - a[1]);
  const primary = ranking[0]?.[0] ?? null;
  return {
    primary,
    color: (primary && GENRE_COLORS[primary]) || DEFAULT_GENRE_COLOR,
    families: ranking.map(([family, v]) => ({ family, votes: Math.round(v * 100) / 100 })),
  };
}
