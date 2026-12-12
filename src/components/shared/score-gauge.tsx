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
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--color-line)" strokeWidth="6" strokeLinecap="round" />
        <path
          d="M20 100 A80 80 0 0 1 180 100"
          fill="none"
          stroke="var(--color-fg)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <span className="text-4xl font-semibold tracking-tight tabular-nums">{score}</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">{label}</span>
      </div>
    </div>
  );
}
