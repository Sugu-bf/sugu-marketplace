"use client";

import { ErrorFallback } from "@/components/ErrorFallback";

/** Error boundary of the messages pages: the header stays in place. */
export default function ChatError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorFallback {...props} />;
}
