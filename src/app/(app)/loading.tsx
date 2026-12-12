import { Skeleton } from '@/components/ui';

export default function AppLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="mb-4 h-3 w-28" />
      <Skeleton className="mb-12 h-10 w-72 max-w-full" />
      <Skeleton className="mb-12 h-7 w-96 max-w-full" />
      <div className="space-y-6 border-t border-line pt-6">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}
      </div>
    </div>
  );
}
