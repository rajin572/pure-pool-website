import React from "react";
import Link from "next/link";
import type { ContractRecord } from "@/service/ContractsService/ContractsServiceApi";
import type { IInstalment } from "@/service/BillingService/BillingServiceApi";

const money = (n: number, currency = "EUR") => new Intl.NumberFormat("en-IE", { style: "currency", currency }).format(n || 0);
const day = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString() : "—");

const TONE = {
  paid: "text-emerald-700 bg-emerald-50 border border-emerald-300",
  due: "text-amber-700 bg-amber-50 border border-amber-300",
  overdue: "text-red-700 bg-red-50 border border-red-200",
  upcoming: "text-gray-700 bg-gray-100 border border-gray-300",
};

interface Row {
  label: string;
  tone: keyof typeof TONE;
  /** When it is due (or was paid). */
  when: string;
  /** Invoice to open and pay, when there is one waiting. */
  payInvoiceId?: string;
}

/** Where one payment of the plan stands, in the customer's words. */
const rowFor = (i: IInstalment, contract: ContractRecord): Row => {
  const inv = i.invoiceId && typeof i.invoiceId === "object" ? i.invoiceId : null;
  if (inv?.status === "PAID") return { label: "Paid", tone: "paid", when: `Paid on ${day(inv.paidAt)}` };
  if (inv?.status === "VOID") return { label: "Cancelled", tone: "upcoming", when: "This payment was cancelled" };
  if (inv?.status === "ISSUED") {
    const dueAt = inv.dueAt || i.dueAt;
    const overdue = !!dueAt && new Date(dueAt) < new Date();
    return overdue
      ? { label: "Overdue", tone: "overdue", when: `Was due ${day(dueAt)}`, payInvoiceId: inv._id }
      : { label: dueAt ? `Due ${day(dueAt)}` : "Due now", tone: "due", when: dueAt ? `Due ${day(dueAt)}` : "Ready to pay", payInvoiceId: inv._id };
  }
  // No invoice yet.
  if (i.number === 1)
    return { label: contract.status === "AWAITING_SIGNATURE" ? "When you sign" : "Upcoming", tone: "upcoming", when: "When you sign the contract" };
  return {
    label: "Upcoming",
    tone: "upcoming",
    when: i.dueAt ? `Due ${day(i.dueAt)}` : "After your first payment",
  };
};

/** Payment plan of a contract: one payment, or the schedule of a plan paid in instalments. */
export const ContractPaymentPlan: React.FC<{ contract: ContractRecord }> = ({ contract }) => {
  const instalments = [...(contract.instalments ?? [])].sort((a, b) => a.number - b.number);
  const inInstalments = contract.paymentPlan === "INSTALMENTS" && instalments.length > 1;

  if (!inInstalments) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col gap-2 shadow-2xs">
        <h2 className="text-zinc-900 text-lg font-bold">Payment</h2>
        <p className="text-sm text-zinc-700">
          One payment of <span className="font-semibold">{money(contract.lockedPrice, contract.currency)}</span>, including VAT.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col gap-4 shadow-2xs">
      <div>
        <h2 className="text-zinc-900 text-lg font-bold">Payment plan</h2>
        <p className="text-sm text-zinc-600 mt-1">
          {money(contract.lockedPrice, contract.currency)} in {instalments.length} payments: {money(instalments[0].amount, contract.currency)} when you sign, then{" "}
          {instalments.length - 1} monthly payments. Each invoice is sent a week before it is due.
        </p>
      </div>
      <ul className="flex flex-col">
        {instalments.map((i) => {
          const row = rowFor(i, contract);
          return (
            <li key={i.number} className="py-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-zinc-900">
                  Payment {i.number} of {instalments.length} · {money(i.amount, contract.currency)}
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">{row.when}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold ${TONE[row.tone]}`}>{row.label}</span>
                {row.payInvoiceId && (
                  <Link href={`/invoices?invoice=${row.payInvoiceId}`} className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                    View &amp; pay
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-zinc-400">All amounts include VAT.</p>
    </div>
  );
};

export default ContractPaymentPlan;
