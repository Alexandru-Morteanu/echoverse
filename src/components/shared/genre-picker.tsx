'use client';

import { cn } from '@/lib/utils';

export const GENRES = ['pop', 'rock', 'indie', 'folk', 'populară', 'electronic', 'dance', 'trap', 'hip-hop', 'manele-pop', 'jazz'];

export function GenrePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {GENRES.map((g) => {
        const on = value.includes(g);
        return (
          <button
            type="button"
            key={g}
            onClick={() => onChange(on ? value.filter((x) => x !== g) : [...value, g])}
            className={cn('rounded-full border px-3 py-1 text-xs font-medium transition', on ? 'border-accent bg-accent/20 text-fg' : 'border-line text-muted hover:text-fg')}
          >
            {g}
          </button>
        );
      })}
    </div>
  );
}
