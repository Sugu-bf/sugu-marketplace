import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketplaceHeader, HeaderSkeleton } from "@/features/header";
import { isComingSoon } from "@/lib/coming-soon";

export const metadata: Metadata = {};

/**
 * Chat layout — the messages pages fill the screen under the marketplace
 * header: no announcement bar, newsletter or footer, and the page itself
 * never scrolls (the conversation list and the thread scroll inside).
 * In the (main) layout the chat was sized against a guessed header height
 * and the header overlapped the messages.
 */
export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // ── Coming Soon bypass — skip marketplace chrome ──────────
  if (isComingSoon()) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Suspense fallback={<HeaderSkeleton />}>
        <MarketplaceHeader />
      </Suspense>
      <main className="relative min-h-0 flex-1">{children}</main>
    </div>
  );
}
