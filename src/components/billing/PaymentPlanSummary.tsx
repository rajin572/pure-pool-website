import React from "react";
import { CalendarClock } from "lucide-react";
import type { IInstalment } from "@/service/BillingService/BillingServiceApi";

interface Props {
  instalments: IInstalment[];
  /** The page's own money formatting. */
  money: (n: number) => string;
  className?: string;
}

/** "Paid in 6 payments: €2545.00 when you sign, then 5 monthly payments of €509.00" plus the list. */
export const PaymentPlanSummary: React.FC<Props> = ({ instalments, money, className = "" }) => {
  if (instalments.length < 2) return null;
  const [first, ...rest] = [...instalments].sort((a, b) => a.number - b.number);
  const sameAmount = rest.every((i) => i.amount === rest[0].amount);
  const last = rest[rest.length - 1];

  return (
    <div className={`w-full p-4 rounded-xl bg-sky-50 border border-sky-100 flex flex-col gap-3 ${className}`}>
      <div className="flex items-start gap-2.5">
        <CalendarClock className="size-5 text-sky-600 shrink-0 mt-0.5" />
        <div className="text-sm text-zinc-700 leading-relaxed">
          <span className="font-bold text-zinc-900">Paid in {instalments.length} payments:</span>{" "}
          {money(first.amount)} when you sign, then {rest.length} monthly payments of {money(rest[0].amount)}
          {sameAmount ? "" : ` (the last one is ${money(last.amount)})`}.
        </div>
      </div>
      <ul className="flex flex-col gap-1 text-xs sm:text-sm text-zinc-600">
        {[first, ...rest].map((i) => (
          <li key={i.number} className="flex justify-between gap-3">
            <span>
              Payment {i.number} ·{" "}
              {i.number === 1 ? "when you sign" : `${i.number - 1} month${i.number === 2 ? "" : "s"} after your first payment`}
            </span>
            <span className="font-semibold text-zinc-900 shrink-0">{money(i.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="text-[11px] text-zinc-400">All amounts include VAT. We send each invoice a week before it is due.</p>
    </div>
  );
};

export default PaymentPlanSummary;
