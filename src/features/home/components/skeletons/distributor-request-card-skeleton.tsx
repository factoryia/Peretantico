import { Skeleton } from "@/components/ui/skeleton";

export function DistributorRequestCardSkeleton() {
  return (
    <div className="flex overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
      <div className="flex w-[72px] shrink-0 flex-col items-center justify-center border-r border-orange-100 bg-orange-50 px-2 py-4">
        <Skeleton className="mb-1 h-3 w-8" />
        <Skeleton className="h-7 w-7" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-11 w-40 rounded-xl" />
      </div>
    </div>
  );
}

export function DistributorDashboardSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <DistributorRequestCardSkeleton key={i} />
      ))}
    </div>
  );
}
