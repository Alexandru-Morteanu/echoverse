import type { Trajectory } from '@/lib/types';
import { TRAJECTORY_LABEL } from '@/lib/scoring/growth';
import { Badge } from '@/components/ui';

const TRAJ_TONE: Record<Trajectory, 'good' | 'accent' | 'info' | 'bad'> = {
  in_crestere: 'good',
  emergent: 'accent',
  consacrat: 'info',
  in_scadere: 'bad',
};

export function TrajectoryBadge({ trajectory }: { trajectory: Trajectory }) {
  return <Badge tone={TRAJ_TONE[trajectory]}>{trajectory === 'in_crestere' ? '↗ ' : trajectory === 'in_scadere' ? '↘ ' : ''}{TRAJECTORY_LABEL[trajectory]}</Badge>;
}

/** Semi-circle gauge, 0–100. */
export function ScoreGauge({ score, size = 180, label = 'Growth Score' }: { score: number; size?: number; label?: string }) {
  const r = 80;
  const c = Math.PI * r;
  const pct = Math.max(0, Math.min(100, score)) / 100;
  return (
    <div className="relative" style={{ width: size, height: size * 0.62 }}>
      <svg viewBox="0 0 200 120" className="h-full w-full">
        <defs>
          <linearGradient id="gauge" x1="0" x2="1">
            <stop offset="0%" stopColor="#7f1520" />
            <stop offset="100%" stopColor="var(--color-accent-soft)" />
          </linearGradient>
        </defs>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--color-line)" strokeWidth="14" strokeLinecap="round" />
        <path
          d="M20 100 A80 80 0 0 1 180 100"
          fill="none"
          stroke="url(#gauge)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <span className="text-4xl font-bold tracking-tight">{score}</span>
        <span className="text-[11px] uppercase tracking-wider text-muted">{label}</span>
      </div>
    </div>
  );
}
