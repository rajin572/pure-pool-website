import type { Metadata } from "next";
import { SharedQuoteView } from "@/components/quotes/shared/SharedQuoteView";

// A quote link sent by the office (WhatsApp). Personal: never indexed.
export const metadata: Metadata = {
  title: "Your quote | Pure Pool",
  robots: { index: false, follow: false },
};

export default async function SharedQuotePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <SharedQuoteView token={token} />;
}
