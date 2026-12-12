import { COMPONENT_LABELS, type ComponentKey, type Popularity } from '@/lib/scoring/popularity';

/** Popularity score in a ring coloured by the artist's primary genre, with the genre written under it. */
export function PopularityRing({ popularity, genre, color, size = 132 }: { popularity: Popularity; genre: string | null; color: string; size?: number }) {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const score = popularity.score;
  const pct = score === null ? 0 : Math.max(0, Math.min(score, 100)) / 100;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={stroke} />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
            style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center" role="img" aria-label={`Scor de popularitate ${score ?? 'necunoscut'} din 100`}>
          <span className="font-mono text-4xl font-bold tabular-nums leading-none text-fg">{score === null ? '—' : Math.round(score)}</span>
          <span className="mt-1 text-[10px] uppercase tracking-widest text-muted">popularitate</span>
        </div>
      </div>
      <span className="rounded-full px-3 py-1 text-xs font-semibold capitalize" style={{ color, backgroundColor: `${color}22`, border: `1px solid ${color}55` }}>
        {genre ?? 'gen necunoscut'}
      </span>
    </div>
  );
}

export function PopularityBreakdown({ popularity, color }: { popularity: Popularity; color: string }) {
  const keys = Object.keys(COMPONENT_LABELS) as ComponentKey[];
  return (
    <div className="min-w-0 flex-1 space-y-2">
      {popularity.level && <p className="text-sm text-fg">Nivel: <span className="font-semibold">{popularity.level}</span></p>}
      <ul className="space-y-1.5">
        {keys.map((k) => {
          const v = popularity.components[k];
          return (
            <li key={k} className="grid grid-cols-[4.5rem_1fr_2.5rem] items-center gap-2 text-xs">
              <span className="text-muted">{COMPONENT_LABELS[k]}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-line">
                {v !== null && <span className="block h-full rounded-full" style={{ width: `${v}%`, backgroundColor: color }} />}
              </span>
              <span className="text-right font-mono tabular-nums text-muted">{v === null ? '—' : Math.round(v)}</span>
            </li>
          );
        })}
      </ul>
      {popularity.missing.length > 0 && (
        <p className="text-xs text-subtle">
          Fără date pentru {popularity.missing.map((k) => COMPONENT_LABELS[k].toLowerCase()).join(', ')}; ponderile s-au reîmpărțit pe restul.
        </p>
      )}
    </div>
  );
}
