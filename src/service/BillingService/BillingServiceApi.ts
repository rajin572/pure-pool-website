import { get, post } from "@/lib/apiRequest";

export type TInvoiceKind = "INSTALLATION" | "REPAIR" | "REPAIR_DEPOSIT" | "REPAIR_BALANCE" | "EXTRA" | "RENEWAL" | "INSTALMENT" | "MANUAL";
export type TPaymentPlan = "SINGLE" | "INSTALMENTS";

/**
 * One payment of a plan paid in instalments (quotes and contracts). `amount` includes VAT, `net` does not.
 * The rest is only on contracts: `invoiceId` is populated on the detail endpoint (a bare id or null on the list).
 */
export interface IInstalment {
  number: number;
  percent: number;
  amount: number;
  net: number;
  dueAt?: string | null;
  issuedAt?: string | null;
  invoiceId?: { _id: string; number?: string; status: "ISSUED" | "PAID" | "VOID"; total: number; dueAt?: string | null; paidAt?: string | null } | string | null;
}

/** Plain-English label of what an invoice is for, from its kind (the backend's `whatFor` has no value for instalments). */
export const invoicePurposeLabel = (inv: Pick<InvoiceRecord, "kind" | "whatFor">) =>
  inv.kind === "INSTALMENT" ? "Plan instalment" : inv.whatFor.replace("_", " ");

/** "Payment 2 of 6" when the invoice is one payment of a plan, otherwise null. */
export const instalmentLabel = (inv: Pick<InvoiceRecord, "instalmentNumber" | "instalmentCount">) =>
  inv.instalmentNumber && inv.instalmentCount ? `Payment ${inv.instalmentNumber} of ${inv.instalmentCount}` : null;
export type TInvoiceStatus = "ISSUED" | "PAID" | "VOID";
export type TInvoiceDisplayStatus = "WAITING" | "OVERDUE" | "PAID" | "VOID";
export type TInvoiceWhatFor = "YEARLY_PLAN" | "REPAIR" | "EXTRA_WORK";

export interface IInvoiceLineItem {
  description: string;
  details?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface IInvoiceEvent {
  type: "ISSUED" | "VIEWED" | "REMINDER_SENT" | "PAID" | "VOIDED";
  at: string;
  note?: string;
}

/** `Invoice`, customer-visible fields (DRAFT invoices never reach the customer). */
export interface InvoiceRecord {
  _id: string;
  number: string;
  poolId: { _id: string; name: string } | string | null;
  kind: TInvoiceKind;
  whatFor: TInvoiceWhatFor;
  /** Set when the invoice is one payment of a plan paid in instalments (also on the first payment). */
  instalmentNumber?: number | null;
  instalmentCount?: number | null;
  status: TInvoiceStatus;
  displayStatus: TInvoiceDisplayStatus;
  daysLate: number;
  balanceDue: number;
  lineItems: IInvoiceLineItem[];
  subtotal: number;
  taxAmount: number;
  total: number;
  currency: string;
  issuedAt?: string | null;
  dueAt?: string | null;
  paidAt?: string | null;
  notes?: string;
  events: IInvoiceEvent[];
}

export interface IInvoiceListCounts {
  all: number;
  paid: number;
  waiting: number;
  overdue: number;
  outstanding: number;
}

export interface BillingFilterParams {
  [key: string]: string | number | boolean | undefined;
  tab?: "paid" | "outstanding";
  sort?: "newest" | "oldest" | "amount-desc" | "amount-asc";
  page?: number;
  limit?: number;
}

export const getInvoices = (params?: BillingFilterParams) => get<InvoiceRecord[]>("/invoices", params);
export const getInvoiceDetail = (invoiceId: string) => get<InvoiceRecord>(`/invoices/${invoiceId}`);
/** Starts a card payment of an ISSUED invoice. The invoice itself changes later, on the Stripe webhook. */
export const createPaymentIntent = (invoiceId: string) =>
  post<{ clientSecret: string; paymentIntentId: string }>(`/invoices/${invoiceId}/payment-intent`);
