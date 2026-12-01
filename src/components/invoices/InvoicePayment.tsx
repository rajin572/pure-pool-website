"use client";

import React, { useState } from "react";
import { loadStripe } from "@stripe/stripe-js/pure";
import type { Stripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { createPaymentIntent } from "@/service/BillingService/BillingServiceApi";
import { errorMessage } from "@/lib/apiRequest";

const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
/** No publishable key = card payment is off. */
export const CARD_PAYMENTS_ENABLED = !!PUBLISHABLE_KEY;

let stripePromise: Promise<Stripe | null> | null = null;
/** Stripe.js is loaded on the first Pay click; a failed load can be retried. */
const getStripe = () =>
  (stripePromise ??= loadStripe(PUBLISHABLE_KEY as string).catch((e) => {
    stripePromise = null;
    throw e;
  }));

const BUTTON =
  "w-full h-11 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default";

interface InvoicePaymentProps {
  invoiceId: string;
  amountLabel: string;
  /** true while the card is being confirmed: the dialog must stay open */
  onBusyChange: (busy: boolean) => void;
  /** Stripe accepted the payment. The invoice turns PAID later, when the backend gets the Stripe webhook. */
  onSubmitted: () => void;
}

export const InvoicePayment: React.FC<InvoicePaymentProps> = ({ invoiceId, amountLabel, onBusyChange, onSubmitted }) => {
  const [checkout, setCheckout] = useState<{ stripe: Stripe; clientSecret: string } | null>(null);
  const [starting, setStarting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finish = () => {
    setSubmitted(true);
    onSubmitted();
  };

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      const res = await createPaymentIntent(invoiceId);
      if (!res.success) return setError(errorMessage(res));
      const stripe = await getStripe();
      if (!stripe) throw new Error("Stripe unavailable");
      const { clientSecret } = res.data;
      // already paid on Stripe's side but not confirmed to us yet: never ask for the card again
      const { paymentIntent } = await stripe.retrievePaymentIntent(clientSecret);
      if (paymentIntent?.status === "succeeded" || paymentIntent?.status === "processing") return finish();
      setCheckout({ stripe, clientSecret });
    } catch {
      setError("Could not load the card form. Check your connection and try again.");
    } finally {
      setStarting(false);
    }
  };

  if (submitted)
    return (
      <p role="status" className="text-sm text-sky-800 bg-sky-50 border border-sky-200 rounded-xl p-3">
        Payment sent. This invoice will show as Paid once the payment is confirmed.
      </p>
    );

  if (checkout)
    return (
      <Elements stripe={checkout.stripe} options={{ clientSecret: checkout.clientSecret }}>
        <CardForm amountLabel={amountLabel} onBusyChange={onBusyChange} onSubmitted={finish} />
      </Elements>
    );

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={start} disabled={starting} className={BUTTON}>
        {starting ? "Please wait…" : `Pay ${amountLabel}`}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

function CardForm({ amountLabel, onBusyChange, onSubmitted }: Omit<InvoicePaymentProps, "invoiceId">) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    setPaying(true);
    onBusyChange(true);
    setError(null);
    const result = await stripe.confirmPayment({
      elements,
      // only used by methods that leave the page (some bank payments)
      confirmParams: { return_url: `${window.location.origin}/invoices` },
      redirect: "if_required",
    });
    setPaying(false);
    onBusyChange(false);
    if (result.error) return setError(result.error.message || "The payment did not go through.");
    const status = result.paymentIntent?.status;
    if (status === "succeeded" || status === "processing") return onSubmitted();
    setError("The payment was not completed. Please try again.");
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <PaymentElement onReady={() => setReady(true)} onLoadError={(e) => setError(e.error.message || "Could not load the card form.")} />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button type="submit" disabled={!stripe || !ready || paying} className={BUTTON}>
        {paying ? "Processing…" : `Pay ${amountLabel}`}
      </button>
    </form>
  );
}

export default InvoicePayment;
