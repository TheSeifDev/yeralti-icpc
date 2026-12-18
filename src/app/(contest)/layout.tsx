import type { ReactNode } from "react";
import { ContestNav } from "@/components/layout/contest-nav";

export default function ContestLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-mist text-ink">
      <ContestNav />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
    </div>
  );
}
