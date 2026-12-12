import type { Artist, ArtistSource } from '@/lib/types';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';

/* Quiet text labels. "Demo data" and "estimate" must stay visible for the jury (PLAN.md §2). */

export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge tone="neutral" className={className} title="Fictional entity, created for the demo">
      Demo data
    </Badge>
  );
}

export function RadarBadge({ className }: { className?: string }) {
  return (
    <Badge tone="info" className={className} title="Profile built automatically from public sources">
      Unclaimed · public data
    </Badge>
  );
}

export function ClaimedBadge({ className }: { className?: string }) {
  return (
    <Badge tone="good" className={className}>
      Verified
    </Badge>
  );
}

export function SourceBadge({ artist, className }: { artist: Pick<Artist, 'source' | 'claim_status'>; className?: string }) {
  const map: Record<ArtistSource, React.ReactNode> = {
    demo: <DemoBadge className={className} />,
    radar: artist.claim_status === 'claimed' ? <ClaimedBadge className={className} /> : <RadarBadge className={className} />,
    self: null, // registered on the platform: nothing to verify, so no badge
  };
  return <>{map[artist.source]}</>;
}

export function EstimateTag({ className }: { className?: string }) {
  return <span className={cn('ml-1.5 font-mono text-[10px] font-normal uppercase tracking-[0.14em] text-subtle', className)}>estimate</span>;
}

export function AiMarker({ className, cached }: { className?: string; cached?: boolean }) {
  return (
    <span className={cn('inline-flex items-center font-mono text-[10px] uppercase tracking-[0.14em] text-subtle', className)} title={cached ? 'From cache' : undefined}>
      AI-generated
    </span>
  );
}

export function ScorePill({ score, className }: { score: number; className?: string }) {
  return (
    <div className={cn('flex shrink-0 flex-col items-end leading-none', className)}>
      <span className="text-lg font-semibold tabular-nums">{score}</span>
      <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-subtle">match</span>
    </div>
  );
}
