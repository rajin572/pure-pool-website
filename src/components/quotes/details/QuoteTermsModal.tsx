"use client";

import React from "react";
import ReusableModal from "@/components/ui/CustomUi/ReuseableModal";
import { IQuoteTerms } from "@/service/QuotesService/QuotesServiceApi";

interface QuoteTermsModalProps {
  terms: IQuoteTerms;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The service terms sent with the quote, in the company's own wording (Spanish), same text as in the quote PDF. */
export const QuoteTermsModal: React.FC<QuoteTermsModalProps> = ({ terms, open, onOpenChange }) => (
  <ReusableModal open={open} onOpenChange={onOpenChange} maxWidth="sm:max-w-[640px]" contentClassName="p-6 sm:p-8 rounded-3xl" showCloseButton={false} showXCloseButton={true}>
    <div className="w-full flex flex-col gap-5">
      <h2 className="text-zinc-900 text-2xl font-bold leading-8">Terms and conditions</h2>
      <div lang="es" className="w-full max-h-[60vh] overflow-y-auto pr-2 flex flex-col gap-4">
        {terms.clauses.map((clause) => (
          <section key={clause.title} className="flex flex-col gap-1.5">
            <h3 className="text-zinc-900 text-base font-semibold">{clause.title}</h3>
            {clause.paragraphs.map((text) => (
              <p key={text} className="text-zinc-600 text-sm sm:text-base leading-relaxed">{text}</p>
            ))}
          </section>
        ))}
      </div>
    </div>
  </ReusableModal>
);

export default QuoteTermsModal;
