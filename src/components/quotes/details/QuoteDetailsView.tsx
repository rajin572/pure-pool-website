"use client";

import SpinLoader from "@/components/ui/CustomUi/SpinLoader";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import Container from "@/components/ui/CustomUi/Container";
import { QuoteRecord, getQuoteDetail, respondToQuote } from "@/service/QuotesService/QuotesServiceApi";
import QuoteHeader from "./QuoteHeader";
import QuoteStatusBanner from "./QuoteStatusBanner";
import QuoteBreakdownCard from "./QuoteBreakdownCard";
import QuotePhotosCard from "./QuotePhotosCard";
import QuoteTechnicianNotesCard from "./QuoteTechnicianNotesCard";
import QuoteNextStepsCard from "./QuoteNextStepsCard";
import QuoteSummarySidebar from "./QuoteSummarySidebar";
import DeclineQuoteModal from "./DeclineQuoteModal";

interface QuoteDetailsViewProps {
  quoteId: string;
}

export const QuoteDetailsView: React.FC<QuoteDetailsViewProps> = ({ quoteId }) => {
  const [quote, setQuote] = useState<QuoteRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDeclineModalOpen, setIsDeclineModalOpen] = useState(false);
  const [isDeclining, setIsDeclining] = useState(false);

  const refresh = async () => {
    const res = await getQuoteDetail(quoteId);
    if (res.success) setQuote(res.data);
    else setLoadError(res.error.message);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await getQuoteDetail(quoteId);
      if (cancelled) return;
      if (res.success) setQuote(res.data);
      else setLoadError(res.error.message);
    })();
    return () => {
      cancelled = true;
    };
  }, [quoteId]);

  if (loadError) {
    // A quote the office is re-pricing is hidden from the customer, so the API answers "not found".
    return (
      <main className="w-full min-h-screen bg-[#F9FAFB] flex flex-col">
        <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-xs" />
        <div className="w-full flex-1 flex items-center justify-center px-6 py-20">
          <div className="max-w-md w-full p-8 bg-white rounded-2xl border border-gray-200 shadow-2xs flex flex-col items-center text-center gap-3">
            <h1 className="text-zinc-900 text-xl font-bold">This quote is not available right now</h1>
            <p className="text-zinc-600 text-sm sm:text-base font-medium leading-relaxed">
              {loadError}. If we are updating your quote, we will notify you as soon as the new version is ready.
            </p>
            <Link
              href="/quotes"
              className="mt-2 px-6 py-3 bg-gradient-to-br from-sky-500 to-blue-600 text-white text-sm font-bold rounded-xl"
            >
              Back to quotes
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!quote) {
    return <div className="w-full min-h-screen flex items-center justify-center"><SpinLoader /></div>;
  }

  const handleConfirmDecline = async (reason: string, notes?: string) => {
    setIsDeclining(true);
    const res = await respondToQuote(quote._id, false, reason, notes);
    setIsDeclining(false);
    if (!res.success) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Quote declined. You can reopen it any time.");
    setIsDeclineModalOpen(false);
    setQuote(res.data.quote);
  };

  return (
    <main className="w-full min-h-screen bg-[#F9FAFB] flex flex-col">
      <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-xs" />

      <div className="w-full py-8 sm:py-12">
        <Container>
          <div className="w-full flex flex-col gap-6 sm:gap-8">
            <QuoteHeader quote={quote} />

            <QuoteStatusBanner quote={quote} />

            <div className="w-full flex flex-col lg:flex-row items-start gap-6 lg:gap-8">
              <div className="w-full flex-1 flex flex-col gap-6 max-w-full lg:max-w-[840px]">
                <QuoteBreakdownCard quote={quote} />
                <QuotePhotosCard photos={quote.photos} />
                <QuoteTechnicianNotesCard quote={quote} />
                {quote.status !== "CANCELLED" && <QuoteNextStepsCard quote={quote} />}
              </div>

              <QuoteSummarySidebar quote={quote} onOpenDeclineModal={() => setIsDeclineModalOpen(true)} onRefresh={refresh} />
            </div>
          </div>
        </Container>
      </div>

      <DeclineQuoteModal
        open={isDeclineModalOpen}
        onOpenChange={setIsDeclineModalOpen}
        validUntil={quote.validUntil ? new Date(quote.validUntil).toLocaleDateString() : undefined}
        isSubmitting={isDeclining}
        onConfirmDecline={handleConfirmDecline}
      />
    </main>
  );
};

export default QuoteDetailsView;
