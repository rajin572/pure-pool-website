"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Container from "@/components/ui/CustomUi/Container";
import SpinLoader from "@/components/ui/CustomUi/SpinLoader";
import { QuoteTermsModal } from "@/components/quotes/details/QuoteTermsModal";
import { getBaseUrl } from "@/helpers/config/envConfig";
import PaymentPlanSummary from "@/components/billing/PaymentPlanSummary";
import type { IInstalment, TPaymentPlan } from "@/service/BillingService/BillingServiceApi";
import type {
  IQuoteLineItem,
  IQuoteTerms,
} from "@/service/QuotesService/QuotesServiceApi";

/** `GET /quote-links/:token`: what the WhatsApp link shows before the customer signs in. */
interface ISharedQuote {
  id: string;
  number?: string;
  title?: string;
  kind: string;
  status: "SENT" | "ACCEPTED" | "DECLINED" | "EXPIRED";
  customerName?: string;
  poolName?: string;
  plan: {
    name: string;
    tagline?: string;
    inclusions?: string[];
    visitsPerYear?: number;
  } | null;
  items: IQuoteLineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  paymentPlan?: TPaymentPlan;
  instalments?: IInstalment[];
  currency: string;
  message?: string;
  sentAt?: string;
  validUntil?: string;
  terms: IQuoteTerms | null;
}

const eur = (n: number) => `€${(n || 0).toFixed(2)}`;
const day = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

const STATUS: Record<ISharedQuote["status"], { label: string; tone: string }> =
  {
    SENT: {
      label: "Waiting for your answer",
      tone: "bg-amber-50 text-amber-700",
    },
    ACCEPTED: { label: "Accepted", tone: "bg-emerald-50 text-emerald-700" },
    DECLINED: { label: "Declined", tone: "bg-zinc-100 text-zinc-600" },
    EXPIRED: { label: "Expired", tone: "bg-zinc-100 text-zinc-600" },
  };

/**
 * Client document, 22 December 2026: the office sends a quote by WhatsApp and the customer sees it
 * (and its PDF) before signing in. Accepting needs the account, so the button leads to sign-in and
 * then to the quote in the portal.
 */
export const SharedQuoteView: React.FC<{ token: string }> = ({ token }) => {
  const [quote, setQuote] = useState<ISharedQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [termsOpen, setTermsOpen] = useState(false);
  const pdfUrl = `${getBaseUrl()}/quote-links/${encodeURIComponent(token)}/pdf`;

  useEffect(() => {
    let alive = true;
    fetch(`${getBaseUrl()}/quote-links/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!alive) return;
        if (res.ok && body?.success) setQuote(body.data);
        else if (res.status === 404)
          setError(
            "This quote link is not valid any more. Ask Pure Pool for a new one.",
          );
        else if (res.status === 429)
          setError(
            "Too many tries. Please wait a few minutes and open the link again.",
          );
        else
          setError(
            body?.error?.message ||
              "We could not open this quote. Please try again later.",
          );
      })
      .catch(
        () =>
          alive &&
          setError(
            "We could not open this quote. Check your connection and try again.",
          ),
      );
    return () => {
      alive = false;
    };
  }, [token]);

  if (error)
    return (
      <>
        <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-sm" />
        <Container>
          <div className="py-24 max-w-lg mx-auto text-center flex flex-col items-center gap-4">
            <h1 className="text-2xl font-bold text-zinc-900">
              Quote not available
            </h1>
            <p className="text-zinc-600">{error}</p>
            <Link
              href="/contact"
              className="text-blue-600 font-semibold hover:underline"
            >
              Contact Pure Pool
            </Link>
          </div>
        </Container>
      </>
    );

  if (!quote)
    return (
      <>
        <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-sm" />
        <div className="py-32 flex justify-center">
          <SpinLoader />
        </div>
      </>
    );

  const status = STATUS[quote.status];
  const signIn = `/login?next=${encodeURIComponent(`/quotes/${quote.id}`)}`;

  return (
    <>
      <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-sm" />
      <Container>
        <div className="py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <span
                className={`self-start text-xs font-semibold px-3 py-1 rounded-full ${status.tone}`}
              >
                {status.label}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">
                {quote.title ||
                  (quote.plan ? `${quote.plan.name} plan` : "Your quote")}
              </h1>
              <p className="text-zinc-500 text-sm sm:text-base">
                {[
                  quote.number && `Quote ${quote.number}`,
                  quote.customerName,
                  quote.poolName,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            {quote.message && (
              <div className="p-5 bg-white rounded-2xl border border-gray-200 text-zinc-700 leading-relaxed whitespace-pre-wrap">
                {quote.message}
              </div>
            )}

            {quote.plan && (
              <div className="p-5 sm:p-6 bg-white rounded-2xl border border-gray-200 flex flex-col gap-3">
                <h2 className="text-lg font-bold text-zinc-900">
                  {quote.plan.name}
                  {quote.plan.tagline && (
                    <span className="font-normal text-zinc-500">
                      {" "}
                      · «{quote.plan.tagline}»
                    </span>
                  )}
                </h2>
                {!!quote.plan.visitsPerYear && (
                  <p className="text-zinc-600 text-sm">
                    {quote.plan.visitsPerYear} visits a year
                  </p>
                )}
                {!!quote.plan.inclusions?.length && (
                  <ul className="list-disc pl-5 text-zinc-600 text-sm flex flex-col gap-1">
                    {quote.plan.inclusions.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="p-5 sm:p-6 bg-white rounded-2xl border border-gray-200 flex flex-col gap-4">
              <h2 className="text-lg font-bold text-zinc-900">
                Quote breakdown
              </h2>
              <div className="flex flex-col">
                {quote.items.map((item, i) => (
                  <div
                    key={i}
                    className="py-3 flex justify-between gap-4 border-b border-gray-100"
                  >
                    <div className="flex flex-col">
                      <span className="text-zinc-900 font-medium">
                        {item.description}
                      </span>
                      <span className="text-zinc-500 text-xs">
                        {item.quantity} × {eur(item.unitPrice)}
                        {!!item.discount && (
                          <span className="text-emerald-600">
                            {" "}
                            · {item.discountPercent}% discount (−
                            {eur(item.discount)})
                          </span>
                        )}
                      </span>
                    </div>
                    <span className="text-zinc-900 font-semibold shrink-0">
                      {eur(item.total)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-1.5 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span>{eur(quote.subtotal)}</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>VAT {quote.taxRate}%</span>
                  <span>{eur(quote.taxAmount)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-gray-200 text-lg font-bold text-zinc-900">
                  <span>Total</span>
                  <span className="text-blue-600">{eur(quote.total)}</span>
                </div>
              </div>
              {quote.paymentPlan === "INSTALMENTS" && !!quote.instalments?.length && (
                <PaymentPlanSummary instalments={quote.instalments} money={eur} />
              )}
            </div>
          </div>

          <aside className="p-5 sm:p-6 bg-white rounded-2xl border border-gray-200 flex flex-col gap-4 lg:sticky lg:top-24">
            <div className="text-sm text-zinc-600 flex flex-col gap-1">
              <span>Sent: {day(quote.sentAt)}</span>
              <span>Valid until: {day(quote.validUntil)}</span>
            </div>
            {quote.status === "SENT" && (
              <Link
                href={signIn}
                className="h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center"
              >
                Sign in to accept
              </Link>
            )}
            {quote.status === "ACCEPTED" && (
              <Link
                href={signIn}
                className="h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center"
              >
                Sign in to see the next steps
              </Link>
            )}
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 rounded-full border border-gray-300 hover:bg-gray-50 text-zinc-900 font-semibold flex items-center justify-center"
            >
              Download PDF
            </a>
            {quote.terms && (
              <button
                type="button"
                onClick={() => setTermsOpen(true)}
                className="text-blue-600 text-sm font-semibold hover:underline cursor-pointer"
              >
                Read the terms and conditions
              </button>
            )}
            <p className="text-xs text-zinc-500">
              No account yet? Use the email the quote was sent to, or ask the
              Pure Pool office to set up your access.
            </p>
          </aside>
        </div>
        {quote.terms && (
          <QuoteTermsModal
            terms={quote.terms}
            open={termsOpen}
            onOpenChange={setTermsOpen}
          />
        )}
      </Container>
    </>
  );
};

export default SharedQuoteView;
