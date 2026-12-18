import { Suspense } from "react";
import { ProblemDetailClient } from "@/components/contest/problem-detail-client";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProblemDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-10 w-2/3 max-w-md" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-96 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        </div>
      }
    >
      <ProblemDetailClient />
    </Suspense>
  );
}
