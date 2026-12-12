import { Sparkles, FlaskConical, Globe, BadgeCheck } from 'lucide-react';
import type { Artist, ArtistSource } from '@/lib/types';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';

export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge tone="neutral" className={className} title="Fictional entity, created for the demo">
      <FlaskConical className="size-3" /> Demo data
    </Badge>
  );
}

export function RadarBadge({ className }: { className?: string }) {
  return (
    <Badge tone="info" className={className} title="Profile built automatically from public sources">
      <Globe className="size-3" /> Unclaimed profile · public data
    </Badge>
  );
}

export function ClaimedBadge({ className }: { className?: string }) {
  return (
    <Badge tone="good" className={className}>
      <BadgeCheck className="size-3" /> Verified profile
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
  return <span className={cn('ml-1 rounded bg-warn/10 px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-warn', className)}>estimate</span>;
}

export function AiMarker({ className, cached }: { className?: string; cached?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1 text-[11px] font-medium text-accent-soft', className)} title={cached ? 'From cache' : undefined}>
      <Sparkles className="size-3" /> AI-generated
    </span>
  );
}

export function ScorePill({ score, className }: { score: number; className?: string }) {
  const tone = score >= 75 ? 'text-good border-good/30 bg-good/10' : score >= 55 ? 'text-accent-soft border-accent/30 bg-accent/10' : 'text-warn border-warn/30 bg-warn/10';
  return (
    <div className={cn('flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border', tone, className)}>
      <span className="text-lg leading-none font-bold">{score}</span>
      <span className="text-[9px] uppercase tracking-wider opacity-70">match</span>
    </div>
  );
}
